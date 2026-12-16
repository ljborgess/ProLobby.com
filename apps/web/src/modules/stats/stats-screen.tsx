import type { ReactNode } from 'react'
import { AccountBackdrop } from '@/modules/account/account-backdrop'
import { AppHeader } from '@/modules/account/app-header'
import { LoadErrorMessage } from '@/modules/account/load-error-message'

/** The frame of the Phase 4.3 pages (#338): the signed-in header over the account backdrop. */
export function StatsScreen({ children }: { children: ReactNode }) {
  return (
    <main className="relative flex min-h-svh flex-1 flex-col overflow-x-clip px-4 py-8 sm:px-6">
      <AccountBackdrop />
      <AppHeader />
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col py-10">{children}</div>
    </main>
  )
}

export function StatsLoadError() {
  return (
    <StatsScreen>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <LoadErrorMessage />
      </div>
    </StatsScreen>
  )
}
