import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import FluidGlassJs from './FluidGlass';
import { Player, compile, type Values } from './engine';
import { ANIMATION, DISSOLVE_PRESET, type Target } from './config';
import { runDissolve } from './dissolve';
import './landing.css';

// FluidGlass is plain JS; its inferred prop types are over-strict, so type it loosely.
const FluidGlass = FluidGlassJs as unknown as React.ComponentType<Record<string, unknown>>;

const DEFAULT_VIDEO = new URL('./assets/video.mp4', import.meta.url).href;
const CTA_W = 194, CTA_H = 57, GAP = 32;

export interface LandingPageProps {
  /** Background video (should contain an audio track if you want sound). Defaults to the bundled video. */
  videoSrc?: string;
  heading?: string;
  ctaLabel?: string;
  /** Called after the CTA's dissolve animation has fully finished. Navigate from here. */
  onComplete?: () => void;
  /** Small mute/unmute button, bottom-left. */
  showSoundButton?: boolean;
  /** Audio eases in from silence over this many seconds at the start of the video (every loop). */
  audioFadeInSeconds?: number;
  /** How long the "sound on" intro screen stays up if the visitor does nothing. 0 skips it. */
  introSeconds?: number;
}

export default function LandingPage({
  videoSrc = DEFAULT_VIDEO,
  heading = 'Craving something good ?',
  ctaLabel = "Let's find out",
  onComplete,
  showSoundButton = false,
  audioFadeInSeconds = 4,
  introSeconds = 5
}: LandingPageProps) {
  const rootRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<[number, number]>([0.5, 0.62]); // lens centre, fraction of viewport
  const lens = useRef({ offsetY: 0, opacity: 1 });               // read by the WebGL lens every frame

  const players = useMemo(() => ({
    heading: new Player((v: Values) => {
      const el = headingRef.current; if (!el) return;
      el.style.opacity = String(v.opacity);
      el.style.transform = `translate3d(0, ${v.y}px, 0)`;
    }),
    cta: new Player((v: Values) => {
      const el = ctaRef.current;
      if (el) { el.style.opacity = String(v.opacity); el.style.transform = `translate3d(0, ${v.y}px, 0)`; }
      lens.current.offsetY = v.y;
      lens.current.opacity = v.opacity;
    })
  }), []);

  /* ---------- Audio: on by default ----------
     Browsers refuse to *start* sound without a user gesture, so the video starts muted and sound switches on
     at the visitor's first click / tap / keypress. (If they arrive with sound already allowed, nothing changes.) */
  const clipRef = useRef<HTMLVideoElement | null>(null);
  const [sound, setSound] = useState(false);
  useEffect(() => { if (clipRef.current) clipRef.current.muted = !sound; }, [sound]);
  useEffect(() => {
    if (!sound) return;
    let raf = 0;
    const tick = () => {
      const clip = clipRef.current;
      if (clip) {
        const p = audioFadeInSeconds > 0 ? Math.min(1, Math.max(0, clip.currentTime / audioFadeInSeconds)) : 1;
        clip.volume = p * p * (3 - 2 * p); // smoothstep ease-in
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); if (clipRef.current) clipRef.current.volume = 1; };
  }, [sound, audioFadeInSeconds]);
  useEffect(() => {
    const first = (e: Event) => {
      if ((e.target as Element)?.closest?.('.fc-sound-btn')) return;
      setSound(true);
      const clip = clipRef.current;
      if (clip) { clip.muted = false; clip.play().catch(() => {}); }
    };
    addEventListener('pointerdown', first, { once: true });
    addEventListener('keydown', first, { once: true });
    return () => { removeEventListener('pointerdown', first); removeEventListener('keydown', first); };
  }, []);

  /* ---------- Intro screen ----------
     Sits on top while the video loads. A click, tap or key press ends it early (and, being a user gesture,
     also lets the sound start); otherwise it ends by itself after introSeconds. */
  const [introEnding, setIntroEnding] = useState(introSeconds <= 0);
  const [introGone, setIntroGone] = useState(introSeconds <= 0);
  useEffect(() => {
    if (introEnding) { const t = setTimeout(() => setIntroGone(true), 900); return () => clearTimeout(t); }
    const end = () => setIntroEnding(true);
    const t = setTimeout(end, introSeconds * 1000);
    addEventListener('pointerdown', end, { once: true });
    addEventListener('keydown', end, { once: true });
    return () => { clearTimeout(t); removeEventListener('pointerdown', end); removeEventListener('keydown', end); };
  }, [introEnding, introSeconds]);

  /* ---------- Entrance animation ---------- */
  const replay = useCallback(() => {
    for (const k of ['heading', 'cta'] as Target[]) players[k].play(ANIMATION[k]);
  }, [players]);

  // Park both on their first frame so nothing flashes before the entrance plays.
  useLayoutEffect(() => {
    for (const k of ['heading', 'cta'] as Target[]) {
      const v = compile(ANIMATION[k]).at(0);
      const el = (k === 'heading' ? headingRef : ctaRef).current!;
      el.style.opacity = String(v.opacity);
      el.style.transform = `translate3d(0, ${v.y}px, 0)`;
      if (k === 'cta') { lens.current.offsetY = v.y; lens.current.opacity = v.opacity; }
    }
  }, []);

  useEffect(() => {
    if (!introEnding) return; // the heading and button wait for the intro to finish
    let alive = true;
    document.fonts.ready.then(() => alive && replay());
    return () => { alive = false; players.heading.stop(); players.cta.stop(); };
  }, [players, replay, introEnding]);

  // Keep the CTA exactly GAP below the heading (layout height ignores the entrance transform).
  useLayoutEffect(() => {
    const place = () => {
      const bottom = innerHeight / 2 + headingRef.current!.offsetHeight / 2;
      setPos([0.5, (bottom + GAP + CTA_H / 2) / innerHeight]);
    };
    document.fonts.ready.then(place);
    place();
    addEventListener('resize', place);
    return () => removeEventListener('resize', place);
  }, []);

  /* ---------- CTA click: dissolve, then onComplete ---------- */
  const busy = useRef(false);
  const cleanupRef = useRef<(() => void) | null>(null);
  useEffect(() => () => { cleanupRef.current?.(); }, []); // remove the particle canvas if we unmount

  const onCta = useCallback(async () => {
    if (busy.current) return;
    const root = rootRef.current;
    const glCanvas = root?.querySelector<HTMLCanvasElement>('.fluid-glass__canvas');
    const h = headingRef.current, cta = ctaRef.current?.querySelector<HTMLElement>('.fc-cta');
    if (!root || !glCanvas || !h || !cta) return;
    busy.current = true;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { onComplete?.(); busy.current = false; return; } // skip the particle effect
    players.heading.stop(); players.cta.stop();
    await new Promise((r) => requestAnimationFrame(() => r(null))); // let FluidGlass draw so the capture is current
    try {
      const { cleanup } = await runDissolve({ glCanvas, heading: h, cta }, DISSOLVE_PRESET, () => root.classList.add('is-dissolving'));
      cleanupRef.current = cleanup; // the black overlay stays until you navigate / unmount
    } catch (err) {
      console.error('Dissolve failed:', err);
    }
    onComplete?.();
  }, [players, onComplete]);

  return (
    <main ref={rootRef} className="fc-landing">
      <FluidGlass
        className="fc-bg"
        text=""
        src={videoSrc}
        background="#000"
        mediaOpacity={0.8}
        control={lens.current}
        clipRef={clipRef}
        shape="pill"
        size={CTA_W}
        refraction={1.4}
        dispersion={1}
        reflection={0.65}
        shadow={0.25}
        interaction="static"
        smoothness={1}
        wobble={0}
        spin={0}
        elevation={0}
        idle={false}
        morphOnClick={false}
        intro={false}
        position={pos}
      >
        <div className="fc-cta-anchor" style={{ left: `${pos[0] * 100}%`, top: `${pos[1] * 100}%` }}>
          <div ref={ctaRef}>
            <button className="fc-cta" style={{ width: CTA_W, height: CTA_H }} onClick={onCta}>{ctaLabel}</button>
          </div>
        </div>
      </FluidGlass>

      {/* Outer wrapper owns mix-blend-mode; the inner h1 is what gets animated. */}
      <div className="fc-heading-blend">
        <h1 ref={headingRef} className="fc-heading" tabIndex={-1} data-screen-focus>{heading}</h1>
      </div>

      {!introGone && (
        <div className={`fc-intro${introEnding ? ' is-ending' : ''}`} aria-hidden={introEnding}>
          <p className="fc-intro__title">Best with sound on</p>
          <p className="fc-intro__hint">Turn your volume up, then tap anywhere</p>
          <span className="fc-intro__line" style={{ animationDuration: `${introSeconds}s` }} />
        </div>
      )}

      {showSoundButton && (
        <button className="fc-sound-btn" onClick={() => setSound((s) => !s)} aria-pressed={sound} aria-label={sound ? 'Mute sound' : 'Turn sound on'}>
          {sound ? '🔊 Sound on' : '🔇 Sound off'}
        </button>
      )}
    </main>
  );
}
