import { useEffect, useRef } from 'react'
import { registerGlass, type GlassTint } from './glassRenderer'
import './glass.css'

type Props = {
  tint?: GlassTint
  /** Tinted (true) or see-through (false). Changing it animates. */
  filled?: boolean
}

/**
 * Put this as the first child of any element with the `glass-host` class: it draws a glass-shader
 * shape (a pill or circle, from the host's size) behind the host's own content.
 */
export function GlassBackdrop({ tint = 'clear', filled = true }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const handle = useRef<ReturnType<typeof registerGlass> | null>(null)

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    handle.current = registerGlass(el, tint, filled)
    return () => handle.current?.cleanup()
    // Registered once; later changes go through update() below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    handle.current?.update(tint, filled)
  }, [tint, filled])

  return <canvas ref={canvas} className="glass-canvas" aria-hidden />
}
