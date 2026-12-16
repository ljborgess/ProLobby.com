import 'server-only'

import { cookies, headers } from 'next/headers'
import { forwardedIpFrom } from '@/common/api/forwarded-ip'

/** What a signed-in page sends to the API: the session cookie and the visitor's IP, never cached. */
export async function sessionInit() {
  return {
    headers: { cookie: (await cookies()).toString() },
    cache: 'no-store' as const,
    forwardedIp: forwardedIpFrom(new Request('http://internal', { headers: await headers() })),
  }
}
