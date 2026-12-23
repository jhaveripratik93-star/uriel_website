"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mod = (n, m) => ((n % m) + m) % m;

/**
 * A photo that opens a full-screen viewer when clicked.
 * images: all photos of the piece. index: which one is shown on the page.
 * spin: the photos are a 360-degree turntable sequence (drag to rotate).
 */
export function ViewableImage({ images, index = 0, title = "", caption = "", spin = false, alt, className = "", imgClassName = "", badge = null, hoverAlt = false }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const list = (images || []).filter(Boolean);
  if (!list.length) return null;
  const shown = list[Math.min(index, list.length - 1)];

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`View ${title || "photo"} larger`}
        className={`group/view relative block w-full cursor-zoom-in overflow-hidden ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shown} alt={alt ?? title} loading="lazy" className={imgClassName} />
        {/* Optional second photo that fades in on hover, as on luxury product pages */}
        {hoverAlt && list.length > 1 && !spin && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={list[1]} alt="" aria-hidden="true" loading="lazy" className={`absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700 group-hover/view:opacity-100 ${imgClassName}`} />
        )}
        <span aria-hidden="true" className="pointer-events-none absolute bottom-4 right-4 flex h-9 w-9 items-center justify-center bg-ivory-50/90 text-sm text-ink opacity-0 backdrop-blur transition duration-300 group-hover/view:opacity-100 group-focus-visible/view:opacity-100">⤢</span>
        {badge}
        {spin && list.length > 2 && (
          <span aria-hidden="true" className="pointer-events-none absolute bottom-4 left-4 bg-ivory-50/90 px-2.5 py-1 text-[10px] tracking-[0.2em] text-ink backdrop-blur">360°</span>
        )}
      </button>
      {open && (
        <Lightbox
          images={list}
          startIndex={Math.min(index, list.length - 1)}
          title={title}
          caption={caption}
          spin={spin}
          onClose={() => {
            setOpen(false);
            trigger.current?.focus();
          }}
        />
      )}
    </>
  );
}

function ToolButton({ label, onClick, children, active = false, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      aria-pressed={active || undefined}
      className={`flex h-11 min-w-11 items-center justify-center rounded-full border px-3 text-lg text-white backdrop-blur transition focus:outline-none focus-visible:ring-2 focus-visible:ring-peacock-400 disabled:opacity-30 ${
        active ? "border-peacock-400 bg-peacock-500/40" : "border-white/25 bg-white/10 hover:bg-white/25"
      }`}
    >
      {children}
    </button>
  );
}

function Lightbox({ images, startIndex, title, caption, spin, onClose }) {
  const isSpin = spin && images.length > 2;
  const [index, setIndex] = useState(startIndex);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [tilt, setTilt] = useState({ x: 0, y: 0, on: false });
  const [dragging, setDragging] = useState(false);
  const [fit, setFit] = useState(1);
  const [autoSpin, setAutoSpin] = useState(false);

  const dialog = useRef(null);
  const stage = useRef(null);
  const img = useRef(null);
  const wrap = useRef(null);
  const drag = useRef(null);
  const closeBtn = useRef(null);
  const reduced = useRef(false);

  const resetView = useCallback(() => {
    setZoom(1);
    setRot(0);
    setPan({ x: 0, y: 0 });
  }, []);

  const go = useCallback(
    (delta) => {
      setIndex((i) => mod(i + delta, images.length));
      if (!isSpin) resetView();
    },
    [images.length, isSpin, resetView]
  );

  const zoomBy = useCallback((delta) => {
    setZoom((z) => {
      const next = clamp(Math.round((z + delta) * 100) / 100, 1, 5);
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const rotate = useCallback((deg) => setRot((r) => r + deg), []);

  // When the photo is turned sideways, shrink it so it still fits on screen.
  const measureFit = useCallback(() => {
    const el = img.current;
    const box = stage.current;
    if (!el || !box || rot % 180 === 0) return setFit(1);
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (!w || !h) return;
    setFit(Math.min(1, (box.clientWidth * 0.95) / h, (box.clientHeight * 0.95) / w));
  }, [rot]);

  useEffect(() => {
    measureFit();
    window.addEventListener("resize", measureFit);
    return () => window.removeEventListener("resize", measureFit);
  }, [measureFit, index]);

  // Lock page scroll, remember motion preference, focus the dialog.
  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Keyboard shortcuts + keep Tab inside the dialog.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") return onClose();
      if (e.key === "ArrowRight") return go(1);
      if (e.key === "ArrowLeft") return go(-1);
      if (e.key === "+" || e.key === "=") return zoomBy(0.5);
      if (e.key === "-") return zoomBy(-0.5);
      if (e.key.toLowerCase() === "r") return rotate(e.shiftKey ? -90 : 90);
      if (e.key === "0") return resetView();
      if (e.key === "Tab" && dialog.current) {
        const f = [...dialog.current.querySelectorAll("button:not([disabled])")];
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose, resetView, rotate, zoomBy]);

  // Optional automatic 360 turn.
  useEffect(() => {
    if (!autoSpin || !isSpin || reduced.current) return;
    const t = setInterval(() => setIndex((i) => mod(i + 1, images.length)), 110);
    return () => clearInterval(t);
  }, [autoSpin, isSpin, images.length]);

  const onPointerDown = (e) => {
    if (e.target.closest("button")) return;
    stage.current?.setPointerCapture?.(e.pointerId);
    // Remember whether the press began on the photo (captured pointer events report the stage as target).
    drag.current = { x: e.clientX, y: e.clientY, pan, index, moved: false, onImage: !!wrap.current?.contains(e.target) };
    setDragging(true);
    setAutoSpin(false);
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (d) {
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
      if (isSpin) setIndex(mod(d.index - Math.round(dx / 16), images.length));
      else if (zoom > 1) setPan({ x: d.pan.x + dx, y: d.pan.y + dy });
      return;
    }
    if (zoom === 1 && !reduced.current && !isSpin && stage.current) {
      const r = stage.current.getBoundingClientRect();
      setTilt({
        x: clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1),
        y: clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1),
        on: true,
      });
    }
  };

  const onPointerUp = (e) => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    // A plain click on the dark area around the photo closes the viewer.
    if (d && !d.moved && !d.onImage) onClose();
  };

  const onWheel = (e) => zoomBy(e.deltaY < 0 ? 0.25 : -0.25);
  const onDoubleClick = () => {
    if (zoom > 1) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } else setZoom(2.5);
  };

  const tilting = tilt.on && zoom === 1 && !dragging && !isSpin;
  const transform = `translate(${pan.x}px, ${pan.y}px) rotateX(${tilting ? -tilt.y * 7 : 0}deg) rotateY(${tilting ? tilt.x * 9 : 0}deg) rotate(${rot}deg) scale(${zoom * fit})`;
  const cursor = isSpin ? "cursor-ew-resize" : zoom > 1 ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in";
  const hint = isSpin ? "Drag left or right to rotate 360°" : zoom > 1 ? "Drag to move around" : images.length > 1 ? "Move your mouse to tilt · scroll to zoom" : "Move your mouse to tilt · scroll to zoom";

  const node = (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={title ? `${title}, photo viewer` : "Photo viewer"}
      className="fixed inset-0 z-50 flex animate-fade-in flex-col bg-[radial-gradient(ellipse_at_center,#4a4540_0%,#1d1b19_55%,#0b0a09_100%)] text-white"
    >
      <div className="flex items-start justify-between gap-4 px-5 py-4">
        <div className="min-w-0">
          {title && <p className="truncate font-serif text-2xl">{title}</p>}
          {caption && <p className="mt-1 line-clamp-2 max-w-xl text-sm text-white/70">{caption}</p>}
        </div>
        <button
          ref={closeBtn}
          type="button"
          onClick={onClose}
          aria-label="Close viewer"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-xl backdrop-blur hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-peacock-400"
        >
          ✕
        </button>
      </div>

      <div
        ref={stage}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => setTilt((t) => ({ ...t, on: false }))}
        onWheel={onWheel}
        className={`relative flex min-h-0 flex-1 touch-none select-none items-center justify-center overflow-hidden ${cursor}`}
        style={{ perspective: "1400px" }}
      >
        <div
          ref={wrap}
          className="relative will-change-transform"
          style={{
            transform,
            transition: dragging || reduced.current ? "none" : "transform 280ms cubic-bezier(.2,.7,.2,1)",
          }}
          onDoubleClick={onDoubleClick}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={img}
            src={images[index]}
            alt={title ? `${title}, photo ${index + 1} of ${images.length}` : `Photo ${index + 1} of ${images.length}`}
            draggable={false}
            onLoad={measureFit}
            className="block max-h-[68vh] max-w-[92vw] object-contain shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)]"
          />
          {/* Moving shine, like light sliding across a polished surface */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: tilting ? 1 : 0,
              mixBlendMode: "soft-light",
              background: `radial-gradient(circle at ${50 + tilt.x * 45}% ${50 + tilt.y * 45}%, rgba(255,255,255,0.75), rgba(255,255,255,0) 55%)`,
            }}
          />
        </div>

        {!isSpin && images.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-white/10 text-2xl backdrop-blur hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-peacock-400">‹</button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-white/10 text-2xl backdrop-blur hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-peacock-400">›</button>
          </>
        )}
      </div>

      <div className="flex flex-col items-center gap-3 px-4 pb-5 pt-3">
        {!isSpin && images.length > 1 && (
          <div className="flex max-w-full gap-2 overflow-x-auto" role="group" aria-label="Photos">
            {images.map((src, n) => (
              <button
                key={src}
                type="button"
                onClick={() => {
                  setIndex(n);
                  resetView();
                }}
                aria-label={`Show photo ${n + 1}`}
                aria-current={n === index}
                className={`h-14 w-14 shrink-0 overflow-hidden border-2 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-peacock-400 ${n === index ? "border-peacock-400" : "border-transparent opacity-60 hover:opacity-100"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2" role="toolbar" aria-label="Viewer controls">
          <ToolButton label="Rotate left (Shift+R)" onClick={() => rotate(-90)}>↺</ToolButton>
          <ToolButton label="Rotate right (R)" onClick={() => rotate(90)}>↻</ToolButton>
          <ToolButton label="Zoom out (-)" onClick={() => zoomBy(-0.5)} disabled={zoom <= 1}>−</ToolButton>
          <ToolButton label="Zoom in (+)" onClick={() => zoomBy(0.5)} disabled={zoom >= 5}>+</ToolButton>
          <ToolButton label="Reset view (0)" onClick={resetView}>⟲</ToolButton>
          {isSpin && (
            <ToolButton label={autoSpin ? "Stop auto-spin" : "Auto-spin 360°"} active={autoSpin} onClick={() => setAutoSpin((s) => !s)}>
              <span className="text-sm tracking-widest">360°</span>
            </ToolButton>
          )}
        </div>
        <p className="text-center text-xs tracking-wide text-white/60" aria-live="polite">
          {hint}
          {images.length > 1 && ` · ${index + 1} / ${images.length}`}
        </p>
      </div>
    </div>
  );

  return createPortal(node, document.body);
}
