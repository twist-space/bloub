# @twist-space/react-bloub

React component and framework-free animation engine for [bloub](https://github.com/jeremy-prt/bloub): an SVG recreation of the x.ai bot avatar. One filled shape morphs through 14 states while two eyes morph independently, with no animation library — `engine.sample(t)` is a pure function of time.

## Install

```bash
pnpm add @twist-space/react-bloub
# or
npm install @twist-space/react-bloub
```

Requires `react >= 18` and `react-dom >= 18`.

## Usage

```tsx
import { BloubBot } from '@twist-space/react-bloub'

// Animated single state (with optional custom shape, color, and rest expression)
export function Avatar() {
  return <BloubBot state="idle" shape="fantome" color="bleu" expression="heureux" size={160} />
}

// Frozen deterministic frame (no animation loop, ideal for thumbnails or SSR)
export function StaticThumbnail() {
  return <BloubBot state="orbit" size={120} frozenAt={1.2} />
}

// Controlled timeline playback
export function ControlledPlayer(props: {
  block: number
  setBlock: (v: number) => void
  state: StateId
  setState: (v: StateId) => void
  playing: boolean
  setPlaying: (v: boolean) => void
  elapsed: number
  setElapsed: (v: number) => void
}) {
  return (
    <BloubBot
      block={props.block}
      onBlockChange={props.setBlock}
      state={props.state}
      onStateChange={props.setState}
      playing={props.playing}
      onPlayingChange={props.setPlaying}
      elapsed={props.elapsed}
      onElapsedChange={props.setElapsed}
    />
  )
}
```

## Props

- `size` (`number`, default `320`): SVG width and height in pixels.
- `shape` (`ShapeId | string`, default `'cercle'`): Body shape (`cercle`, `galet`, `squircle`, `capsule`, `triangle`, `hexagone`, `nuage`, `goutte`, `carre`, `losange`, `pentagone`, `fantome`, `meduse`, `pieuvre`).
- `color` (`ColorId | string`, default `'encre'`): Body color from `COLORS`.
- `expression` (`ExpressionId | string`, default `'neutre'`): Rest expression from `EXPRESSIONS`.
- `paper` (`string`, default `'#f9f9f9'`): Background color used for particle depth haze and as the default eye color.
- `eyeColor` (`string`, optional): Eye fill color; defaults to `paper`.
- `frozenAt` (`number`): Freeze the render at an exact timestamp (seconds) with no animation loop.
- `cycle` (`Block[]`): Sequence of timed state blocks played when `playing` is enabled.
- `follow` (`boolean`, default `false`): Have the eyes follow the pointer on rest-face states.
- `gaze` (`GazeScript | null`): Scripted gaze override (for example `tourLook`).
- `block` / `defaultBlock` / `onBlockChange`: Current block index in `cycle`.
- `state` / `defaultState` / `onStateChange`: Active animation state (`StateId`).
- `playing` / `defaultPlaying` / `onPlayingChange`: Whether timeline playback advances blocks.
- `elapsed` / `defaultElapsed` / `onElapsedChange`: Elapsed time in the current block.
- `className`, `style`, `ariaLabel`: Standard SVG presentation and accessibility props.

A `ref` (`BloubBotHandle`) exposes `seek(index, offset?)`, `rendAt(t)`, `sample(t)`, and `svg`.

## Engine exports

The framework-free engine and catalogues are also exported directly: `BotEngine`, `SHAPES`, `COLORS`, `EXPRESSIONS`, `STATES`, `SEQUENCE`, `POSES`, cycle helpers, `silhouette`, `lookTarget`, `tourLook`, and their TypeScript types.

## Credits & License

- Original implementation & frame-by-frame animation engine: [jeremy-prt/bloub](https://github.com/jeremy-prt/bloub) by Jérémy Perret (MIT).
- Additional body shapes (`carre`, `losange`, `pentagone`, `fantome`, `meduse`, `pieuvre`) and radial union/hem helpers adapted from [meowsora/bloub](https://github.com/meowsora/bloub) (MIT flat entry).
- React port architecture inspired by [SomeRandoLameo/react-bloub](https://github.com/SomeRandoLameo/react-bloub) (MIT).

MIT. See [LICENSE](LICENSE).

Not affiliated with, endorsed by, or connected to x.ai.
