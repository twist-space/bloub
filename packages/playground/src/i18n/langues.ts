export const LANGUES = [
  { id: 'zh', tag: 'zh-Hans', emoji: '🇨🇳', nom: '简体中文' },
  { id: 'en', tag: 'en', emoji: '🇬🇧', nom: 'English' },
  { id: 'fr', tag: 'fr', emoji: '🇫🇷', nom: 'Français' }
] as const

export type Langue = (typeof LANGUES)[number]['id']

export const DEFAULT_LANGUE: Langue = 'zh'

export function isLangue(value: string | null | undefined): value is Langue {
  return LANGUES.some((item) => item.id === value)
}

export function tagOf(langue: Langue): string {
  return LANGUES.find((item) => item.id === langue)!.tag
}

export function resolveInitialLangue(saved: string | null): Langue {
  if (isLangue(saved)) return saved
  return DEFAULT_LANGUE
}
