import { Check, Link2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { limits, shareLink, type Card } from './model'

export default function Editor({ draft, change, close }: {
  draft: Card
  change: (card: Card) => void
  close: () => void
}) {
  const dismiss = useRef<HTMLButtonElement>(null)
  const [copied, setCopied] = useState(false)
  const [address, setAddress] = useState('')
  useEffect(() => dismiss.current?.focus({ preventScroll: true }), [])

  function update(patch: Partial<Card>) {
    change({ ...draft, ...patch })
    setCopied(false)
    setAddress('')
  }

  async function copy() {
    const link = shareLink(draft)
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setAddress(link)
    }
  }

  return (
    <aside id="card-editor" className="editor" aria-label="Edit greeting">
      <header className="editor-heading">
        <h2>Edit greeting</h2>
        <button className="icon-button" ref={dismiss} aria-label="Close editor" onClick={close}><X size={19} /></button>
      </header>
      <div className="fields">
        <label>Headline<input value={draft.headline} maxLength={limits.headline}
          onChange={(event) => update({ headline: event.target.value })} /></label>
        <label>Recipient<input value={draft.recipient} maxLength={limits.recipient} placeholder="Optional"
          onChange={(event) => update({ recipient: event.target.value })} /></label>
        <label>Message<textarea value={draft.message} rows={3} maxLength={limits.message}
          onChange={(event) => update({ message: event.target.value })} /></label>
        <label className="frost-setting"><span>Frost coverage <output>{draft.frost}%</output></span>
          <input type="range" min={20} max={100} value={draft.frost}
            aria-valuetext={draft.frost + '%'} onChange={(event) => update({ frost: event.target.valueAsNumber })} /></label>
      </div>
      <footer className="editor-share">
        <button className="button brass" onClick={() => void copy()}>
          {copied ? <Check size={17} /> : <Link2 size={17} />}{copied ? 'Link copied' : 'Copy postcard link'}
        </button>
        <span className="visually-hidden" role="status">{copied ? 'Postcard link copied.' : ''}</span>
        {address && <label>Postcard link<input value={address} readOnly autoFocus
          onFocus={(event) => event.currentTarget.select()} /></label>}
      </footer>
    </aside>
  )
}
