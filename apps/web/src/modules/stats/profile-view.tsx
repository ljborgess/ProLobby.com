'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useLocale } from '@/common/providers/locale-provider'
import { CHARACTER_CONTENT } from '@/content/character'
import { useStatsContent } from '@/hooks/use-stats-content'
import { archetypeLabel } from '@/modules/character/types'
import { SECONDARY } from '@/modules/queue/queue-ui'
import type { LineupPlayer, MatchItem, MatchPage, Profile } from './types'

/**
 * A player's public profile (#337, RF-016, RF-018): nickname, reputation, elo
 * per position, record and every match played, newest first, 20 at a time.
 * Opened by id only: from the ranking or from a lineup in a history.
 */
export function ProfileView({ profile, matches }: { profile: Profile; matches: MatchPage }) {
  const content = useStatsContent()
  const { locale } = useLocale()
  const categories = CHARACTER_CONTENT[locale].categories
  const { win, draw, loss } = profile.record

  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1
          className={`landing-section-title font-display ${
            profile.nickname ? 'text-foreground' : 'italic text-foreground-soft'
          }`}
        >
          {profile.nickname ?? content.noNickname}
        </h1>
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-foreground-soft">
          <div className="flex gap-2">
            <dt>{content.profile.reputation}</dt>
            <dd className="font-numeric tabular-nums text-foreground">{profile.reputation}</dd>
          </div>
          <div className="flex gap-2">
            <dt>{content.profile.record}</dt>
            <dd
              className="font-numeric tabular-nums text-foreground"
              aria-label={`${win} ${content.profile.results.win}, ${draw} ${content.profile.results.draw}, ${loss} ${content.profile.results.loss}`}
            >
              {content.profile.recordShort(win, draw, loss)}
            </dd>
          </div>
        </dl>
      </header>

      <section aria-labelledby="profile-characters" className="flex flex-col gap-3">
        <h2 id="profile-characters" className="text-sm font-medium text-foreground">
          {content.profile.characters}
        </h2>
        {profile.characters.length === 0 ? (
          <p className="text-sm text-foreground-soft">{content.profile.noCharacters}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {profile.characters.map((character) => (
              <li
                key={character.category}
                className="flex items-baseline justify-between gap-3 rounded-md border border-white/10 bg-surface px-4 py-3"
              >
                <span className="flex flex-col">
                  <span className="text-sm text-foreground">{categories[character.category]}</span>
                  <span className="text-xs text-foreground-soft">
                    {archetypeLabel(character.archetype)}
                  </span>
                </span>
                <span className="font-numeric text-xl tabular-nums text-foreground">
                  {character.elo}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <MatchHistory accountId={profile.accountId} first={matches} />
    </article>
  )
}

function MatchHistory({ accountId, first }: { accountId: string; first: MatchPage }) {
  const content = useStatsContent()
  const [items, setItems] = useState(first.items)
  const [next, setNext] = useState(first.next)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  async function loadMore() {
    if (!next || loading) return
    setLoading(true)
    setFailed(false)
    try {
      const response = await fetch(
        `/bff/profiles/${accountId}/matches?before=${encodeURIComponent(next)}`,
        { cache: 'no-store' },
      )
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const page = (await response.json()) as MatchPage
      setItems((now) => [...now, ...page.items])
      setNext(page.next)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section aria-labelledby="profile-history" className="flex flex-col gap-3">
      <h2 id="profile-history" className="text-sm font-medium text-foreground">
        {content.profile.history}
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-foreground-soft">{content.profile.noMatches}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {items.map((match) => (
            <MatchRow key={match.lobbyId} match={match} />
          ))}
        </ol>
      )}
      {next && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loading}
          className={`${SECONDARY} self-start`}
        >
          {loading ? content.profile.loading : content.profile.loadMore}
        </button>
      )}
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-danger">
        {failed ? content.profile.loadError : ''}
      </p>
    </section>
  )
}

const RESULT_TONE = {
  win: 'border-accent/60 text-accent',
  draw: 'border-white/25 text-foreground',
  loss: 'border-danger/60 text-danger',
} as const

function MatchRow({ match }: { match: MatchItem }) {
  const content = useStatsContent()
  const { locale } = useLocale()
  const categories = CHARACTER_CONTENT[locale].categories
  const when = new Intl.DateTimeFormat(locale === 'es' ? 'es' : 'pt-BR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(match.playedAt))

  return (
    <li className="flex flex-col gap-3 rounded-md border border-white/10 bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-foreground-soft">
          <time dateTime={match.playedAt}>{when}</time> · {categories[match.category]}
        </span>
        <span className="flex items-center gap-3">
          {match.annulled ? (
            <span className="rounded-full border border-white/20 px-2.5 py-0.5 text-xs text-foreground-soft">
              {content.profile.annulled}
            </span>
          ) : match.score && match.result ? (
            <>
              <span className="font-numeric text-base tabular-nums text-foreground">
                {match.score.mine} × {match.score.theirs}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs ${RESULT_TONE[match.result]}`}
              >
                {content.profile.results[match.result]}
              </span>
            </>
          ) : (
            <span className="text-xs text-foreground-soft">
              {content.profile.states[match.state] ?? content.profile.noScore}
            </span>
          )}
          {!match.annulled && match.eloDelta !== null && (
            <span className="font-numeric text-xs tabular-nums text-foreground-soft">
              {content.profile.eloDelta(match.eloDelta)}
            </span>
          )}
        </span>
      </div>
      <div className="grid gap-3 text-xs sm:grid-cols-2">
        <Lineup title={content.profile.mine} players={match.lineup.mine} />
        <Lineup title={content.profile.theirs} players={match.lineup.theirs} />
      </div>
    </li>
  )
}

function Lineup({ title, players }: { title: string; players: LineupPlayer[] }) {
  const content = useStatsContent()
  const { locale } = useLocale()
  const codes = CHARACTER_CONTENT[locale].categoryCodes
  return (
    <div className="flex flex-col gap-1">
      <span className="uppercase tracking-[0.16em] text-foreground-weak">{title}</span>
      <ul className="flex flex-wrap gap-x-3 gap-y-1">
        {players.map((player) => (
          <li key={player.accountId} className="flex items-baseline gap-1.5">
            <span className="font-numeric text-foreground-weak">{codes[player.category]}</span>
            <Link
              href={`/players/${player.accountId}`}
              className={`landing-focus rounded-sm underline-offset-4 hover:underline ${
                player.nickname ? 'text-foreground' : 'italic text-foreground-soft'
              }`}
            >
              {player.nickname ?? content.noNickname}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
