import type { AnimConfig } from './engine';
import type { DissolveConfig } from './dissolve';

export type Target = 'heading' | 'cta';

/** Entrance animation settings (edit these numbers to retune; times in ms, Y in px, curves are cubic-bezier [x1,y1,x2,y2]). */
export const ANIMATION: Record<Target, AnimConfig> = {
  heading: {
    delay: 0,
    opacity: {
      from: 0,
      to: 1,
      duration: 8000,
      delay: 0,
      curve: [0.443, 0.241, 0.522, 1.01]
    },
    movement: {
      from: 100,
      to: 0,
      duration: 2000,
      delay: 0,
      curve: [0.217, 0.793, 0.66, 1]
    },
    bounce: {
      enabled: false,
      intensity: 12,
      duration: 12000,
      delay: 900,
      curve: [0.34, 0, 0.3, 1]
    }
  },
  cta: {
    delay: 2000,
    opacity: {
      from: 0,
      to: 1,
      duration: 1200,
      delay: 0,
      curve: [0.095, 0.429, 0.154, 0.754]
    },
    movement: {
      from: 64,
      to: -32,
      duration: 4000,
      delay: 0,
      curve: [0.105, 0.557, 0.529, 1.03]
    },
    bounce: {
      enabled: false,
      intensity: 20,
      duration: 1200,
      delay: 0,
      curve: [0.082, 1.047, 0.591, 1.008]
    }
  }
};


/** Particle-dissolve preset played when the CTA is clicked. */
export const DISSOLVE_PRESET: DissolveConfig = {
  "particle": {
    "spacing_px": 1,
    "starting_size_px": 0.2,
    "minimum_size_px": 0.01,
    "size_retained_per_interval": 0.37,
    "shrink_interval_ms": 50
  },
  "movement": {
    "duration_ms": 1200,
    "spread_distance_px": 120,
    "random_movement_percent": 300,
    "outward_direction_bias_percent": 100,
    "cubic_bezier": {
      "x1": 0.0,
      "y1": 0.52,
      "x2": 0.937,
      "y2": 0.64
    }
  },
  "opacity": {
    "fade_begins_at_percent": 4,
    "cubic_bezier": {
      "x1": 0.984,
      "y1": -0.31,
      "x2": 1.0,
      "y2": 1.0
    }
  },
  "shrinking": {
    "cubic_bezier": {
      "x1": 0.762,
      "y1": 1.295,
      "x2": 1.0,
      "y2": 1.0
    }
  }
};
