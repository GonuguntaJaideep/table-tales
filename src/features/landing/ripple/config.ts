import type { RippleWave } from './liquidRipple'

// Values from the supplied reference screenshot. `swell`, `refraction` and
// `caustics` are kept for reference but unused: the transparent shader has no
// ambient swell, no background gradient to refract, and no caustics.
export const rippleWave: RippleWave = {
  swell: 0.64,
  amplitude: 0.1,
  ringSpeed: 0.32,
  decay: 0.96,
  wavelength: 60,
  refraction: 0.12,
  caustics: 0.53,
  specular: 1.31,
}
