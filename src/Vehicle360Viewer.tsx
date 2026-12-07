import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { imageProps } from './imageProps';
import { mediaUrl } from './mediaUrl';

const frameCount = 36;
const autoFrameMs = 90;
const assets = {
  prevost: { name: 'Prevost H3-45 Motorcoach', width: 1280, height: 720, color: 'White' },
  ford: { name: 'Ford 350', width: 1092, height: 604, color: 'White' },
  sprinter: { name: 'Mercedes-Benz Sprinter 2500', width: 1472, height: 828, color: 'Black' },
};
type Vehicle = keyof typeof assets;
const frameUrl = (vehicle: Vehicle, frame: number) => mediaUrl(`/${vehicle}-360/frames/${String(frame).padStart(2, '0')}.webp`);

export default function Vehicle360Viewer({ vehicle }: { vehicle: Vehicle }) {
  const asset = assets[vehicle];
  const [frame, setFrame] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const decodedFrames = useRef<HTMLImageElement[]>([]);
  const currentFrame = useRef(0);
  const drag = useRef<{ x: number; frame: number } | null>(null);
  const hovering = useRef(false);
  const keyboardFocus = useRef(false);
  const resumeAfter = useRef(0);
  const hold = (milliseconds = 2500) => { resumeAfter.current = performance.now() + milliseconds; };
  const show = (next: number) => {
    hold();
    currentFrame.current = (next % frameCount + frameCount) % frameCount;
    if (canvas.current) canvas.current.style.visibility = 'hidden';
    setFrame(currentFrame.current);
  };
  const finishDrag = () => { drag.current = null; hold(); };

  useEffect(() => {
    let cancelled = false;
    // Decode the complete selected sequence before autoplay to avoid blank frames.
    setReady(false);
    const frames = Array.from({ length: frameCount }, async (_, index) => {
      const image = new Image();
      image.src = frameUrl(vehicle, index);
      await image.decode();
      return image;
    });
    void Promise.allSettled(frames).then(results => {
      if (!cancelled && results.every(result => result.status === 'fulfilled')) {
        decodedFrames.current = results.map(result => (result as PromiseFulfilledResult<HTMLImageElement>).value);
        setReady(true);
      }
    });
    return () => { cancelled = true; };
  }, [vehicle]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0 });
    if (root.current) observer.observe(root.current);
    const updateVisibility = () => setPageVisible(!document.hidden);
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => { if (preference.matches) setPlaying(false); };
    document.addEventListener('visibilitychange', updateVisibility);
    preference.addEventListener('change', updatePreference);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', updateVisibility);
      preference.removeEventListener('change', updatePreference);
    };
  }, []);

  useEffect(() => {
    if (!playing || !ready || !visible || !pageVisible || unavailable) return;
    const surface = canvas.current;
    const context = surface?.getContext('2d');
    if (!surface || !context) return;
    let request = 0;
    let lastTime = 0;
    let position = currentFrame.current;
    let paintedFrame = -1;
    const resize = () => {
      const bounds = surface.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      surface.width = Math.max(1, Math.round(bounds.width * ratio));
      surface.height = Math.max(1, Math.round(bounds.height * ratio));
      paintedFrame = -1;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    const paint = (time: number) => {
      request = requestAnimationFrame(paint);
      const elapsed = lastTime ? Math.min(time - lastTime, 50) : 0;
      lastTime = time;
      if (hovering.current || keyboardFocus.current || drag.current || time < resumeAfter.current) {
        position = currentFrame.current;
        surface.style.visibility = 'hidden';
        return;
      }
      position = (position + elapsed / autoFrameMs) % frameCount;
      const index = Math.floor(position);
      // Show one sharp source angle at a time. Crossfading different angles
      // produces doubled mirrors, windows and vehicle edges.
      surface.style.visibility = 'visible';
      if (paintedFrame === index) return;
      const image = decodedFrames.current[index];
      const scale = Math.min(surface.width / image.width, surface.height / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      const x = (surface.width - width) / 2;
      const y = (surface.height - height) / 2;
      context.globalAlpha = 1;
      context.clearRect(0, 0, surface.width, surface.height);
      context.drawImage(image, x, y, width, height);
      surface.dataset.frame = String(index);
      paintedFrame = index;
      if (currentFrame.current !== index) {
        currentFrame.current = index;
        setFrame(index);
      }
    };
    request = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(request);
      observer.disconnect();
      surface.style.visibility = 'hidden';
    };
  }, [playing, ready, visible, pageVisible, unavailable]);

  if (unavailable) {
    return <img className="fleet-image" {...imageProps(vehicle)} alt={asset.name} />;
  }

  return (
    <div className="vehicle360-viewer" data-vehicle={vehicle} ref={root}>
      <div
        className="vehicle360-stage"
        role="group"
        tabIndex={0}
        aria-label={`${asset.name} 360-degree viewer`}
        aria-describedby={`${vehicle}-360-hint`}
        onPointerEnter={event => { if (event.pointerType === 'mouse') hovering.current = true; }}
        onPointerLeave={() => { hovering.current = false; hold(1200); }}
        onFocus={event => { keyboardFocus.current = event.currentTarget.matches(':focus-visible'); }}
        onBlur={() => { keyboardFocus.current = false; hold(1200); }}
        onKeyDown={event => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          keyboardFocus.current = true;
          if (event.key === 'Home') show(0);
          else if (event.key === 'End') show(frameCount - 1);
          else show(frame + (event.key === 'ArrowRight' ? 1 : -1));
        }}
        onPointerDown={event => {
          keyboardFocus.current = false;
          if (event.pointerType === 'mouse') return;
          drag.current = { x: event.clientX, frame };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          if (event.pointerType === 'mouse') {
            const bounds = event.currentTarget.getBoundingClientRect();
            show(Math.min(frameCount - 1, Math.max(0, Math.floor((event.clientX - bounds.left) / bounds.width * frameCount))));
          } else if (drag.current) {
            show(drag.current.frame - Math.trunc((event.clientX - drag.current.x) / 12));
          }
        }}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onLostPointerCapture={finishDrag}
      >
        <img
          className="vehicle360-image"
          src={frameUrl(vehicle, frame)}
          width={asset.width}
          height={asset.height}
          alt={`${asset.color} ${asset.name} shown in a 360-degree vehicle view`}
          draggable={false}
          onError={() => setUnavailable(true)}
        />
        <canvas ref={canvas} className="vehicle360-canvas" aria-hidden="true" />
        <span className="vehicle360-badge mono" aria-hidden="true">360° VIEW</span>
      </div>
      <div className="vehicle360-controls">
        <button type="button" onClick={() => show(frame - 1)} aria-label={`Rotate ${asset.name} left`}>
          <ArrowLeft size={18} aria-hidden="true" />
        </button>
        <output className="mono" aria-label="Vehicle rotation">{frame * 10}° / 360°</output>
        <button type="button" onClick={() => show(frame + 1)} aria-label={`Rotate ${asset.name} right`}>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="vehicle360-play"
          data-playing={playing}
          aria-label={playing ? 'Pause automatic rotation' : 'Start automatic rotation'}
          title={playing ? 'Pause automatic rotation' : 'Start automatic rotation'}
          onClick={() => { resumeAfter.current = 0; setPlaying(current => !current); }}
        >
          {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
        </button>
      </div>
      <p id={`${vehicle}-360-hint`}>Auto-rotates when in view. Move across, swipe or use the arrows to explore.</p>
      {vehicle === 'prevost' && <p className="vehicle360-reference">Supplied vehicle reference view.</p>}
    </div>
  );
}
