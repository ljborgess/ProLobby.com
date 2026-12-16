import { apiFetch } from '@/common/api/client'
import { forwardedIpFrom } from '@/common/api/forwarded-ip'
import { relay } from '@/common/api/proxy-response'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Thin proxy to the next page of a player's history — #337. Only the
 * `before` cursor goes on, and only when it is a lobby id.
 */
export async function GET(
  request: Request,
  context: RouteContext<'/bff/profiles/[accountId]/matches'>,
): Promise<Response> {
  const { accountId } = await context.params
  const before = new URL(request.url).searchParams.get('before')
  if (!UUID.test(accountId) || (before !== null && !UUID.test(before))) {
    return Response.json({ message: 'profile_not_found' }, { status: 404 })
  }
  const cookie = request.headers.get('cookie')
  const query = before ? `?before=${before}` : ''
  return relay(
    apiFetch(`/api/profiles/${accountId}/matches${query}`, {
      headers: cookie ? { cookie } : undefined,
      cache: 'no-store',
      forwardedIp: forwardedIpFrom(request),
    }),
  )
}
