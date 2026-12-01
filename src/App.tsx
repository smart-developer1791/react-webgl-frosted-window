import { Hand, Pause, Play, ScanLine, SlidersHorizontal, Snowflake } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { normalizeCard, readDraft, readSharedCard, saveDraft } from './card/model'
import { GlassPane, type Backend } from './glass/GlassPane'
import type { GlassRuntime } from './glass/runtime'

const Editor = lazy(() => import('./card/Editor'))

export default function App() {
  const [draft, setDraft] = useState(readDraft)
  const [shared, setShared] = useState(readSharedCard)
  const [editing, setEditing] = useState(false)
  const [paused, setPaused] = useState(false)
  const [cleared, setCleared] = useState(false)
  const [backend, setBackend] = useState<Backend>('loading')
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const controls = useRef<GlassRuntime>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const card = useMemo(() => shared ?? normalizeCard(draft), [shared, draft])

  useEffect(() => {
    if (!shared) saveDraft(draft)
  }, [draft, shared])

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => setReduced(media.matches)
    media.addEventListener('change', read)
    return () => media.removeEventListener('change', read)
  }, [])

  useEffect(() => {
    const read = () => {
      const incoming = readSharedCard()
      setShared(incoming)
      controls.current?.restore()
      setCleared(false)
      if (incoming) setEditing(false)
    }
    window.addEventListener('popstate', read)
    return () => window.removeEventListener('popstate', read)
  }, [])

  const reportBackend = useCallback((mode: Backend) => {
    setBackend(mode)
    if (mode === 'static') setCleared(false)
  }, [])

  function closeEditor() {
    setEditing(false)
    editButton.current?.focus({ preventScroll: true })
  }

  const interactive = backend === 'webgl'

  return (
    <main className="experience" onKeyDown={(event) => {
      if (editing && event.key === 'Escape') closeEditor()
    }}>
      <header className="topbar">
        <div className="brand">
          <img src="/window.svg" width="34" height="34" alt="" />
          <span>Frosted Window</span>
        </div>
        <div className="top-actions">
          {interactive && !reduced && (
            <button className="icon-button" aria-label={paused ? 'Resume motion' : 'Pause motion'}
              title={paused ? 'Resume motion' : 'Pause motion'} aria-pressed={paused} onClick={() => setPaused(!paused)}>
              {paused ? <Play size={17} /> : <Pause size={17} />}
            </button>
          )}
          {!shared && <button ref={editButton} className="button edit-button" aria-expanded={editing}
            aria-controls={editing ? 'card-editor' : undefined} onClick={() => editing ? closeEditor() : setEditing(true)}>
            <SlidersHorizontal size={17} /><span>Edit greeting</span>
          </button>}
        </div>
      </header>

      <GlassPane card={card} paused={paused} cleared={cleared}
        backend={backend} onBackend={reportBackend} controls={controls} />

      <footer className="window-controls">
        {interactive && <>
          <p id="glass-instructions" className="gesture">
            <Hand size={18} />
            {cleared ? 'The glass is clear.' : 'Drag across the glass to clear the frost.'}
            <span className="visually-hidden">Use the arrow keys when the glass has focus.</span>
          </p>
          <div className="window-actions" role="group" aria-label="Glass controls">
            <button className="button glass-action" onClick={() => {
              controls.current?.restore()
              setCleared(false)
            }}><Snowflake size={17} />Restore frost</button>
            <button className="button brass glass-action" disabled={cleared} onClick={() => {
              controls.current?.clear()
              setCleared(true)
            }}><ScanLine size={17} />Clear glass</button>
          </div>
        </>}
      </footer>

      {editing && !shared && (
        <Suspense fallback={null}><Editor draft={draft} change={setDraft} close={closeEditor} /></Suspense>
      )}
    </main>
  )
}
