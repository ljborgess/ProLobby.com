import { apiFetch } from '@/common/api/client'
import { forwardedIpFrom } from '@/common/api/forwarded-ip'
import { relay } from '@/common/api/proxy-response'
import { rejectCrossSite } from '@/common/api/same-origin'

/** Thin proxy to set or clear the nickname — #335. The API throttles it like the login. */
export async function PUT(request: Request): Promise<Response> {
  const refused = rejectCrossSite(request, { jsonBody: true })
  if (refused) {
    return refused
  }
  const cookie = request.headers.get('cookie')
  return relay(
    apiFetch('/api/accounts/me/nickname', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
      body: await request.text(),
      cache: 'no-store',
      forwardedIp: forwardedIpFrom(request),
    }),
  )
}
