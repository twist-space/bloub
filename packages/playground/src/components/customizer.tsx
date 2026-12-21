import { useAtom } from 'jotai'
import { COLORS, EXPRESSIONS, SHAPES } from '@twist-space/react-bloub'
import { useI18n } from '../i18n/use-i18n'
import { colorAtom, expressionAtom, shapeAtom } from '../state/playground-atoms'
import { BotTile } from './bot-tile'

const PREVIEW_AT = 1

export function Customizer() {
  const { t } = useI18n()
  const [shape, setShape] = useAtom(shapeAtom)
  const [color, setColor] = useAtom(colorAtom)
  const [expression, setExpression] = useAtom(expressionAtom)

  return (
    <div>
      <h2 className="text-sm font-semibold">{t('panel.shape')}</h2>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {SHAPES.map((item) => (
          <BotTile
            key={item.id}
            label={t(`shapes.${item.id}`)}
            selected={item.id === shape}
            shape={item.id}
            color={color}
            expression={expression}
            frozenAt={PREVIEW_AT}
            onClick={() => setShape(item.id)}
          />
        ))}
      </div>

      <h2 className="mt-5 text-sm font-semibold">{t('panel.expression')}</h2>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {EXPRESSIONS.map((item) => (
          <BotTile
            key={item.id}
            label={t(`expressions.${item.id}`)}
            selected={item.id === expression}
            shape={shape}
            color={color}
            expression={item.id}
            frozenAt={PREVIEW_AT}
            onClick={() => setExpression(item.id)}
          />
        ))}
      </div>

      <h2 className="mt-5 text-sm font-semibold">{t('panel.color')}</h2>
      <div className="mt-2 grid grid-cols-6 gap-1.5">
        {COLORS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`flex aspect-square cursor-pointer items-center justify-center rounded-full border-2 transition ${
              item.id === color ? 'border-[var(--ink)]' : 'border-transparent hover:border-[var(--line)]'
            }`}
            aria-label={t(`colors.${item.id}`)}
            aria-pressed={item.id === color}
            onClick={() => setColor(item.id)}
          >
            <span
              className="block h-[78%] w-[78%] rounded-full ring-1 ring-black/10 ring-inset"
              style={{ background: item.hex }}
            />
          </button>
        ))}
      </div>
    </div>
  )
}
