import { useEffect, useRef } from 'react'
import { createClickRipples } from './liquidRipple'
import { rippleWave } from './config'
import './ripple.css'

export function RippleOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const water = createClickRipples(canvas, { wave: rippleWave })
    if (!water) return
    const onClick = (e: MouseEvent) => water.drop(e.clientX, e.clientY)
    window.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('click', onClick)
      water.destroy()
    }
  }, [])

  return <canvas ref={canvasRef} className="ripple-overlay" aria-hidden="true" />
}
