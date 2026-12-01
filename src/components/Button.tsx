import type { ButtonHTMLAttributes } from 'react'
import { cx } from '../lib/classNames'
import { GlassBackdrop } from './glass/GlassBackdrop'
import './Button.css'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost'
}

/** The one button style used across the app. */
export function Button({ variant = 'primary', className, children, ...rest }: Props) {
  const glass = variant === 'primary' // the main button is tomato glass; the quiet one stays a plain outline
  return (
    <button className={cx('btn', `btn--${variant}`, glass && 'glass-host', className)} {...rest}>
      {glass && <GlassBackdrop tint="coral" solid={0.8} />}
      {children}
    </button>
  )
}
