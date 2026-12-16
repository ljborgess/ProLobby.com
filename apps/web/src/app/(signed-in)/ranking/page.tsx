import { redirect } from 'next/navigation'
import { apiFetch } from '@/common/api/client'
import { sessionInit } from '@/common/api/session-init'
import { pageMetadata } from '@/common/page-metadata'
import type { CharacterCategory } from '@/content/character'
import { CATEGORY_ORDER } from '@/modules/character/roster'
import { RankingBoard } from '@/modules/stats/ranking-board'
import { StatsLoadError, StatsScreen } from '@/modules/stats/stats-screen'
import type { Ranking } from '@/modules/stats/types'

export const generateMetadata = () => pageMetadata('ranking')

const isCategory = (value: unknown): value is CharacterCategory =>
  typeof value === 'string' && (CATEGORY_ORDER as string[]).includes(value)

/**
 * The ranking by position (#336, #338). `?category=` picks the board; anything
 * else falls back to the midfield, so the URL can never ask the API for a
 * category that does not exist.
 */
export default async function RankingPage({ searchParams }: PageProps<'/ranking'>) {
  const asked = (await searchParams).category
  const category: CharacterCategory = isCategory(asked) ? asked : 'midfielder'

  let response: Response
  try {
    response = await apiFetch(`/api/rankings/${category}`, await sessionInit())
  } catch {
    return <StatsLoadError />
  }
  if (response.status === 401 || response.status === 403) redirect('/login')
  if (!response.ok) {
    console.error(`ranking: API answered ${response.status}`)
    return <StatsLoadError />
  }

  let ranking: Ranking
  try {
    ranking = (await response.json()) as Ranking
  } catch (error) {
    console.error('ranking: could not parse the API response', error)
    return <StatsLoadError />
  }

  return (
    <StatsScreen>
      <RankingBoard ranking={ranking} />
    </StatsScreen>
  )
}
