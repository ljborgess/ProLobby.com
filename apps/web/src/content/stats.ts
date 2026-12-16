import type { MatchResult } from '@/modules/stats/types'
import type { Locale } from './locale'

/** Text for the nickname, the ranking and the public profile (Phase 4.3, #338). */
export interface StatsContent {
  noNickname: string
  ranking: {
    title: string
    subtitle: string
    categories: string
    position: string
    player: string
    archetype: string
    elo: string
    empty: string
  }
  profile: {
    reputation: string
    characters: string
    noCharacters: string
    record: string
    results: Record<MatchResult, string>
    /** "12V 3E 5D": the short record. */
    recordShort: (win: number, draw: number, loss: number) => string
    history: string
    noMatches: string
    annulled: string
    noScore: string
    states: Record<string, string>
    eloDelta: (delta: number) => string
    mine: string
    theirs: string
    loadMore: string
    loading: string
    loadError: string
  }
  nickname: {
    title: string
    subtitle: string
    label: string
    hint: string
    save: string
    remove: string
    saving: string
    saved: string
    removed: string
    invalid: string
    taken: string
    failed: string
    current: (nickname: string) => string
    none: string
  }
}

export const STATS_CONTENT: Record<Locale, StatsContent> = {
  pt: {
    noNickname: 'sem apelido',
    ranking: {
      title: 'Ranking',
      subtitle: 'Os 50 melhores de cada posição entre quem jogou nos últimos 30 dias.',
      categories: 'Posições',
      position: 'Posição',
      player: 'Jogador',
      archetype: 'Arquétipo',
      elo: 'Elo',
      empty: 'Ninguém jogou nessa posição nos últimos 30 dias.',
    },
    profile: {
      reputation: 'Reputação',
      characters: 'Personagens',
      noCharacters: 'Nenhum personagem verificado.',
      record: 'Retrospecto',
      results: { win: 'Vitória', draw: 'Empate', loss: 'Derrota' },
      recordShort: (win, draw, loss) => `${win}V ${draw}E ${loss}D`,
      history: 'Histórico de partidas',
      noMatches: 'Nenhuma partida ainda.',
      annulled: 'Anulada',
      noScore: 'Sem placar',
      states: {
        finished: 'Confirmada',
        not_confirmed: 'Sem confirmação',
        in_dispute: 'Em disputa',
        expired_no_report: 'Sem placar reportado',
      },
      eloDelta: (delta) => `${delta > 0 ? '+' : ''}${delta} elo`,
      mine: 'Lado dele',
      theirs: 'Adversário',
      loadMore: 'Carregar mais',
      loading: 'Carregando…',
      loadError: 'Não deu pra carregar mais partidas. Tenta de novo.',
    },
    nickname: {
      title: 'Apelido',
      subtitle: 'É como você aparece no ranking, no perfil e no histórico. A gamertag não aparece.',
      label: 'Apelido',
      hint: '3 a 16 letras sem acento, números ou _.',
      save: 'Salvar',
      remove: 'Remover apelido',
      saving: 'Salvando…',
      saved: 'Apelido salvo.',
      removed: 'Apelido removido. Você aparece como "sem apelido".',
      invalid: 'Use 3 a 16 letras sem acento, números ou _.',
      taken: 'Esse apelido já está em uso.',
      failed: 'Não deu pra salvar. Tenta de novo.',
      current: (nickname) => `Hoje você aparece como ${nickname}.`,
      none: 'Você ainda não tem apelido e aparece como "sem apelido".',
    },
  },
  es: {
    noNickname: 'sin apodo',
    ranking: {
      title: 'Ranking',
      subtitle: 'Los 50 mejores de cada posición entre quienes jugaron en los últimos 30 días.',
      categories: 'Posiciones',
      position: 'Posición',
      player: 'Jugador',
      archetype: 'Arquetipo',
      elo: 'Elo',
      empty: 'Nadie jugó en esta posición en los últimos 30 días.',
    },
    profile: {
      reputation: 'Reputación',
      characters: 'Personajes',
      noCharacters: 'Ningún personaje verificado.',
      record: 'Historial',
      results: { win: 'Victoria', draw: 'Empate', loss: 'Derrota' },
      recordShort: (win, draw, loss) => `${win}G ${draw}E ${loss}P`,
      history: 'Historial de partidos',
      noMatches: 'Ningún partido todavía.',
      annulled: 'Anulado',
      noScore: 'Sin marcador',
      states: {
        finished: 'Confirmado',
        not_confirmed: 'Sin confirmación',
        in_dispute: 'En disputa',
        expired_no_report: 'Sin marcador reportado',
      },
      eloDelta: (delta) => `${delta > 0 ? '+' : ''}${delta} elo`,
      mine: 'Su lado',
      theirs: 'Rival',
      loadMore: 'Cargar más',
      loading: 'Cargando…',
      loadError: 'No se pudieron cargar más partidos. Intenta de nuevo.',
    },
    nickname: {
      title: 'Apodo',
      subtitle: 'Es como apareces en el ranking, el perfil y el historial. La gamertag no aparece.',
      label: 'Apodo',
      hint: '3 a 16 letras sin tilde, números o _.',
      save: 'Guardar',
      remove: 'Quitar apodo',
      saving: 'Guardando…',
      saved: 'Apodo guardado.',
      removed: 'Apodo quitado. Apareces como "sin apodo".',
      invalid: 'Usa 3 a 16 letras sin tilde, números o _.',
      taken: 'Ese apodo ya está en uso.',
      failed: 'No se pudo guardar. Intenta de nuevo.',
      current: (nickname) => `Hoy apareces como ${nickname}.`,
      none: 'Todavía no tienes apodo y apareces como "sin apodo".',
    },
  },
}
