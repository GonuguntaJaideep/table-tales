import { RippleOverlay } from './ripple/RippleOverlay';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import FluidGlassJs from './FluidGlass';
import { Player, compile, type Values } from './engine';
import { ANIMATION, DISSOLVE_PRESET, type Target } from './config';
import { runDissolve } from './dissolve';
import './landing.css';

// FluidGlass is plain JS; its inferred prop types are over-strict, so type it loosely.
const FluidGlass = FluidGlassJs as unknown as React.ComponentType<Record<string, unknown>>;

const DEFAULT_VIDEO = new URL('./assets/video.mp4', import.meta.url).href;
const DEFAULT_AUDIO = new URL('./assets/final_audio.mp3', import.meta.url).href;
const CTA_W = 194, CTA_H = 57, GAP = 32;
const INTRO_FADE_MS = 1200; // intro elements fade 1 -> 0 (keep in step with the transition in landing.css)
const BLACK_MS = 2400;      // plain black before the video starts
const AUDIO_FADE_OUT_MS = DISSOLVE_PRESET.movement.duration_ms; // soundtrack fades out over the dissolve when the button is clicked
const VIDEO_FADE_IN_MS = 2400; // video opacity 0 -> 1. The heading and button start when this ends.

export interface LandingPageProps {
  /** Background video (silent; its sound comes from audioSrc). Defaults to the bundled video. */
  videoSrc?: string;
  /** Soundtrack. Starts when the black screen starts and plays once. Defaults to the bundled audio. */
  audioSrc?: string;
  heading?: string;
  ctaLabel?: string;
  /** Called after the CTA's dissolve animation has fully finished. Navigate from here. */
  onComplete?: () => void;
  /** Small mute/unmute button, bottom-left. */
  showSoundButton?: boolean;
  /** How long the "sound on" intro screen stays up if the visitor does nothing. 0 skips it. */
  introSeconds?: number;
}

export default function LandingPage({
  videoSrc = DEFAULT_VIDEO,
  audioSrc = DEFAULT_AUDIO,
  heading = 'Craving something good ?',
  ctaLabel = "Let's find out",
  onComplete,
  showSoundButton = false,
  introSeconds = 5
}: LandingPageProps) {
  const rootRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<[number, number]>([0.5, 0.62]); // lens centre, fraction of viewport
  const lens = useRef({ offsetY: 0, opacity: 1, mediaFade: 0, holdVideo: introSeconds > 0 }); // holdVideo keeps the video paused until the intro is over               // read by the WebGL lens every frame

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

  /* ---------- Audio ----------
     The video is silent; the soundtrack is a separate file that starts when the black screen starts.
     Browsers refuse to start sound without a user gesture, so if the visitor has not clicked / tapped / pressed
     a key by then, the soundtrack starts at their first gesture, jumping in at the point it would have reached. */
  const clipRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioClock = useRef<number | null>(null); // performance.now() when the soundtrack was due to start
  const [sound, setSound] = useState(true);
  useEffect(() => {
    const audio = new Audio(audioSrc);
    audio.preload = 'auto';
    audioRef.current = audio;
    return () => { audio.pause(); audioRef.current = null; };
  }, [audioSrc]);
  useEffect(() => { if (audioRef.current) audioRef.current.muted = !sound; }, [sound]);
  const startAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audioClock.current === null || !audio.paused) return;
    audio.currentTime = (performance.now() - audioClock.current) / 1000;
    audio.play().catch(() => {}); // refused without a gesture: the first-gesture listener below retries
  }, []);
  useEffect(() => {
    const first = (e: Event) => {
      if ((e.target as Element)?.closest?.('.fc-sound-btn')) return;
      startAudio();
    };
    addEventListener('pointerdown', first);
    addEventListener('keydown', first);
    return () => { removeEventListener('pointerdown', first); removeEventListener('keydown', first); };
  }, [startAudio]);

  /* ---------- Intro sequence ----------
     intro   : "sound on" screen. A click / tap / key press ends it early (and, being a gesture, lets sound start).
     fadeout : everything on the intro fades 1 -> 0.
     black   : plain black screen.
     play    : the video starts and fades in; when that finishes, the heading and button animate in. */
  const [phase, setPhase] = useState<'intro' | 'fadeout' | 'black' | 'play'>(introSeconds > 0 ? 'intro' : 'play');
  useEffect(() => {
    if (phase === 'intro') {
      const end = () => setPhase('fadeout');
      const t = setTimeout(end, introSeconds * 1000);
      addEventListener('pointerdown', end, { once: true });
      addEventListener('keydown', end, { once: true });
      return () => { clearTimeout(t); removeEventListener('pointerdown', end); removeEventListener('keydown', end); };
    }
    if (phase === 'black' || phase === 'play') {
      if (audioClock.current === null) { audioClock.current = performance.now(); startAudio(); } // soundtrack starts with the black screen
    }
    if (phase === 'fadeout') { const t = setTimeout(() => setPhase('black'), INTRO_FADE_MS); return () => clearTimeout(t); }
    if (phase === 'black') { const t = setTimeout(() => setPhase('play'), BLACK_MS); return () => clearTimeout(t); }
    // phase === 'play': release the video from the start and fade it in.
    const l = lens.current;
    l.holdVideo = false;
    const clip = clipRef.current;
    if (clip) { clip.currentTime = 0; clip.play().catch(() => {}); }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / VIDEO_FADE_IN_MS);
      l.mediaFade = p;
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, introSeconds, startAudio]);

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
    if (phase !== 'play') return; // the heading and button wait until the video has finished fading in
    let alive = true;
    let timer = 0;
    document.fonts.ready.then(() => { if (alive) timer = window.setTimeout(replay, VIDEO_FADE_IN_MS); });
    return () => { alive = false; clearTimeout(timer); players.heading.stop(); players.cta.stop(); };
  }, [players, replay, phase]);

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
    // Fade the soundtrack out over the same time the page takes to dissolve.
    const fadeStart = performance.now();
    const fade = (now: number) => {
      const audio = audioRef.current;
      if (!audio) return; // landing page already unmounted
      const p = Math.min(1, (now - fadeStart) / AUDIO_FADE_OUT_MS);
      audio.volume = 1 - p;
      if (p < 1) requestAnimationFrame(fade);
    };
    requestAnimationFrame(fade);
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

      {(phase === 'intro' || phase === 'fadeout') && (
        <div className={`fc-intro${phase === 'fadeout' ? ' is-ending' : ''}`} aria-hidden={phase === 'fadeout'}>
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
      {/* Outside the intro overlay on purpose (it unmounts and would cut ripples short), but gone once the video starts. */}
      {phase !== 'play' && <RippleOverlay />}
    </main>
  );
}
