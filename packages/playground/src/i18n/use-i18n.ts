import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { changeLangue } from './index'
import { DEFAULT_LANGUE, isLangue, tagOf, type Langue } from './langues'

const formatters = new Map<string, Intl.NumberFormat>()

function getNumberFormatter(tag: string, key: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const cacheKey = `${tag}:${key}`
  let formatter = formatters.get(cacheKey)
  if (!formatter) {
    formatter = new Intl.NumberFormat(tag, options)
    formatters.set(cacheKey, formatter)
  }
  return formatter
}

export function useI18n() {
  const { t, i18n } = useTranslation()
  const langue: Langue = isLangue(i18n.language) ? i18n.language : DEFAULT_LANGUE
  const tag = tagOf(langue)

  const setLangue = useCallback((next: Langue) => {
    changeLangue(next)
  }, [])

  const formatNumber = useCallback(
    (value: number, decimals = 0) =>
      getNumberFormatter(tag, `n${decimals}`, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }).format(value),
    [tag]
  )

  const formatPercent = useCallback(
    (fraction: number) =>
      getNumberFormatter(tag, '%', { style: 'percent', maximumFractionDigits: 0 }).format(fraction),
    [tag]
  )

  const formatSeconds = useCallback(
    (value: number) => t('units.seconds', { n: formatNumber(value, 1) }),
    [t, formatNumber]
  )

  const formatShortSeconds = useCallback(
    (value: number, decimals: number) => t('units.secondsShort', { n: formatNumber(value, decimals) }),
    [t, formatNumber]
  )

  const formatCycleName = useCallback(
    (cycle: { name: string }) => cycle.name || t('cycles.defaultName'),
    [t]
  )

  return {
    t,
    langue,
    tag,
    setLangue,
    formatNumber,
    formatPercent,
    formatSeconds,
    formatShortSeconds,
    formatCycleName
  }
}
