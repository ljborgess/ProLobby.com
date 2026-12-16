import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { renderWithLocale } from '@/test-utils'
import { STATS_CONTENT } from '@/content/stats'
import { NicknamePanel } from './nickname-panel'
import { ProfileView } from './profile-view'
import { RankingBoard } from './ranking-board'
import type { MatchItem, MatchPage, Profile } from './types'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

const pt = STATS_CONTENT.pt
const es = STATS_CONTENT.es
const id = (n: number) => `00000000-0000-4000-9000-${String(n).padStart(12, '0')}`
const answer = (status: number, body: unknown = {}) =>
  ({ ok: status < 300, status, json: async () => body }) as Response

beforeEach(() => {
  push.mockReset()
  vi.stubGlobal('fetch', vi.fn())
})
afterEach(() => vi.unstubAllGlobals())

describe('RankingBoard (#336)', () => {
  const ranking = {
    category: 'midfielder' as const,
    rows: [
      { position: 1, accountId: id(1), nickname: 'borges_fc', archetype: 'maestro', elo: 1312 },
      { position: 2, accountId: id(2), nickname: null, archetype: 'recycler', elo: 1188 },
    ],
  }

  it('lists the board in order, each name opening that player profile', () => {
    renderWithLocale(<RankingBoard ranking={ranking} />)

    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1)
    expect(rows[0]).toHaveTextContent('1borges_fc')
    expect(rows[0]).toHaveTextContent('1312')
    expect(within(rows[0]!).getByRole('link', { name: 'borges_fc' })).toHaveAttribute(
      'href',
      `/players/${id(1)}`,
    )
  })

  it('shows "sem apelido" for an account with none, and it still opens the profile', () => {
    renderWithLocale(<RankingBoard ranking={ranking} />)

    expect(screen.getByRole('link', { name: pt.noNickname })).toHaveAttribute(
      'href',
      `/players/${id(2)}`,
    )
  })

  it('offers the five positions, the current one marked, and no search field (RF-016)', () => {
    renderWithLocale(<RankingBoard ranking={ranking} />)

    const tabs = within(
      screen.getByRole('navigation', { name: pt.ranking.categories }),
    ).getAllByRole('link')
    expect(tabs).toHaveLength(5)
    expect(tabs.filter((tab) => tab.getAttribute('aria-current') === 'page')).toHaveLength(1)
    expect(screen.queryByRole('searchbox')).toBeNull()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('says so when nobody played the position', () => {
    renderWithLocale(<RankingBoard ranking={{ category: 'goalkeeper', rows: [] }} />)

    expect(screen.getByText(pt.ranking.empty)).toBeInTheDocument()
  })

  it('reads in Spanish', () => {
    renderWithLocale(<RankingBoard ranking={ranking} />, 'es')

    expect(screen.getByRole('link', { name: es.noNickname })).toBeInTheDocument()
  })
})

describe('ProfileView (#337)', () => {
  const profile: Profile = {
    accountId: id(1),
    nickname: 'borges_fc',
    reputation: 82,
    characters: [{ category: 'midfielder', archetype: 'maestro', elo: 1312 }],
    record: { win: 12, draw: 3, loss: 5 },
  }
  const match = (n: number, extra: Partial<MatchItem> = {}): MatchItem => ({
    lobbyId: id(100 + n),
    playedAt: '2026-12-01T20:00:00.000Z',
    state: 'finished',
    category: 'midfielder',
    score: { mine: 3, theirs: 1 },
    result: 'win',
    eloDelta: 14,
    annulled: false,
    lineup: {
      mine: [{ accountId: id(1), nickname: 'borges_fc', category: 'midfielder' }],
      theirs: [{ accountId: id(9), nickname: null, category: 'striker' }],
    },
    ...extra,
  })
  const page = (items: MatchItem[], next: string | null = null): MatchPage => ({ items, next })

  it('shows the nickname, reputation, record and elo per position', () => {
    renderWithLocale(<ProfileView profile={profile} matches={page([])} />)

    expect(screen.getByRole('heading', { level: 1, name: 'borges_fc' })).toBeInTheDocument()
    expect(screen.getByText(pt.profile.recordShort(12, 3, 5))).toBeInTheDocument()
    expect(screen.getByText('82')).toBeInTheDocument()
    expect(screen.getByText('1312')).toBeInTheDocument()
    expect(screen.getByText(pt.profile.noMatches)).toBeInTheDocument()
  })

  it('shows a match from this side, and links every player of the lineup', () => {
    renderWithLocale(<ProfileView profile={profile} matches={page([match(1)])} />)

    expect(screen.getByText('3 × 1')).toBeInTheDocument()
    expect(screen.getByText(pt.profile.results.win)).toBeInTheDocument()
    expect(screen.getByText(pt.profile.eloDelta(14))).toBeInTheDocument()
    expect(screen.getByRole('link', { name: pt.noNickname })).toHaveAttribute(
      'href',
      `/players/${id(9)}`,
    )
  })

  it('shows an annulled match without score or elo, and one with no score by its state', () => {
    renderWithLocale(
      <ProfileView
        profile={profile}
        matches={page([
          match(1, { annulled: true, score: null, result: null, eloDelta: null }),
          match(2, { state: 'in_dispute', score: null, result: null, eloDelta: null }),
        ])}
      />,
    )

    expect(screen.getByText(pt.profile.annulled)).toBeInTheDocument()
    expect(screen.getByText(pt.profile.states.in_dispute!)).toBeInTheDocument()
    expect(screen.queryByText(/×/)).toBeNull()
  })

  it('loads older matches with the cursor until there are no more', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(answer(200, page([match(2)])))
    renderWithLocale(<ProfileView profile={profile} matches={page([match(1)], id(101))} />)

    fireEvent.click(screen.getByRole('button', { name: pt.profile.loadMore }))

    await waitFor(() => expect(screen.getAllByText('3 × 1')).toHaveLength(2))
    expect(fetch).toHaveBeenCalledWith(
      `/bff/profiles/${id(1)}/matches?before=${id(101)}`,
      expect.objectContaining({ cache: 'no-store' }),
    )
    expect(screen.queryByRole('button', { name: pt.profile.loadMore })).toBeNull()
  })

  it('keeps what it has and says so when the next page fails', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(answer(500))
    renderWithLocale(<ProfileView profile={profile} matches={page([match(1)], id(101))} />)

    fireEvent.click(screen.getByRole('button', { name: pt.profile.loadMore }))

    expect(await screen.findByText(pt.profile.loadError)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: pt.profile.loadMore })).toBeEnabled()
  })
})

describe('NicknamePanel (#335)', () => {
  const field = () => screen.getByRole('textbox', { name: new RegExp(`^${pt.nickname.label}`) })
  const save = () => fireEvent.click(screen.getByRole('button', { name: pt.nickname.save }))

  it('saves a nickname, sending only it', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(answer(200, { nickname: 'borges_fc' }))
    renderWithLocale(<NicknamePanel initial={null} />)
    expect(screen.getByText(pt.nickname.none)).toBeInTheDocument()

    fireEvent.change(field(), { target: { value: ' borges_fc ' } })
    save()

    expect(await screen.findByText(pt.nickname.saved)).toBeInTheDocument()
    expect(screen.getByText(pt.nickname.current('borges_fc'))).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(
      '/bff/accounts/me/nickname',
      expect.objectContaining({ method: 'PUT', body: JSON.stringify({ nickname: 'borges_fc' }) }),
    )
  })

  it('refuses a nickname outside the rule before asking the API', () => {
    renderWithLocale(<NicknamePanel initial={null} />)

    for (const bad of ['ab', 'joão', 'with space']) {
      fireEvent.change(field(), { target: { value: bad } })
      save()
      expect(screen.getByRole('status')).toHaveTextContent(pt.nickname.invalid)
    }
    expect(fetch).not.toHaveBeenCalled()
  })

  it('says when the nickname is taken (409)', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(answer(409, { message: 'nickname_taken' }))
    renderWithLocale(<NicknamePanel initial={null} />)

    fireEvent.change(field(), { target: { value: 'Borges_FC' } })
    save()

    expect(await screen.findByText(pt.nickname.taken)).toBeInTheDocument()
    expect(field()).toHaveAttribute('aria-invalid', 'true')
  })

  it('removes the nickname with null', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(answer(200, { nickname: null }))
    renderWithLocale(<NicknamePanel initial="borges_fc" />)

    fireEvent.click(screen.getByRole('button', { name: pt.nickname.remove }))

    expect(await screen.findByText(pt.nickname.removed)).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(
      '/bff/accounts/me/nickname',
      expect.objectContaining({ body: JSON.stringify({ nickname: null }) }),
    )
    expect(screen.queryByRole('button', { name: pt.nickname.remove })).toBeNull()
  })

  it('sends an expired session to the login', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(answer(401))
    renderWithLocale(<NicknamePanel initial={null} />)

    fireEvent.change(field(), { target: { value: 'borges_fc' } })
    save()

    await waitFor(() => expect(push).toHaveBeenCalledWith('/login'))
  })
})
