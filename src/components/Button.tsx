import type { ButtonHTMLAttributes } from 'react'
import { cx } from '../lib/classNames'
import { GlassBackdrop } from './glass/GlassBackdrop'
import './Button.css'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost'
}

/** The one button style used across the app: tomato glass for the main action, clear glass for the quiet one. */
export function Button({ variant = 'primary', className, children, ...rest }: Props) {
  return (
    <button className={cx('btn', `btn--${variant}`, 'glass-host', className)} {...rest}>
      {variant === 'primary' ? <GlassBackdrop tint="coral" solid={0.8} /> : <GlassBackdrop tint="clear" filled={false} />}
      {children}
    </button>
  )
}
