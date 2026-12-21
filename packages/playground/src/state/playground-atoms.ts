import { atom } from 'jotai'
import {
  COLOR_BY_ID,
  DEFAULT_COLOR,
  DEFAULT_EXPRESSION,
  DEFAULT_SHAPE,
  EXPRESSION_BY_ID,
  SHAPE_BY_ID,
  STATES,
  defaultCycle,
  parseCycles,
  type Cycle,
  type StateId
} from '@twist-space/react-bloub'
import { introDue } from '../ui/intro'
import { lis, type StoredName } from '../ui/stockage'

export type ViewId = 'animations' | 'personnaliser' | 'reglages'

export function readHash() {
  const params = new URLSearchParams(location.hash.slice(1))
  const asked = params.get('etat') as StateId | null
  const known = STATES.some((s) => s.id === asked)
  return {
    state: (known ? asked! : 'idle') as StateId,
    named: known,
    playing: !params.has('stop'),
    gallery: params.has('planche'),
    arrivee: params.has('arrivee')
  }
}

export function locateIn(cycles: Cycle[], activeId: string, id: StateId) {
  const active = cycles.find((c) => c.id === activeId) ?? cycles[0]!
  const ordre = [active, ...cycles.filter((c) => c.id !== activeId)]
  for (const c of ordre) {
    const index = c.blocks.findIndex((b) => b.state === id)
    if (index >= 0) return { id: c.id, index }
  }
  return null
}

function readStored(name: StoredName, fallback: string, exists: (v: string) => boolean) {
  const v = lis(name)
  return v && exists(v) ? v : fallback
}

function computeInitialState() {
  const hash = readHash()
  const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [nav] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  const navigation = nav?.type ?? 'navigate'
  const intro =
    hash.arrivee ||
    introDue({
      named: hash.named,
      gallery: hash.gallery,
      rechargement: navigation !== 'navigate',
      calme
    })

  const restored = parseCycles(lis('cycles'))
  const cycles = restored.length ? restored : [defaultCycle()]

  let activeId = readStored('cycle', cycles[0]!.id, (v) => cycles.some((c) => c.id === v))
  let block = 0

  if (hash.named) {
    const found = locateIn(cycles, activeId, hash.state)
    if (found) {
      activeId = found.id
      block = found.index
    }
  }

  const activeCycle = cycles.find((c) => c.id === activeId) ?? cycles[0]!
  const state: StateId = intro ? 'idle' : (activeCycle.blocks[block]?.state ?? 'idle')
  const view: ViewId = hash.named ? 'animations' : 'personnaliser'
  const playing = intro || (hash.playing && view === 'animations')

  return {
    hash,
    gallery: hash.gallery,
    calme,
    intro,
    cycles,
    activeId,
    block,
    state,
    view,
    playing,
    resume: hash.named && hash.playing,
    resumeBlock: block,
    shape: readStored('forme', DEFAULT_SHAPE, (v) => SHAPE_BY_ID.has(v)),
    color: readStored('couleur', DEFAULT_COLOR, (v) => COLOR_BY_ID.has(v)),
    expression: readStored('expression', DEFAULT_EXPRESSION, (v) => EXPRESSION_BY_ID.has(v))
  }
}

export const INITIAL_STATE = computeInitialState()

export const galleryAtom = atom(INITIAL_STATE.gallery)
export const calmeAtom = atom(INITIAL_STATE.calme)
export const introAtom = atom(INITIAL_STATE.intro)

export const cyclesAtom = atom<Cycle[]>(INITIAL_STATE.cycles)
export const activeIdAtom = atom(INITIAL_STATE.activeId)
export const activeCycleAtom = atom((get) => {
  const cycles = get(cyclesAtom)
  const activeId = get(activeIdAtom)
  return cycles.find((c) => c.id === activeId) ?? cycles[0]!
})

export const blockAtom = atom(INITIAL_STATE.block)
export const stateAtom = atom<StateId>(INITIAL_STATE.state)
export const playingAtom = atom(INITIAL_STATE.playing)
export const elapsedAtom = atom(0)

export const viewAtom = atom<ViewId>(INITIAL_STATE.view)
export const previewAtom = atom(false)

export const shapeAtom = atom(INITIAL_STATE.shape)
export const colorAtom = atom(INITIAL_STATE.color)
export const expressionAtom = atom(INITIAL_STATE.expression)

export const cycleDialogOpenAtom = atom(false)
export const gifDialogOpenAtom = atom(false)
