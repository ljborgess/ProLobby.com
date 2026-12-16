import { redirect } from 'next/navigation'
import { apiFetch } from '@/common/api/client'
import { sessionInit } from '@/common/api/session-init'
import { pageMetadata } from '@/common/page-metadata'
import { NicknamePanel } from '@/modules/stats/nickname-panel'
import { StatsLoadError, StatsScreen } from '@/modules/stats/stats-screen'

export const generateMetadata = () => pageMetadata('nickname')

/** The account's platform nickname (#335, #338). */
export default async function NicknamePage() {
  let response: Response
  try {
    response = await apiFetch('/api/accounts/me/nickname', await sessionInit())
  } catch {
    return <StatsLoadError />
  }
  if (response.status === 401 || response.status === 403) redirect('/login')
  if (!response.ok) {
    console.error(`account/nickname: API answered ${response.status}`)
    return <StatsLoadError />
  }

  let nickname: string | null
  try {
    ;({ nickname } = (await response.json()) as { nickname: string | null })
  } catch (error) {
    console.error('account/nickname: could not parse the API response', error)
    return <StatsLoadError />
  }

  return (
    <StatsScreen>
      <NicknamePanel initial={nickname} />
    </StatsScreen>
  )
}
