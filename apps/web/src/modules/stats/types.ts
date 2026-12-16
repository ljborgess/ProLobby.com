import type { CharacterCategory } from '@/content/character'

/**
 * The Phase 4.3 contracts (#335, #336, #337), copied by hand from the API.
 * Nothing private comes in them: no gamertag, no Discord, no declared club.
 */
export interface RankingRow {
  position: number
  accountId: string
  /** Null for an account with no nickname: shown as "sem apelido". */
  nickname: string | null
  archetype: string
  elo: number
}

/** `GET /api/rankings/:category`. */
export interface Ranking {
  category: CharacterCategory
  rows: RankingRow[]
}

/** `GET /api/profiles/:accountId`. */
export interface Profile {
  accountId: string
  nickname: string | null
  reputation: number
  characters: { category: CharacterCategory; archetype: string; elo: number }[]
  record: { win: number; draw: number; loss: number }
}

export interface LineupPlayer {
  accountId: string
  nickname: string | null
  category: CharacterCategory
}

export type MatchResult = 'win' | 'draw' | 'loss'

export interface MatchItem {
  lobbyId: string
  playedAt: string
  state: string
  category: CharacterCategory
  /** From this account's side; null when there is no score that counts. */
  score: { mine: number; theirs: number } | null
  result: MatchResult | null
  eloDelta: number | null
  /** RF-044: its elo was reverted; shown without score or elo. */
  annulled: boolean
  lineup: { mine: LineupPlayer[]; theirs: LineupPlayer[] }
}

/** `GET /api/profiles/:accountId/matches?before=<lobbyId>`, 20 a page. */
export interface MatchPage {
  items: MatchItem[]
  next: string | null
}

/** The API's rule (#335): 3 to 16 letters, digits or underscore, no accents. */
export const NICKNAME = /^[A-Za-z0-9_]{3,16}$/
export const MAX_NICKNAME = 16
