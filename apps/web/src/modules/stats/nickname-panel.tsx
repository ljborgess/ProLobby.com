'use client'

import { useRouter } from 'next/navigation'
import { type FormEvent, useState } from 'react'
import { useStatsContent } from '@/hooks/use-stats-content'
import { PRIMARY, SECONDARY } from '@/modules/queue/queue-ui'
import { MAX_NICKNAME, NICKNAME } from './types'

type Outcome = 'saved' | 'removed' | 'invalid' | 'taken' | 'failed'

const FIELD =
  'landing-focus min-h-11 w-full rounded-sm border border-white/30 bg-surface px-3.5 text-sm text-foreground placeholder:text-foreground-soft/70'

/**
 * The platform nickname (#335): how the account shows in the ranking, the
 * profile and the history, never the gamertag. The API is the one that
 * decides (format, and taken regardless of case); the field only helps.
 */
export function NicknamePanel({ initial }: { initial: string | null }) {
  const content = useStatsContent()
  const router = useRouter()
  const [current, setCurrent] = useState(initial)
  const [draft, setDraft] = useState(initial ?? '')
  const [working, setWorking] = useState<'save' | 'remove' | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const value = draft.trim()
  const valid = NICKNAME.test(value)
  const changed = value !== (current ?? '')

  async function put(nickname: string | null, action: 'save' | 'remove') {
    setWorking(action)
    setOutcome(null)
    try {
      const response = await fetch('/bff/accounts/me/nickname', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nickname }),
      })
      // The session ran out: only the login screen fixes that.
      if (response.status === 401) return router.push('/login')
      if (response.status === 409) return setOutcome('taken')
      if (response.status === 400) return setOutcome('invalid')
      if (!response.ok) return setOutcome('failed')
      const saved = ((await response.json()) as { nickname: string | null }).nickname
      setCurrent(saved)
      setDraft(saved ?? '')
      setOutcome(saved ? 'saved' : 'removed')
    } catch {
      setOutcome('failed')
    } finally {
      setWorking(null)
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid) return setOutcome('invalid')
    if (changed) void put(value, 'save')
  }

  const message = outcome ? content.nickname[outcome] : ''
  const isError = outcome === 'invalid' || outcome === 'taken' || outcome === 'failed'

  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="landing-section-title font-display text-foreground">
          {content.nickname.title}
        </h1>
        <p className="text-sm leading-relaxed text-foreground-soft">{content.nickname.subtitle}</p>
      </header>
      <p className="text-sm text-foreground">
        {current ? content.nickname.current(current) : content.nickname.none}
      </p>
      <form onSubmit={save} noValidate className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm text-foreground">
          {content.nickname.label}
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={MAX_NICKNAME}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={isError || undefined}
            aria-describedby="nickname-hint"
            className={FIELD}
          />
          <span id="nickname-hint" className="text-xs text-foreground-soft">
            {content.nickname.hint}
          </span>
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={working !== null || !changed || value === ''}
            className={PRIMARY}
          >
            {working === 'save' ? content.nickname.saving : content.nickname.save}
          </button>
          {current && (
            <button
              type="button"
              onClick={() => void put(null, 'remove')}
              disabled={working !== null}
              className={SECONDARY}
            >
              {content.nickname.remove}
            </button>
          )}
        </div>
      </form>
      <p
        role="status"
        aria-live="polite"
        className={`min-h-5 text-sm ${isError ? 'text-danger' : 'text-foreground-soft'}`}
      >
        {message}
      </p>
    </section>
  )
}
