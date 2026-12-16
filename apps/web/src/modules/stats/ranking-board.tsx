'use client'

import Link from 'next/link'
import { useLocale } from '@/common/providers/locale-provider'
import { CHARACTER_CONTENT } from '@/content/character'
import { useStatsContent } from '@/hooks/use-stats-content'
import { archetypeLabel } from '@/modules/character/types'
import { CATEGORY_ORDER } from '@/modules/character/roster'
import type { Ranking } from './types'

/**
 * The ranking (#336, RF-014, RF-015): one board per position, never a general
 * one, top 50. A name opens that player's profile: the only way there, since
 * there is no search (RF-016).
 */
export function RankingBoard({ ranking }: { ranking: Ranking }) {
  const content = useStatsContent()
  const { locale } = useLocale()
  const categories = CHARACTER_CONTENT[locale].categories

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="landing-section-title font-display text-foreground">
          {content.ranking.title}
        </h1>
        <p className="text-sm leading-relaxed text-foreground-soft">{content.ranking.subtitle}</p>
      </header>

      <nav aria-label={content.ranking.categories}>
        <ul className="flex flex-wrap gap-2">
          {CATEGORY_ORDER.map((category) => (
            <li key={category}>
              <Link
                href={`/ranking?category=${category}`}
                aria-current={category === ranking.category ? 'page' : undefined}
                className="landing-focus inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-sm text-foreground-soft transition-colors hover:border-white/30 hover:text-foreground aria-[current=page]:border-accent aria-[current=page]:bg-accent/10 aria-[current=page]:text-foreground"
              >
                {categories[category]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {ranking.rows.length === 0 ? (
        <p className="text-sm text-foreground-soft">{content.ranking.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-white/10">
          <table className="w-full min-w-[22rem] text-left text-sm">
            <caption className="sr-only">{categories[ranking.category]}</caption>
            <thead className="text-xs text-foreground-soft">
              <tr>
                <th scope="col" className="w-14 px-3 py-2 font-medium">
                  {content.ranking.position}
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  {content.ranking.player}
                </th>
                <th scope="col" className="hidden px-3 py-2 font-medium sm:table-cell">
                  {content.ranking.archetype}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {content.ranking.elo}
                </th>
              </tr>
            </thead>
            <tbody>
              {ranking.rows.map((row) => (
                <tr key={row.accountId} className="border-t border-white/10 text-foreground">
                  <td className="px-3 py-2 font-numeric tabular-nums text-foreground-soft">
                    {row.position}
                  </td>
                  <td className="px-3 py-2">
                    <Link
                      href={`/players/${row.accountId}`}
                      className={`landing-focus rounded-sm underline-offset-4 hover:underline ${
                        row.nickname ? '' : 'italic text-foreground-soft'
                      }`}
                    >
                      {row.nickname ?? content.noNickname}
                    </Link>
                  </td>
                  <td className="hidden px-3 py-2 text-foreground-soft sm:table-cell">
                    {archetypeLabel(row.archetype)}
                  </td>
                  <td className="px-3 py-2 text-right font-numeric tabular-nums">{row.elo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
