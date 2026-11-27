import type { ButtonHTMLAttributes } from 'react'
import { cx } from '../lib/classNames'
import './Button.css'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost'
}

/** The one button style used across the app. */
export function Button({ variant = 'primary', className, ...rest }: Props) {
  return <button className={cx('btn', `btn--${variant}`, className)} {...rest} />
}
