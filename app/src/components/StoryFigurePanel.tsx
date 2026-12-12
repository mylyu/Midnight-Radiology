import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import './StoryFigurePanel.css'

type Picture = { label?: string; children: ReactNode }

/** The same cropped prop, document or patient image is used in both views. */
export function StoryFigurePanel({ label, children, image, object, twoPortraits, inspect }: Picture & {
  image?: string; object?: boolean; twoPortraits?: boolean; inspect: boolean
}) {
  const [open, setOpen] = useState(false)
  return <>
    <div className={object ? 'trilogy-story-object' : 'trilogy-story-image'} data-story-image-id={image}
      data-two-portraits={twoPortraits || undefined} data-inspectable={inspect || undefined}>
      {children}
      {inspect ? <button type="button" className="figure-enlarge" aria-haspopup="dialog"
        onClick={event => { event.stopPropagation(); setOpen(true) }}>
        {label && <span>{label}</span>}<strong>⤢ 放大</strong>
      </button> : label && <span>{label}</span>}
    </div>
    {open && <PictureViewer label={label} close={() => setOpen(false)}>{children}</PictureViewer>}
  </>
}

// A native modal keeps answers inert without changing the dialogue scope,
// replaying the voice or resetting typewriter text when the player comes back.
function PictureViewer({ label, children, close }: Picture & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const focus = useRef({ x: .5, y: .5 })
  useLayoutEffect(() => { dialog.current?.showModal() }, [])
  useLayoutEffect(() => {
    const view = viewport.current!
    view.scrollLeft = view.scrollWidth * focus.current.x - view.clientWidth / 2
    view.scrollTop = view.scrollHeight * focus.current.y - view.clientHeight / 2
  }, [scale])
  function zoom(next: number, x?: number, y?: number) {
    const view = viewport.current!
    const rect = view.getBoundingClientRect()
    focus.current = {
      x: (view.scrollLeft + (x === undefined ? rect.width / 2 : x - rect.left)) / view.scrollWidth,
      y: (view.scrollTop + (y === undefined ? rect.height / 2 : y - rect.top)) / view.scrollHeight,
    }
    setScale(next)
  }
  return <dialog ref={dialog} className="figure-viewer" aria-label={label || '查看大图'}
    onClick={event => event.stopPropagation()} onClose={close}>
    <div className="figure-actions">
      <strong>{label || '查看大图'}</strong>
      <button type="button" disabled={scale === 1} aria-label="缩小" onClick={() => zoom(scale - 1)}>−</button>
      <output aria-live="polite">{scale}×</output>
      <button type="button" disabled={scale === 3} aria-label="放大" onClick={() => zoom(scale + 1)}>＋</button>
      <button type="button" onClick={() => dialog.current?.close()}>关闭</button>
    </div>
    <div className="figure-viewport" ref={viewport} onClick={event => {
      if (!(event.target as Element).closest('.trilogy-document')) zoom(scale === 1 ? 2 : 1, event.clientX, event.clientY)
    }}>
      <div className="figure-sheet" style={{width: scale * 100 + '%', height: scale * 100 + '%', '--figure-scale': scale} as CSSProperties}>{children}</div>
    </div>
  </dialog>
}
