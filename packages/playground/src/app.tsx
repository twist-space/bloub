import { useEffect, useRef, useState } from 'react'
import { useAtom, useAtomValue, useSetAtom } from 'jotai'
import {
  BloubBot,
  DEFAULT_SHAPE,
  HUMEURS,
  POSES,
  SEQUENCE,
  STATES,
  blockAt,
  blocksWith,
  makeBlock,
  totalDuration,
  type BloubBotHandle,
  type StateId
} from '@twist-space/react-bloub'
import { BotTile } from './components/bot-tile'
import { Customizer } from './components/customizer'
import { CycleDialog } from './components/cycle-dialog'
import { ExportBar } from './components/export-bar'
import { GifDialog } from './components/gif-dialog'
import { Settings } from './components/settings'
import { SideRail } from './components/side-rail'
import { Timeline } from './components/timeline'
import { useI18n } from './i18n/use-i18n'
import {
  INITIAL_STATE,
  activeCycleAtom,
  activeIdAtom,
  blockAtom,
  calmeAtom,
  colorAtom,
  cycleDialogOpenAtom,
  cyclesAtom,
  elapsedAtom,
  expressionAtom,
  galleryAtom,
  gifDialogOpenAtom,
  introAtom,
  locateIn,
  playingAtom,
  previewAtom,
  readHash,
  shapeAtom,
  stateAtom,
  viewAtom
} from './state/playground-atoms'
import {
  copie,
  copieTexte,
  cycleVersGif,
  cycleVersMp4,
  svgAutonome,
  telecharge,
  versGifAnime,
  versPng,
  versSvgAnime
} from './ui/capture'
import {
  ACTION_BY_ID,
  ANIM_IMAGES,
  ANIM_PAS,
  BLANC,
  CYCLE_TAILLE,
  FOND_GIF_DEFAUT,
  FORMAT_CYCLE_DEFAUT,
  GIF_IMAGES,
  GIF_PAS,
  Abandon,
  couleurDeFond,
  cycleImages,
  cyclePas,
  nomFichier,
  type ActionId,
  type EtatExport,
  type FondGif,
  type FormatCycle
} from './ui/export'
import { INTRO, INTRO_GAZE, POSE_AT } from './ui/intro'
import { ecris } from './ui/stockage'

const REST = [makeBlock('idle')]
const ENTREE = [makeBlock('swirl'), makeBlock('idle')]
const ENTREE_CALME = [makeBlock('idle')]

const RETARD_ARRIVEE = 400
const CONFIRMATION_MS = 1800
const HUMEUR_MS = 4200
const WORDMARK = 'BLOUB'
const ORDERED_STATES = SEQUENCE.map((id) => STATES.find((s) => s.id === id)!)

function GalleryView() {
  const { t } = useI18n()
  const shape = useAtomValue(shapeAtom)
  const color = useAtomValue(colorAtom)
  const expression = useAtomValue(expressionAtom)

  return (
    <div className="p-5">
      <a className="text-xs text-[var(--muted)] underline underline-offset-2" href="#">
        {t('gallery.back')}
      </a>
      <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-3">
        {ORDERED_STATES.map((item) => (
          <figure key={item.id} className="flex flex-col items-center">
            <BloubBot
              state={item.id}
              size={210}
              shape={shape}
              color={color}
              expression={expression}
              frozenAt={POSES[item.id]}
            />
            <figcaption className="text-xs text-[var(--muted)]">{t(`states.${item.id}`)}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

function AnimationStatesPanel({ onAddBlock }: { onAddBlock: (id: StateId) => void }) {
  const { t } = useI18n()
  const state = useAtomValue(stateAtom)
  const shape = useAtomValue(shapeAtom)
  const color = useAtomValue(colorAtom)
  const expression = useAtomValue(expressionAtom)

  return (
    <>
      <h2 className="text-sm font-semibold">{t('panel.animations')}</h2>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {ORDERED_STATES.map((item) => (
          <BotTile
            key={item.id}
            label={t(`states.${item.id}`)}
            selected={item.id === state}
            state={item.id}
            shape={shape}
            color={color}
            expression={expression}
            frozenAt={POSES[item.id]}
            onClick={() => onAddBlock(item.id)}
          />
        ))}
      </div>
    </>
  )
}

export function App() {
  const { t, formatCycleName } = useI18n()

  const [gallery, setGallery] = useAtom(galleryAtom)
  const [calme, setCalme] = useAtom(calmeAtom)
  const [intro, setIntro] = useAtom(introAtom)
  const [cycles, setCycles] = useAtom(cyclesAtom)
  const [activeId, setActiveId] = useAtom(activeIdAtom)
  const cycle = useAtomValue(activeCycleAtom)
  const [block, setBlock] = useAtom(blockAtom)
  const [state, setStateId] = useAtom(stateAtom)
  const [playing, setPlaying] = useAtom(playingAtom)
  const setElapsed = useSetAtom(elapsedAtom)
  const [view, setView] = useAtom(viewAtom)
  const [preview, setPreview] = useAtom(previewAtom)

  const shape = useAtomValue(shapeAtom)
  const color = useAtomValue(colorAtom)
  const expression = useAtomValue(expressionAtom)

  const [cycleDialogOpen, setCycleDialogOpen] = useAtom(cycleDialogOpenAtom)
  const setGifDialogOpen = useSetAtom(gifDialogOpenAtom)

  const [humeur, setHumeur] = useState<string | null>(null)
  const [barreCachee, setBarreCachee] = useState(false)
  const [formatCycle, setFormatCycle] = useState<FormatCycle>(FORMAT_CYCLE_DEFAUT)
  const [fondCycle, setFondCycle] = useState<FondGif>(FOND_GIF_DEFAUT)
  const [avancementCycle, setAvancementCycle] = useState<number | null>(null)
  const [erreurCycle, setErreurCycle] = useState(false)
  const [etatExport, setEtatExport] = useState<EtatExport>('pret')
  const [fondGif, setFondGif] = useState<FondGif>(FOND_GIF_DEFAUT)

  const cyclesRef = useRef(cycles)
  cyclesRef.current = cycles
  const activeIdRef = useRef(activeId)
  activeIdRef.current = activeId
  const introRef = useRef(intro)
  introRef.current = intro
  const viewRef = useRef(view)
  viewRef.current = view
  const blockRef = useRef(block)
  blockRef.current = block
  const playingRef = useRef(playing)
  playingRef.current = playing

  const resumeRef = useRef(INITIAL_STATE.resume)
  const resumeBlockRef = useRef(INITIAL_STATE.resumeBlock)
  const writtenHashRef = useRef('')
  const botRef = useRef<BloubBotHandle | null>(null)
  const abandonCycleRef = useRef<AbortController | null>(null)
  const confirmationRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleChange = (event: MediaQueryListEvent) => setCalme(event.matches)
    mq.addEventListener('change', handleChange)
    return () => mq.removeEventListener('change', handleChange)
  }, [setCalme])

  useEffect(() => {
    const id = setTimeout(() => ecris('cycles', JSON.stringify(cycles)), 250)
    return () => clearTimeout(id)
  }, [cycles])

  useEffect(() => {
    const flush = () => ecris('cycles', JSON.stringify(cyclesRef.current))
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [])

  useEffect(() => ecris('cycle', activeId), [activeId])
  useEffect(() => ecris('forme', shape), [shape])
  useEffect(() => ecris('couleur', color), [color])
  useEffect(() => ecris('expression', expression), [expression])

  const mountedPreview = useRef(false)
  useEffect(() => {
    if (!mountedPreview.current) {
      mountedPreview.current = true
      return
    }
    setPlaying(preview)
  }, [preview, setPlaying])

  const mountedView = useRef(false)
  const prevViewRef = useRef(view)
  useEffect(() => {
    if (!mountedView.current) {
      mountedView.current = true
      prevViewRef.current = view
      return
    }
    const before = prevViewRef.current
    prevViewRef.current = view
    setIntro(false)
    if (before === 'animations') {
      resumeRef.current = playingRef.current
      resumeBlockRef.current = blockRef.current
    }
    if (view === 'animations') {
      setPlaying(resumeRef.current)
      setBlock(resumeBlockRef.current)
      return
    }
    setBlock(0)
    setPlaying(view === 'reglages')
  }, [view, setBlock, setIntro, setPlaying])

  useEffect(() => {
    if (view === 'reglages') botRef.current?.seek(0, 0)
  }, [view])

  const mountedBlock = useRef(false)
  useEffect(() => {
    if (!mountedBlock.current) {
      mountedBlock.current = true
      return
    }
    if (introRef.current) {
      if (block >= INTRO.length - 1) {
        setIntro(false)
        setPlaying(false)
      }
      return
    }
    if (viewRef.current === 'reglages' && block > 0) setPlaying(false)
  }, [block, setIntro, setPlaying])

  const nue = intro && block < POSE_AT
  const nuePrevRef = useRef(nue)
  useEffect(() => {
    const before = nuePrevRef.current
    nuePrevRef.current = nue
    if (!before || nue) return
    setBarreCachee(true)
    const id = setTimeout(() => setBarreCachee(false), RETARD_ARRIVEE)
    return () => clearTimeout(id)
  }, [nue])

  useEffect(() => {
    if (view !== 'reglages') {
      setHumeur(null)
      return
    }
    let index = 0
    const id = setInterval(() => {
      setHumeur(HUMEURS[index % HUMEURS.length]!)
      index++
    }, HUMEUR_MS)
    return () => clearInterval(id)
  }, [view])

  useEffect(() => {
    const handleHashChange = () => {
      if (location.hash === writtenHashRef.current) {
        writtenHashRef.current = ''
        return
      }
      const next = readHash()
      if (next.arrivee && !INITIAL_STATE.hash.arrivee) {
        location.reload()
        return
      }
      setGallery(next.gallery)
      if (next.gallery || !next.named) return

      const found = locateIn(cyclesRef.current, activeIdRef.current, next.state)
      if (!found) return
      setView('animations')
      setActiveId(found.id)
      setBlock(found.index)
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [setActiveId, setBlock, setGallery, setView])

  const mountedUrl = useRef(false)
  useEffect(() => {
    if (!mountedUrl.current) {
      mountedUrl.current = true
      return
    }
    if (view !== 'animations') return
    writtenHashRef.current = `#etat=${state}${playing ? '' : '&stop'}`
    location.replace(writtenHashRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, playing])

  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPreview(false)
    }
    window.addEventListener('keydown', handleKeydown)
    return () => window.removeEventListener('keydown', handleKeydown)
  }, [setPreview])

  useEffect(() => {
    if (cycleDialogOpen) setErreurCycle(false)
  }, [cycleDialogOpen])

  const handleAddBlock = (id: StateId) => {
    setCycles(cycles.map((c) => (c.id === cycle.id ? { ...c, blocks: blocksWith(c.blocks, id) } : c)))
  }

  const handleSeek = (seconds: number) => {
    const { index, elapsed: offset } = blockAt(cycle.blocks, seconds)
    botRef.current?.seek(index, offset)
  }

  const handleExportCycle = async () => {
    if (avancementCycle !== null) return
    setErreurCycle(false)
    const controller = new AbortController()
    abandonCycleRef.current = controller

    const blocks = cycle.blocks
    const format = formatCycle
    const frames = cycleImages(totalDuration(blocks), format)
    const step = cyclePas(format)
    const size = CYCLE_TAILLE[format]
    const settings = { shape, color, expression }
    const onProgress = (done: number, total: number) => setAvancementCycle(done / total)

    setAvancementCycle(0)
    try {
      const isMp4 = format === 'mp4'
      const blob = isMp4
        ? await cycleVersMp4(settings, blocks, size, frames, step, BLANC, onProgress, controller.signal)
        : await cycleVersGif(
            settings,
            blocks,
            size,
            frames,
            step,
            couleurDeFond(fondCycle),
            onProgress,
            controller.signal
          )
      telecharge(blob, nomFichier(formatCycleName(cycle), '', '', isMp4 ? 'mp4' : 'gif'))
      setCycleDialogOpen(false)
    } catch (error) {
      if (!(error instanceof Abandon)) setErreurCycle(true)
    } finally {
      setAvancementCycle(null)
      abandonCycleRef.current = null
    }
  }

  const handleCancelCycleExport = () => {
    abandonCycleRef.current?.abort()
  }

  const handleExport = async (id: ActionId, confirmed = false) => {
    if (etatExport === 'occupe') return

    const action = ACTION_BY_ID.get(id)
    if (!action) return

    if (!confirmed && action.mode === 'gif') {
      setGifDialogOpen(true)
      return
    }

    const svg = botRef.current?.svg
    if (!svg) return

    clearTimeout(confirmationRef.current)
    setEtatExport('occupe')
    const fileName = () => nomFichier(shape, expression, color, action.extension, action.suffixe)

    try {
      if (action.mode === 'anime') {
        telecharge(await versSvgAnime({ shape, color, expression }, action.taille, ANIM_IMAGES, ANIM_PAS), fileName())
        setEtatExport('exporte')
      } else if (action.mode === 'gif') {
        const background = couleurDeFond(fondGif)
        telecharge(
          await versGifAnime({ shape, color, expression }, action.taille, GIF_IMAGES, GIF_PAS, background),
          fileName()
        )
        setEtatExport('exporte')
      } else {
        const markup = svgAutonome(svg, action.taille)
        if (action.mode === 'copieImage') {
          await copie(versPng(markup, action.taille))
          setEtatExport('copie')
        } else if (action.mode === 'copieTexte') {
          await copieTexte(markup)
          setEtatExport('copie')
        } else {
          const blob =
            action.extension === 'svg'
              ? new Blob([markup], { type: 'image/svg+xml' })
              : await versPng(markup, action.taille)
          telecharge(blob, fileName())
          setEtatExport('exporte')
        }
      }
    } catch {
      setEtatExport('erreur')
    }

    confirmationRef.current = setTimeout(() => setEtatExport('pret'), CONFIRMATION_MS)
  }

  const gauche = !nue && view === 'reglages'
  const droite = !nue && view !== 'reglages'
  const effectiveShape = view === 'reglages' || nue ? DEFAULT_SHAPE : shape
  const played = intro
    ? INTRO
    : view === 'animations'
      ? cycle.blocks
      : view !== 'reglages'
        ? REST
        : calme
          ? ENTREE_CALME
          : ENTREE

  if (gallery) {
    return <GalleryView />
  }

  return (
    <>
      <h1 className="sr-only">{t('app.name')}</h1>

      {!preview ? (
        <SideRail className="rail" inert={nue} />
      ) : (
        <button
          type="button"
          className="fixed top-5 right-5 z-30 flex cursor-pointer items-center gap-1.5 rounded-lg bg-white/80 px-2.5 py-1.5 text-xs text-[var(--muted)] shadow-sm backdrop-blur transition hover:text-[var(--ink)]"
          onClick={() => setPreview(false)}
        >
          {t('preview.exit')}
          <kbd className="rounded bg-black/5 px-1 py-0.5 text-[10px]">{t('preview.key')}</kbd>
        </button>
      )}

      <div
        className={`scene min-h-full items-stretch justify-center p-8 max-lg:flex max-lg:flex-col max-lg:gap-10 max-lg:px-5 ${
          !preview && view === 'animations' ? 'pb-[calc(var(--timeline)_+_1rem)]' : ''
        } ${!preview ? 'max-lg:pt-20' : ''} ${
          nue || preview ? 'scene--seule' : view === 'reglages' ? 'scene--gauche' : ''
        }`}
      >
        {!preview && (
          <aside
            className={`panneau scene__gauche w-full lg:flex lg:h-[calc(100dvh_-_3rem_-_var(--timeline))] lg:w-80 lg:shrink-0 lg:flex-col lg:justify-center lg:self-start lg:-translate-y-12 lg:pl-14 ${
              gauche ? 'panneau--ouvert max-lg:order-2' : 'max-lg:hidden'
            }`}
          >
            <Settings />
          </aside>
        )}

        <main
          className={`scene__avatar relative flex flex-1 items-center justify-center max-lg:order-1 max-lg:flex-col max-lg:gap-4 lg:self-start ${
            preview ? 'lg:min-h-[calc(100dvh_-_4rem)]' : 'lg:min-h-[calc(100dvh_-_3rem_-_var(--timeline))]'
          }`}
        >
          <div
            className={`avatar flex aspect-square w-full items-center justify-center ${
              preview
                ? 'max-w-[min(560px,calc(100dvh_-_6rem))]'
                : 'max-w-[min(460px,calc(100dvh_-_var(--timeline)_-_7rem))]'
            } ${nue ? 'avatar--intro' : ''} ${view === 'reglages' && !preview ? 'avatar--geant' : ''}`}
          >
            <BloubBot
              ref={botRef}
              className="h-auto max-w-full"
              state={state}
              onStateChange={setStateId}
              block={block}
              onBlockChange={setBlock}
              onElapsedChange={setElapsed}
              playing={playing}
              onPlayingChange={setPlaying}
              cycle={played}
              size={preview ? 560 : 440}
              shape={effectiveShape}
              color={color}
              expression={humeur ?? expression}
              follow={view === 'reglages'}
              gaze={intro ? INTRO_GAZE : null}
              ariaLabel={t('app.botAria')}
            />
          </div>

          {view === 'personnaliser' && !preview && (
            <div
              className={`barre-export ${nue || barreCachee ? 'barre-export--cachee' : ''}`}
              inert={nue || barreCachee}
            >
              <ExportBar etat={etatExport} onExport={handleExport} />
            </div>
          )}

          {view === 'animations' && !preview && (
            <CycleDialog
              format={formatCycle}
              onFormatChange={setFormatCycle}
              fond={fondCycle}
              onFondChange={setFondCycle}
              avancement={avancementCycle}
              erreur={erreurCycle}
              onConfirm={handleExportCycle}
              onAnnuler={handleCancelCycleExport}
            />
          )}

          {view === 'personnaliser' && !preview && (
            <GifDialog
              fond={fondGif}
              onFondChange={setFondGif}
              onConfirm={() => handleExport('gif', true)}
            />
          )}
        </main>

        {!preview && (
          <aside
            className={`panneau scene__droite w-full lg:w-80 lg:shrink-0 ${
              droite ? 'panneau--ouvert max-lg:order-2' : 'max-lg:hidden'
            }`}
          >
            {view === 'animations' ? <AnimationStatesPanel onAddBlock={handleAddBlock} /> : <Customizer />}
          </aside>
        )}
      </div>

      {view === 'reglages' && !preview && (
        <p className="wordmark" aria-hidden="true">
          {WORDMARK}
        </p>
      )}

      {view === 'animations' && !preview && <Timeline onSeek={handleSeek} />}
    </>
  )
}
