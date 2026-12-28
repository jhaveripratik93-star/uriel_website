/* Uriel Diamonds: interactive parts of the public pages (no libraries).
 *
 * - Photo viewer: any [data-viewer] button opens a full-screen viewer with zoom, pan, tilt,
 *   rotate, keyboard shortcuts and 360° drag-to-spin for turntable photo sets.
 * - [data-switcher]: thumbnails that change the photo above them.
 * - [data-showcase]: the "Newly designed" slideshow on the home page.
 * - [data-carousel]: swipeable sliders with arrows, dots and optional autoplay.
 * - [data-autoscroll]: a box that scrolls slowly by itself.
 * - [data-reveal]: fades sections in as they scroll into view.
 * - [data-request-form]: sends the "Request a design" form.
 */
(function () {
  "use strict";

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mod = (n, m) => ((n % m) + m) % m;
  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pad = (n) => String(n).padStart(2, "0");

  function el(tag, cls, attrs) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v === false || v == null) continue;
      if (k === "text") node.textContent = v;
      else node.setAttribute(k, v === true ? "" : v);
    }
    return node;
  }

  function restartAnimation(node, cls) {
    node.classList.remove(cls);
    void node.offsetWidth; // force a reflow so the animation plays again
    node.classList.add(cls);
  }

  // ── Photo viewer ───────────────────────────────────────────────────────────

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

  // ── Thumbnails under a photo ───────────────────────────────────────────────

  function initSwitcher(box) {
    const viewer = box.querySelector("[data-viewer]");
    const main = viewer && viewer.querySelector("[data-viewer-img]");
    if (!main) return;
    const images = JSON.parse(viewer.dataset.images || "[]");
    const buttons = box.querySelectorAll("[data-switch-to]");
    buttons.forEach((b) => b.addEventListener("click", () => {
      const n = parseInt(b.dataset.switchTo, 10);
      viewer.dataset.index = String(n);
      main.src = images[n];
      restartAnimation(main, "animate-fade-in");
      buttons.forEach((x) => x.setAttribute("aria-current", x === b ? "true" : "false"));
    }));
  }

  // ── "Newly designed" showcase ──────────────────────────────────────────────

  function viewerButton(it, imgClass) {
    const b = el("button", "group/view relative block w-full cursor-zoom-in overflow-hidden", {
      type: "button", "data-viewer": true, "data-images": JSON.stringify(it.images), "data-index": "0",
      "data-title": it.title, "data-caption": it.description, "data-spin": it.spin ? "true" : "false",
      "aria-haspopup": "dialog", "aria-label": `View ${it.title || "photo"} larger`,
    });
    b.append(el("img", imgClass, { src: it.images[0], alt: it.title, "data-viewer-img": true }));
    b.append(el("span", "pointer-events-none absolute bottom-4 right-4 flex h-9 w-9 items-center justify-center bg-ivory-50/90 text-sm text-ink opacity-0 backdrop-blur transition duration-300 group-hover/view:opacity-100 group-focus-visible/view:opacity-100", { "aria-hidden": "true", text: "⤢" }));
    if (it.spin && it.images.length > 2) {
      b.append(el("span", "pointer-events-none absolute bottom-4 left-4 bg-ivory-50/90 px-2.5 py-1 text-[10px] tracking-[0.2em] text-ink backdrop-blur", { "aria-hidden": "true", text: "360°" }));
    }
    return b;
  }

  function initShowcase(root) {
    let items;
    try { items = JSON.parse(root.dataset.items || "[]"); } catch (e) { return; }
    const n = items.length;
    if (n < 1) return;
    const interval = parseInt(root.dataset.interval || "6000", 10);
    const reduced = reducedMotion();
    const q = (sel) => root.querySelector(sel);
    const frame = q("[data-sc-frame]"), photo = q("[data-sc-photo]"), progress = q("[data-sc-progress]");
    const thumbs = q("[data-sc-thumbs]");
    const imgClass = "aspect-[4/3] w-full object-cover transition duration-700 group-hover/view:scale-[1.03]";
    let i = 0, paused = false, timer = null;

    function show(k) {
      i = mod(k, n);
      const it = items[i];
      photo.replaceChildren(viewerButton(it, imgClass));
      restartAnimation(frame, "animate-fade-in");
      q("[data-sc-cat]").textContent = it.categoryName || "New design";
      const count = q("[data-sc-count]");
      if (count) count.textContent = `${pad(i + 1)} / ${pad(n)}`;
      q("[data-sc-title]").textContent = it.title;
      const desc = q("[data-sc-desc]");
      desc.textContent = it.description || "";
      desc.hidden = !it.description;
      q("[data-sc-link]").href = it.enquire;
      if (thumbs) {
        // Highlight the current piece in the strip and keep it in view (without scrolling the page).
        [...thumbs.children].forEach((b, k) => b.setAttribute("aria-current", k === i ? "true" : "false"));
        const cur = thumbs.children[i];
        if (cur) {
          const left = cur.offsetLeft - (thumbs.clientWidth - cur.offsetWidth) / 2;
          thumbs.scrollTo({ left: Math.max(0, left), behavior: reduced ? "auto" : "smooth" });
        }
      }
      schedule();
    }

    function schedule() {
      clearTimeout(timer);
      if (progress) {
        progress.style.animation = "none";
        progress.style.transform = "scaleX(0)";
      }
      if (n < 2 || paused || reduced) return;
      if (progress) {
        void progress.offsetWidth;
        progress.style.transform = "";
        progress.style.animation = `progress ${interval}ms linear both`;
      }
      timer = setTimeout(() => (document.hidden ? schedule() : show(i + 1)), interval);
    }

    const prev = q("[data-sc-prev]"), next = q("[data-sc-next]");
    if (prev) prev.addEventListener("click", () => show(i - 1));
    if (next) next.addEventListener("click", () => show(i + 1));
    if (thumbs) thumbs.addEventListener("click", (e) => {
      const b = e.target.closest("[data-at]");
      if (b) show(parseInt(b.dataset.at, 10));
    });
    const pause = (on) => { paused = on; schedule(); };
    root.addEventListener("mouseenter", () => pause(true));
    root.addEventListener("mouseleave", () => pause(false));
    root.addEventListener("focusin", () => pause(true));
    root.addEventListener("focusout", (e) => { if (!root.contains(e.relatedTarget)) pause(false); });
    root.addEventListener("keydown", (e) => {
      if (e.target.closest("[role=dialog]")) return;
      if (e.key === "ArrowRight") show(i + 1);
      if (e.key === "ArrowLeft") show(i - 1);
    });
    schedule();
  }

  // ── Sliders ────────────────────────────────────────────────────────────────

  function initCarousel(root) {
    const track = root.querySelector("[data-track]");
    const prevBtn = root.querySelector("[data-prev]");
    const nextBtn = root.querySelector("[data-next]");
    const dots = root.querySelector("[data-dots]");
    const autoplay = parseInt(root.dataset.autoplay || "0", 10);
    const label = root.getAttribute("aria-label") || "Slides";
    let pages = 1, page = 0, paused = false, timer = null;

    function step() {
      const [a, b] = track.children;
      return b ? b.offsetLeft - a.offsetLeft : track.clientWidth;
    }
    function measure() {
      // Width can be 0 while the layout is resizing or hidden; never compute pages from that.
      if (!track.clientWidth) return;
      const max = track.scrollWidth - track.clientWidth;
      const raw = max <= 2 ? 1 : Math.ceil(track.scrollWidth / track.clientWidth - 0.01);
      const count = Math.min(Math.max(raw, 1), track.children.length || 1);
      if (count !== pages || !dots.children.length) buildDots(count);
      pages = count;
      page = count <= 1 ? 0 : Math.round((track.scrollLeft / max) * (count - 1));
      [prevBtn, nextBtn].forEach((b) => b.toggleAttribute("data-on", pages > 1));
      dots.toggleAttribute("data-on", pages > 1);
      [...dots.children].forEach((d, k) => {
        const on = k === page;
        d.setAttribute("aria-current", on ? "true" : "false");
        d.className = "h-2 rounded-full transition-all duration-300 " + (on ? "w-8 bg-gold-500" : "w-2 bg-ink/20 hover:bg-ink/40");
      });
      restart();
    }
    function buildDots(count) {
      dots.replaceChildren();
      for (let k = 0; k < count; k++) {
        const d = el("button", "", { type: "button", "aria-label": `Go to page ${k + 1}` });
        d.addEventListener("click", () => goTo(k));
        dots.append(d);
      }
    }
    function next() {
      const atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 4;
      if (atEnd) track.scrollTo({ left: 0, behavior: "smooth" });
      else track.scrollBy({ left: step(), behavior: "smooth" });
    }
    function prev() {
      if (track.scrollLeft <= 4) track.scrollTo({ left: track.scrollWidth, behavior: "smooth" });
      else track.scrollBy({ left: -step(), behavior: "smooth" });
    }
    function goTo(k) {
      const max = track.scrollWidth - track.clientWidth;
      track.scrollTo({ left: pages <= 1 ? 0 : (max / (pages - 1)) * k, behavior: "smooth" });
    }
    // Gentle autoplay: pauses on hover/keyboard focus, when the tab is hidden, and for reduced motion.
    function restart() {
      clearInterval(timer);
      if (!autoplay || pages <= 1 || paused || reducedMotion()) return;
      timer = setInterval(() => { if (!document.hidden) next(); }, autoplay);
    }

    prevBtn.addEventListener("click", prev);
    nextBtn.addEventListener("click", next);
    track.addEventListener("scroll", measure, { passive: true });
    root.addEventListener("mouseenter", () => { paused = true; restart(); });
    root.addEventListener("mouseleave", () => { paused = false; restart(); });
    // Pause for keyboard users only; a mouse click on an arrow shouldn't leave autoplay stuck.
    root.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) { paused = true; restart(); } });
    root.addEventListener("focusout", () => { paused = false; restart(); });
    root.addEventListener("keydown", (e) => {
      if (e.target.closest("[role=dialog]")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    });
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(track);
    else window.addEventListener("resize", measure);
    track.setAttribute("aria-label", `${label} slides`);
    measure();
  }

  // ── Slowly scrolling box ───────────────────────────────────────────────────

  function initAutoScroll(box) {
    if (reducedMotion()) return;
    let paused = false, pos = box.scrollTop, last = performance.now(), waited = 0;
    const pause = () => (paused = true), resume = () => (paused = false);
    ["mouseenter", "focus", "touchstart"].forEach((ev) => box.addEventListener(ev, pause, { passive: true }));
    ["mouseleave", "blur", "touchend"].forEach((ev) => box.addEventListener(ev, resume, { passive: true }));
    function tick(now) {
      const dt = now - last;
      last = now;
      const max = box.scrollHeight - box.clientHeight;
      if (paused || max <= 2) { pos = box.scrollTop; waited = 0; }
      else if (pos >= max - 1) {
        waited += dt; // rest at the bottom, then start over
        if (waited > 1800) { pos = 0; waited = 0; box.scrollTop = 0; }
      } else {
        pos = Math.min(max, pos + dt * 0.022);
        box.scrollTop = pos;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ── Fade sections in as they scroll into view ──────────────────────────────

  function initReveal(nodes) {
    if (!("IntersectionObserver" in window)) { nodes.forEach((n) => n.classList.add("is-shown")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("is-shown"); io.unobserve(en.target); }
      });
    }, { threshold: 0.1 });
    nodes.forEach((n) => io.observe(n));
  }

  // ── "Request a design" form ────────────────────────────────────────────────

  function initRequestForm(form) {
    const error = form.querySelector("[data-error]");
    const button = form.querySelector("[type=submit]");
    const label = button.textContent;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      error.hidden = true;
      button.disabled = true;
      button.textContent = button.dataset.busyText || "Sending…";
      try {
        const res = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not send your request.");
        document.querySelector("[data-request-body]").hidden = true;
        const done = document.querySelector("[data-request-done]");
        done.hidden = false;
        done.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" });
      } catch (err) {
        error.textContent = err.message || "Could not send your request.";
        error.hidden = false;
      } finally {
        button.disabled = false;
        button.textContent = label;
      }
    });
  }

  // ── "Get updates" card ─────────────────────────────────────────────────────
  // Appears after 8 seconds, or once the visitor scrolls a third of the page, whichever is first.
  // Closing it hides it for 14 days; signing up hides it for good. Saved in this browser only.
  // "Get updates" in the menu ([data-open-updates]) opens it at any time, even after that.

  const UPDATES_KEY = "uriel-updates";
  function initUpdates(card) {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(UPDATES_KEY) || "{}"); } catch (e) { saved = {}; }
    const remember = (v) => { try { localStorage.setItem(UPDATES_KEY, JSON.stringify(v)); } catch (e) { /* private mode */ } };
    const formBox = card.querySelector("[data-updates-form-box]");
    const thanks = card.querySelector("[data-updates-thanks]");

    let shown = false, timer = null;
    const open = (fromMenu) => {
      if (!fromMenu && (shown || document.querySelector("[role=dialog]"))) return; // never on top of the photo viewer
      shown = true;
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      formBox.hidden = false;
      thanks.hidden = true;
      card.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        card.setAttribute("data-open", "");
        if (fromMenu) card.querySelector("#upd-name").focus({ preventScroll: true });
      }));
    };
    document.querySelectorAll("[data-open-updates]").forEach((b) => b.addEventListener("click", () => {
      const menu = b.closest("details");
      if (menu) menu.open = false;
      open(true);
    }));
    const close = (days) => {
      card.removeAttribute("data-open");
      setTimeout(() => (card.hidden = true), 400);
      if (days) remember({ closedUntil: Date.now() + days * 86400000 });
    };
    const onScroll = () => { if (scrollY > (document.documentElement.scrollHeight - innerHeight) / 3) open(); };
    // Pop up by itself only once: not after closing (for 14 days) or signing up, and not on the request form.
    const auto = card.dataset.auto !== "false" && !saved.joined && !(saved.closedUntil && Date.now() < saved.closedUntil);
    if (auto) {
      timer = setTimeout(() => open(), 8000);
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    card.querySelector("[data-updates-close]").addEventListener("click", () => close(14));
    card.addEventListener("keydown", (e) => { if (e.key === "Escape") close(14); });

    const form = card.querySelector("[data-updates-form]");
    const error = card.querySelector("[data-updates-error]");
    const button = form.querySelector("[type=submit]");
    const label = button.textContent;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      error.hidden = true;
      const name = form.name.value.trim(), digits = form.phone.value.replace(/\D/g, "");
      if (!name) { error.textContent = "Please enter your name."; error.hidden = false; return form.name.focus(); }
      if (digits.length < 10) { error.textContent = "Please enter a valid mobile number."; error.hidden = false; return form.phone.focus(); }
      button.disabled = true;
      button.textContent = button.dataset.busyText || "Saving…";
      try {
        const body = new FormData(form);
        body.set("page", location.pathname);
        const res = await fetch(form.action, { method: "POST", body, headers: { Accept: "application/json" } });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not save. Please try again.");
        remember({ joined: true });
        formBox.hidden = true;
        thanks.hidden = false;
        setTimeout(() => close(0), 4000);
      } catch (err) {
        error.textContent = err.message;
        error.hidden = false;
      } finally {
        button.disabled = false;
        button.textContent = label;
      }
    });
  }

  function init() {
    document.querySelectorAll("[data-switcher]").forEach(initSwitcher);
    document.querySelectorAll("[data-showcase]").forEach(initShowcase);
    document.querySelectorAll("[data-carousel]").forEach(initCarousel);
    document.querySelectorAll("[data-autoscroll]").forEach(initAutoScroll);
    initReveal(document.querySelectorAll("[data-reveal]"));
    document.querySelectorAll("[data-request-form]").forEach(initRequestForm);
    document.querySelectorAll("[data-updates]").forEach(initUpdates);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
