import { notFound, redirect } from 'next/navigation'
import { apiFetch } from '@/common/api/client'
import { sessionInit } from '@/common/api/session-init'
import { pageMetadata } from '@/common/page-metadata'
import { ProfileView } from '@/modules/stats/profile-view'
import { StatsLoadError, StatsScreen } from '@/modules/stats/stats-screen'
import type { MatchPage, Profile } from '@/modules/stats/types'

export const generateMetadata = () => pageMetadata('profile')

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * A player's public profile and history (#337, #338). By id only (RF-016).
 * A banned, deleted or unknown account is the same 404 as any missing page.
 */
export default async function PlayerPage({ params }: PageProps<'/players/[accountId]'>) {
  const { accountId } = await params
  if (!UUID.test(accountId)) notFound()

  let responses: [Response, Response]
  try {
    const init = await sessionInit()
    responses = await Promise.all([
      apiFetch(`/api/profiles/${accountId}`, init),
      apiFetch(`/api/profiles/${accountId}/matches`, init),
    ])
  } catch {
    return <StatsLoadError />
  }
  const [profileRes, matchesRes] = responses
  if (responses.some((r) => r.status === 401 || r.status === 403)) redirect('/login')
  if (profileRes.status === 404) notFound()
  if (!profileRes.ok || !matchesRes.ok) {
    console.error(`players: API answered ${profileRes.status}, ${matchesRes.status}`)
    return <StatsLoadError />
  }

  let profile: Profile
  let matches: MatchPage
  try {
    ;[profile, matches] = (await Promise.all([profileRes.json(), matchesRes.json()])) as [
      Profile,
      MatchPage,
    ]
  } catch (error) {
    console.error('players: could not parse the API response', error)
    return <StatsLoadError />
  }

  return (
    <StatsScreen>
      <ProfileView profile={profile} matches={matches} />
    </StatsScreen>
  )
}
