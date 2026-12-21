# bloub

An SVG recreation of the x.ai bot avatar for React: **one filled shape** that morphs
between 14 states, **two white shapes** for the eyes that morph independently, on
a plain background. No animation library.

Forked from [jeremy-prt/bloub](https://github.com/jeremy-prt/bloub) and rebuilt as a React monorepo.

![The avatar going through idle, wink, orbit and burst](docs/demo.gif)

## Workspace

- **[`packages/react-bloub`](packages/react-bloub)** (`@twist-space/react-bloub`): publishable React component (`BloubBot`) and framework-free animation engine (`BotEngine`), with 14 body shapes, 12 colours, and 16 rest expressions.
- **[`packages/playground`](packages/playground)** (`@twist-space/playground`): interactive React playground with customiser, animation timeline editor, settings (`react-i18next`, Chinese default with English/French), and export to SVG, PNG, animated SVG, GIF, and MP4.

## Running it

```bash
pnpm install
pnpm dev       # starts packages/playground on http://localhost:5180
pnpm test      # runs @twist-space/react-bloub test suite
pnpm build     # typechecks and builds both packages
```

## Using the component

```tsx
import { BloubBot } from '@twist-space/react-bloub'

<BloubBot state="orbit" size={120} frozenAt={1.2} />

<BloubBot
  state="idle"
  shape="meduse"
  color="bleu"
  expression="heureux"
  size={160}
/>
```

See [packages/react-bloub/README.md](packages/react-bloub/README.md) for the full component and engine API.

## Documentation

| | |
|---|---|
| [docs/architecture.md](docs/architecture.md) | The engine, radial-profile morphing, eyes as mask holes |
| [docs/measurements.md](docs/measurements.md) | What was measured, and regenerating `profiles.ts` |
| [docs/intro.md](docs/intro.md) | The arrival sequence, and why it only plays one state |
| [docs/interface.md](docs/interface.md) | Layout, the three-column scene, CSS traps |
| [docs/export.md](docs/export.md) | Exporting to SVG, PNG, GIF and MP4 |

## Credits & License

- Original Vue implementation & frame-by-frame animation engine: [jeremy-prt/bloub](https://github.com/jeremy-prt/bloub) by Jérémy Perret (MIT).
- Additional flat body shapes (`carre`, `losange`, `pentagone`, `fantome`, `meduse`, `pieuvre`) and radial union/hem helpers adapted from [meowsora/bloub](https://github.com/meowsora/bloub) (MIT flat entry).
- React port architecture inspired by [SomeRandoLameo/react-bloub](https://github.com/SomeRandoLameo/react-bloub) (MIT).

MIT. See [LICENSE](LICENSE).

Not affiliated with, endorsed by or connected to x.ai. It recreates the visual
behaviour of their bot avatar as an exercise; "Grok" and "x.ai" belong to their
owners. The MIT licence covers the code in this repository, not the design it
imitates.
