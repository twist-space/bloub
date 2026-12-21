import type { KeyboardEvent } from 'react'
import { LANGUES } from '../i18n/langues'
import { useI18n } from '../i18n/use-i18n'

const X_URL = 'https://x.com/worlz_'
const GITHUB_URL = 'https://github.com/twist-space/bloub'
const CREDITS_TOKEN = '__AUTHOR__'

const ARROW_STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1
}

export function Settings() {
  const { t, langue, setLangue } = useI18n()
  const [beforeAuthor = '', afterAuthor = ''] = t('settings.credits', { name: CREDITS_TOKEN }).split(
    CREDITS_TOKEN
  )

  const handleRadioKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = ARROW_STEPS[event.key]
    if (!step) return

    event.preventDefault()
    const nextIndex = (index + step + LANGUES.length) % LANGUES.length
    const target = LANGUES[nextIndex]!
    setLangue(target.id)

    const buttons = event.currentTarget.parentElement?.children
    const nextButton = buttons?.[nextIndex]
    if (nextButton instanceof HTMLElement) nextButton.focus()
  }

  return (
    <div>
      <h2 className="text-sm font-semibold">{t('settings.language')}</h2>

      <div className="mt-2 flex flex-col gap-1" role="radiogroup" aria-label={t('settings.language')}>
        {LANGUES.map((item, i) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={item.id === langue}
            aria-label={item.nom}
            lang={item.tag}
            tabIndex={item.id === langue ? 0 : -1}
            onKeyDown={(e) => handleRadioKeyDown(e, i)}
            className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm transition ${
              item.id === langue
                ? 'border-[var(--ink)] bg-white font-medium'
                : 'border-[var(--line)] text-[var(--muted)] hover:border-[var(--muted)] hover:text-[var(--ink)]'
            }`}
            onClick={() => setLangue(item.id)}
          >
            <span className="text-base leading-none" aria-hidden="true">
              {item.emoji}
            </span>
            <span className="flex-1">{item.nom}</span>
            {item.id === langue && (
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
                <path
                  d="M2.5 6.4 4.8 8.7 9.5 3.6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        ))}
      </div>

      <h2 className="mt-6 text-sm font-semibold">{t('settings.about')}</h2>

      <a
        className="mt-2 flex items-center gap-2 rounded-xl border border-[var(--line)] px-3 py-2 text-sm transition hover:border-[var(--muted)]"
        href={GITHUB_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('settings.githubAria')}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
          <path
            d="M8 .5a7.5 7.5 0 0 0-2.37 14.62c.37.07.5-.16.5-.36v-1.3c-2.09.46-2.53-.99-2.53-.99-.34-.87-.83-1.1-.83-1.1-.68-.47.05-.46.05-.46.75.06 1.15.78 1.15.78.67 1.15 1.76.82 2.19.63.07-.49.26-.83.48-1.02-1.67-.19-3.42-.83-3.42-3.72 0-.82.29-1.5.78-2.02-.08-.19-.34-.96.07-1.99 0 0 .63-.2 2.06.77a7.1 7.1 0 0 1 3.75 0c1.43-.97 2.06-.77 2.06-.77.41 1.03.15 1.8.07 1.99.49.52.78 1.2.78 2.02 0 2.9-1.76 3.53-3.44 3.71.27.23.51.69.51 1.39v2.06c0 .2.13.44.51.36A7.5 7.5 0 0 0 8 .5z"
            fill="currentColor"
          />
        </svg>
        <span className="flex-1">{t('settings.github')}</span>
        <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0 text-[var(--muted)]">
          <path
            d="M4 2h6v6M10 2 3 9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </a>

      <p className="mt-4 text-xs text-[var(--muted)]">
        {beforeAuthor}
        <a
          className="font-medium text-[var(--ink)] underline decoration-[var(--line)] underline-offset-2 transition hover:decoration-[var(--ink)]"
          href={X_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('settings.creditsAria')}
        >
          Jérémy
        </a>
        {afterAuthor}
      </p>
    </div>
  )
}
