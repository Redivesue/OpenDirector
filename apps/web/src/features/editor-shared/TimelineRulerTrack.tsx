import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";
import "./editor-shared.css";

export interface TimelineRulerTrackProps {
  headerLabel: string;
  ticks: number[];
  visibleDuration: number;
  pixelsPerSecond: number;
  position: number;
  formatTime: (seconds: number) => string;
  resolveTime?: (rawTime: number) => number;
  scrollContainerRef?: RefObject<HTMLDivElement | null>;
  disabled?: boolean;
  onScrubStart?: () => void;
  onSeek: (time: number) => void;
  onScrubEnd?: () => void;
}

export function TimelineRulerTrack({
  headerLabel,
  ticks,
  visibleDuration,
  pixelsPerSecond,
  position,
  formatTime,
  resolveTime,
  scrollContainerRef,
  disabled = false,
  onScrubStart,
  onSeek,
  onScrubEnd,
}: TimelineRulerTrackProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const scrubPointer = useRef<number | null>(null);
  const onScrubEndRef = useRef(onScrubEnd);
  onScrubEndRef.current = onScrubEnd;
  const [scrubbing, setScrubbing] = useState(false);
  const [hoverPx, setHoverPx] = useState<number | null>(null);

  const timeFromRect = (clientX: number, rect: DOMRect) => {
    const width = Math.max(1, rect.width);
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / width));
    const raw = ratio * visibleDuration;
    return resolveTime ? resolveTime(raw) : raw;
  };

  const endScrub = (pointerId?: number) => {
    const activeId = scrubPointer.current;
    if (activeId === null) return;
    if (pointerId !== undefined && activeId !== pointerId) return;
    scrubPointer.current = null;
    setScrubbing(false);
    if (trackRef.current?.hasPointerCapture(activeId)) {
      trackRef.current.releasePointerCapture(activeId);
    }
    onScrubEndRef.current?.();
  };

  useEffect(() => {
    const handleBlur = () => endScrub();
    window.addEventListener("blur", handleBlur);
    return () => window.removeEventListener("blur", handleBlur);
  }, []);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0 || scrubPointer.current !== null) return;
    const track = trackRef.current;
    if (!track) return;
    event.preventDefault();
    scrubPointer.current = event.pointerId;
    setScrubbing(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    onScrubStart?.();
    onSeek(timeFromRect(event.clientX, track.getBoundingClientRect()));
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
    setHoverPx(x);
    if (scrubPointer.current !== event.pointerId) return;
    const viewport = scrollContainerRef?.current;
    if (viewport) {
      const bounds = viewport.getBoundingClientRect();
      if (event.clientX > bounds.right - 28) viewport.scrollLeft += 18;
      else if (event.clientX < bounds.left + 28) viewport.scrollLeft -= 18;
    }
    onSeek(timeFromRect(event.clientX, rect));
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (scrubPointer.current !== event.pointerId) return;
    const track = trackRef.current;
    if (track) {
      onSeek(timeFromRect(event.clientX, track.getBoundingClientRect()));
    }
    endScrub(event.pointerId);
  };

  const playheadPx = Math.max(0, position * pixelsPerSecond);
  const trackSpanPx = Math.max(1, visibleDuration * pixelsPerSecond);

  return (
    <div className="cw-timeline-ruler">
      <span>{headerLabel}</span>
      <div
        ref={trackRef}
        className={`cw-editor-ruler-track${scrubbing ? " is-scrubbing" : ""}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={(event) => endScrub(event.pointerId)}
        onLostPointerCapture={(event) => endScrub(event.pointerId)}
        onPointerLeave={() => {
          if (scrubPointer.current === null) setHoverPx(null);
        }}
      >
        {ticks.map((time) => {
          const tickPx = time * pixelsPerSecond;
          const nearEnd = trackSpanPx - tickPx < 48 && time > 0;
          return (
            <span
              key={time}
              data-origin={time === 0 || undefined}
              data-edge={nearEnd ? "end" : undefined}
              style={{ left: `${(time / visibleDuration) * 100}%` }}
            >
              {formatTime(time)}
            </span>
          );
        })}
        {hoverPx !== null && (
          <div
            className="cw-editor-ruler-hover"
            aria-hidden="true"
            style={{ transform: `translateX(${hoverPx}px)` }}
          />
        )}
        <div
          className="cw-editor-playhead-cap"
          aria-hidden="true"
          style={{ transform: `translateX(${playheadPx}px)` }}
        />
      </div>
    </div>
  );
}
