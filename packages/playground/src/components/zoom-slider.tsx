import { useI18n } from '../i18n/use-i18n'

export interface ZoomSliderProps {
  zoom: number
  min: number
  max: number
  onZoomChange: (value: number) => void
}

export function ZoomSlider({ zoom, min, max, onZoomChange }: ZoomSliderProps) {
  const { formatPercent, t } = useI18n()
  const percent = formatPercent(zoom)

  return (
    <div className="flex items-center gap-1.5">
      <span className="h-1 w-1 shrink-0 rounded-full bg-[var(--muted)]" aria-hidden="true" />
      <input
        type="range"
        className="h-1 w-28 cursor-pointer accent-[var(--ink)] max-sm:w-20"
        min={min}
        max={max}
        step={0.01}
        value={zoom}
        aria-label={t('timeline.zoom')}
        aria-valuetext={percent}
        onChange={(e) => onZoomChange(Number(e.target.value))}
      />
      <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--muted)]" aria-hidden="true" />
      <span className="w-11 text-left text-xs tabular-nums text-[var(--muted)]">{percent}</span>
    </div>
  )
}
