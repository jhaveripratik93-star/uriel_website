/* Uriel Diamonds: Full-screen photo viewer: any [data-viewer] button opens it (zoom, pan, tilt, rotate,
 * keyboard shortcuts, 360° drag-to-spin for turntable photo sets).
 * Uses the helpers in static/js/site/core.js. */
(function () {
  "use strict";
  const { clamp, mod, reducedMotion, pad, el, restartAnimation } = window.Uriel;

  const ROUND_BTN = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-xl backdrop-blur hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400";
  const SIDE_BTN = "absolute top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-white/10 text-2xl backdrop-blur hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400";
  const TOOL_BTN = "flex h-11 min-w-11 items-center justify-center rounded-full border px-3 text-lg text-white backdrop-blur transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 disabled:opacity-30 border-white/25 bg-white/10 hover:bg-white/25";
  const TOOL_ON = "border-gold-400 bg-gold-500/40";

  function openViewer(trigger) {
    let images;
    try { images = JSON.parse(trigger.dataset.images || "[]").filter(Boolean); } catch (e) { images = []; }
    if (!images.length) return;
    const title = trigger.dataset.title || "";
    const caption = trigger.dataset.caption || "";
    const isSpin = trigger.dataset.spin === "true" && images.length > 2;
    const reduced = reducedMotion();

    const s = {
      index: clamp(parseInt(trigger.dataset.index || "0", 10) || 0, 0, images.length - 1),
      zoom: 1, rot: 0, pan: { x: 0, y: 0 }, tilt: { x: 0, y: 0, on: false },
      dragging: false, fit: 1, autoSpin: false,
    };
    let drag = null;
    let spinTimer = null;

    // Build the dialog
    const dialog = el("div", "fixed inset-0 z-50 flex animate-fade-in flex-col bg-[radial-gradient(ellipse_at_center,#4a4540_0%,#1d1b19_55%,#0b0a09_100%)] text-white", {
      role: "dialog", "aria-modal": "true", "aria-label": title ? `${title}, photo viewer` : "Photo viewer",
    });
    const top = el("div", "flex items-start justify-between gap-4 px-5 py-4");
    const head = el("div", "min-w-0");
    if (title) head.append(el("p", "truncate font-serif text-2xl", { text: title }));
    if (caption) head.append(el("p", "mt-1 line-clamp-2 max-w-xl text-sm text-white/70", { text: caption }));
    const closeBtn = el("button", ROUND_BTN, { type: "button", "aria-label": "Close viewer", text: "✕" });
    top.append(head, closeBtn);

    const stage = el("div", "relative flex min-h-0 flex-1 touch-none select-none items-center justify-center overflow-hidden");
    stage.style.perspective = "1400px";
    const wrap = el("div", "relative will-change-transform");
    const img = el("img", "block max-h-[68vh] max-w-[92vw] object-contain shadow-[0_40px_90px_-20px_rgba(0,0,0,0.9)]", { draggable: "false" });
    // Moving shine, like light sliding across a polished surface
    const shine = el("span", "pointer-events-none absolute inset-0 transition-opacity duration-300", { "aria-hidden": "true" });
    shine.style.mixBlendMode = "soft-light";
    wrap.append(img, shine);
    stage.append(wrap);

    let prevBtn = null;
    let nextBtn = null;
    if (!isSpin && images.length > 1) {
      prevBtn = el("button", SIDE_BTN + " left-3", { type: "button", "aria-label": "Previous photo", text: "‹" });
      nextBtn = el("button", SIDE_BTN + " right-3", { type: "button", "aria-label": "Next photo", text: "›" });
      stage.append(prevBtn, nextBtn);
    }

    const bottom = el("div", "flex flex-col items-center gap-3 px-4 pb-5 pt-3");
    const thumbs = [];
    if (!isSpin && images.length > 1) {
      const row = el("div", "flex max-w-full gap-2 overflow-x-auto", { role: "group", "aria-label": "Photos" });
      images.forEach((src, n) => {
        const b = el("button", "h-14 w-14 shrink-0 overflow-hidden border-2 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400", { type: "button", "aria-label": `Show photo ${n + 1}` });
        b.append(el("img", "h-full w-full object-cover", { src, alt: "" }));
        b.addEventListener("click", () => { s.index = n; resetView(); render(); });
        thumbs.push(b);
        row.append(b);
      });
      bottom.append(row);
    }
    const toolbar = el("div", "flex flex-wrap items-center justify-center gap-2", { role: "toolbar", "aria-label": "Viewer controls" });
    const tool = (label, text, onClick) => {
      const b = el("button", TOOL_BTN, { type: "button", "aria-label": label, title: label, text });
      b.addEventListener("click", onClick);
      toolbar.append(b);
      return b;
    };
    tool("Rotate left (Shift+R)", "↺", () => rotate(-90));
    tool("Rotate right (R)", "↻", () => rotate(90));
    const zoomOutBtn = tool("Zoom out (-)", "−", () => zoomBy(-0.5));
    const zoomInBtn = tool("Zoom in (+)", "+", () => zoomBy(0.5));
    tool("Reset view (0)", "⟲", () => { resetView(); render(); });
    let spinBtn = null;
    if (isSpin) {
      spinBtn = tool("Auto-spin 360°", "", () => setAutoSpin(!s.autoSpin));
      spinBtn.append(el("span", "text-sm tracking-widest", { text: "360°" }));
    }
    const hint = el("p", "text-center text-xs tracking-wide text-white/60", { "aria-live": "polite" });
    bottom.append(toolbar, hint);
    dialog.append(top, stage, bottom);

    // Behaviour
    function resetView() { s.zoom = 1; s.rot = 0; s.pan = { x: 0, y: 0 }; }
    function go(delta) { s.index = mod(s.index + delta, images.length); if (!isSpin) resetView(); render(); }
    function zoomBy(delta) {
      s.zoom = clamp(Math.round((s.zoom + delta) * 100) / 100, 1, 5);
      if (s.zoom === 1) s.pan = { x: 0, y: 0 };
      render();
    }
    function rotate(deg) { s.rot += deg; measureFit(); render(); }
    function setAutoSpin(on) {
      s.autoSpin = on && !reduced;
      clearInterval(spinTimer);
      if (s.autoSpin) spinTimer = setInterval(() => { s.index = mod(s.index + 1, images.length); render(); }, 110);
      render();
    }
    // When the photo is turned sideways, shrink it so it still fits on screen.
    function measureFit() {
      if (s.rot % 180 === 0) { s.fit = 1; return; }
      const w = img.offsetWidth, h = img.offsetHeight;
      if (!w || !h) return;
      s.fit = Math.min(1, (stage.clientWidth * 0.95) / h, (stage.clientHeight * 0.95) / w);
    }

    function render() {
      const n = images.length;
      if (img.getAttribute("src") !== images[s.index]) img.src = images[s.index];
      img.alt = title ? `${title}, photo ${s.index + 1} of ${n}` : `Photo ${s.index + 1} of ${n}`;
      const tilting = s.tilt.on && s.zoom === 1 && !s.dragging && !isSpin;
      wrap.style.transform = `translate(${s.pan.x}px, ${s.pan.y}px) rotateX(${tilting ? -s.tilt.y * 7 : 0}deg) rotateY(${tilting ? s.tilt.x * 9 : 0}deg) rotate(${s.rot}deg) scale(${s.zoom * s.fit})`;
      wrap.style.transition = s.dragging || reduced ? "none" : "transform 280ms cubic-bezier(.2,.7,.2,1)";
      shine.style.opacity = tilting ? "1" : "0";
      shine.style.background = `radial-gradient(circle at ${50 + s.tilt.x * 45}% ${50 + s.tilt.y * 45}%, rgba(255,255,255,0.75), rgba(255,255,255,0) 55%)`;
      stage.classList.remove("cursor-ew-resize", "cursor-grab", "cursor-grabbing", "cursor-zoom-in");
      stage.classList.add(isSpin ? "cursor-ew-resize" : s.zoom > 1 ? (s.dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in");
      thumbs.forEach((b, k) => {
        const on = k === s.index;
        b.setAttribute("aria-current", on ? "true" : "false");
        b.classList.toggle("border-gold-400", on);
        b.classList.toggle("border-transparent", !on);
        b.classList.toggle("opacity-60", !on);
      });
      zoomOutBtn.disabled = s.zoom <= 1;
      zoomInBtn.disabled = s.zoom >= 5;
      if (spinBtn) {
        spinBtn.setAttribute("aria-pressed", s.autoSpin ? "true" : "false");
        spinBtn.setAttribute("aria-label", s.autoSpin ? "Stop auto-spin" : "Auto-spin 360°");
        TOOL_ON.split(" ").forEach((c) => spinBtn.classList.toggle(c, s.autoSpin));
      }
      const text = isSpin ? "Drag left or right to rotate 360°" : s.zoom > 1 ? "Drag to move around" : "Move your mouse to tilt · scroll to zoom";
      hint.textContent = text + (n > 1 ? ` · ${s.index + 1} / ${n}` : "");
    }

    stage.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId);
      // Remember whether the press began on the photo (captured events report the stage as target).
      drag = { x: e.clientX, y: e.clientY, pan: { ...s.pan }, index: s.index, moved: false, onImage: wrap.contains(e.target) };
      s.dragging = true;
      if (s.autoSpin) setAutoSpin(false);
      render();
    });
    stage.addEventListener("pointermove", (e) => {
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
        if (isSpin) s.index = mod(drag.index - Math.round(dx / 16), images.length);
        else if (s.zoom > 1) s.pan = { x: drag.pan.x + dx, y: drag.pan.y + dy };
        render();
        return;
      }
      if (s.zoom === 1 && !reduced && !isSpin) {
        const r = stage.getBoundingClientRect();
        s.tilt = {
          x: clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1),
          y: clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1),
          on: true,
        };
        render();
      }
    });
    const endDrag = () => {
      const d = drag;
      drag = null;
      s.dragging = false;
      render();
      // A plain click on the dark area around the photo closes the viewer.
      if (d && !d.moved && !d.onImage) close();
    };
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", () => { drag = null; s.dragging = false; render(); });
    stage.addEventListener("pointerleave", () => { s.tilt.on = false; render(); });
    stage.addEventListener("wheel", (e) => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 0.25 : -0.25); }, { passive: false });
    wrap.addEventListener("dblclick", () => {
      if (s.zoom > 1) { s.zoom = 1; s.pan = { x: 0, y: 0 }; } else s.zoom = 2.5;
      render();
    });
    img.addEventListener("load", () => { measureFit(); render(); });
    closeBtn.addEventListener("click", close);
    if (prevBtn) prevBtn.addEventListener("click", () => go(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => go(1));

    function onKey(e) {
      if (e.key === "Escape") return close();
      if (e.key === "ArrowRight") return go(1);
      if (e.key === "ArrowLeft") return go(-1);
      if (e.key === "+" || e.key === "=") return zoomBy(0.5);
      if (e.key === "-") return zoomBy(-0.5);
      if (e.key.toLowerCase() === "r") return rotate(e.shiftKey ? -90 : 90);
      if (e.key === "0") { resetView(); return render(); }
      if (e.key === "Tab") { // keep keyboard focus inside the viewer
        const f = [...dialog.querySelectorAll("button:not([disabled])")];
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    const onResize = () => { measureFit(); render(); };

    function close() {
      clearInterval(spinTimer);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.body.style.overflow = prevOverflow;
      dialog.remove();
      trigger.focus();
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    document.body.append(dialog);
    render();
    closeBtn.focus();
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-viewer]");
    if (trigger) openViewer(trigger);
  });
})();
