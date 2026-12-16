// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiFetch = vi.fn()
vi.mock('@/common/api/client', () => ({ apiFetch: (...args: unknown[]) => apiFetch(...args) }))

import { PUT as setNickname } from './accounts/me/nickname/route'
import { GET as matches } from './profiles/[accountId]/matches/route'

const ID = '00000000-0000-4000-9000-000000000001'
const LOBBY = '00000000-0000-4000-9000-000000000101'
const ctx = (accountId: string) => ({ params: Promise.resolve({ accountId }) }) as never
const get = (query = '') =>
  new Request(`https://prolobby.test/bff/profiles/${ID}/matches${query}`, {
    headers: { cookie: 'prolobby_session=jwt' },
  })

beforeEach(() => {
  apiFetch.mockReset()
  apiFetch.mockResolvedValue(new Response('{}', { status: 200 }))
})

describe('the Phase 4.3 proxies (#338)', () => {
  it('passes the history cursor on with the session, uncached', async () => {
    await matches(get(`?before=${LOBBY}`), ctx(ID))

    const [path, init] = apiFetch.mock.calls[0]!
    expect(path).toBe(`/api/profiles/${ID}/matches?before=${LOBBY}`)
    expect(init.headers).toEqual({ cookie: 'prolobby_session=jwt' })
    expect(init.cache).toBe('no-store')
  })

  it('answers 404 to an id or a cursor that is not a UUID, without asking the API', async () => {
    expect((await matches(get(), ctx('nope'))).status).toBe(404)
    expect((await matches(get('?before=x%26q%3Dname'), ctx(ID))).status).toBe(404)
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('refuses a cross-site or non-JSON nickname change before sending anything', async () => {
    const put = (headers: Record<string, string>) =>
      setNickname(
        new Request('https://prolobby.test/bff/accounts/me/nickname', {
          method: 'PUT',
          headers,
          body: '{"nickname":"borges_fc"}',
        }),
      )

    expect((await put({ 'content-type': 'text/plain' })).status).toBe(403)
    expect(
      (await put({ 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' })).status,
    ).toBe(403)
    expect(apiFetch).not.toHaveBeenCalled()

    apiFetch.mockResolvedValue(
      new Response(JSON.stringify({ message: 'nickname_taken' }), { status: 409 }),
    )
    expect((await put({ 'content-type': 'application/json' })).status).toBe(409)
    expect(apiFetch.mock.calls[0]![1].method).toBe('PUT')
  })
})
