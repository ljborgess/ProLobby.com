import { useLocale } from '@/common/providers/locale-provider'
import { STATS_CONTENT } from '@/content/stats'

/** The nickname, ranking and profile dictionary for whichever locale is active right now. */
export function useStatsContent() {
  const { locale } = useLocale()
  return STATS_CONTENT[locale]
}
