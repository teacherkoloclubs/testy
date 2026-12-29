/* =====================================================================
   Інтерактивні симуляції (власні, у стилі порталу)
   Сторінка симуляції: сцена (canvas/SVG) + панель керування + завдання.
   Типи симуляцій реєструються у бібліотеках js/sims/<lib>.js:
     Sims.reg('density', (stage, panel, cfg, api) => ({ destroy() {} }))
   Дані для курсів: data/sims/<course>.js
     window.SIMS_DATA['physics7'] = { 1: [{ type, title, intro, cfg, tasks }], … }
   ===================================================================== */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\^\{(.+?)\}/g, '<sup>$1</sup>').replace(/_\{(.+?)\}/g, '<sub>$1</sub>');
  const TYPES = {};
  const LIB_OF = { physics: 'phys', math: 'math', informatics: 'info', business: 'biz', histua: 'gen', histw: 'gen', histint: 'gen', geo: 'gen', civic: 'gen', law: 'gen', art: 'gen', ukr: 'gen', yds: 'gen', nature: 'nat', chem: 'chem', bio: 'bio', eng: 'lang' };

  /* ---------- допоміжні елементи керування ---------- */
  const fmt = (v, d = 2) => { if (v == null || isNaN(v)) return '—'; const r = Math.round(v * Math.pow(10, d)) / Math.pow(10, d); return String(r).replace('.', ','); };
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  const H = {
    esc, rt, fmt, el,
    /* повзунок */
    slider(parent, o, on) {
      const w = el('label', 'sim-ctl');
      const dec = o.dec != null ? o.dec : (String(o.step || 1).split('.')[1] || '').length;
      w.innerHTML = `<span class="sim-ctl-l">${rt(o.label)}</span><span class="sim-ctl-v"></span><input type="range" min="${o.min}" max="${o.max}" step="${o.step || 1}" value="${o.value}">`;
      const inp = w.querySelector('input'), v = w.querySelector('.sim-ctl-v');
      const show = () => { v.innerHTML = (o.fmt ? o.fmt(+inp.value) : fmt(+inp.value, dec)) + (o.unit ? ' ' + rt(o.unit) : ''); };
      inp.oninput = () => { show(); on && on(+inp.value); };
      show(); parent.appendChild(w);
      return { get: () => +inp.value, set: x => { inp.value = x; show(); }, el: w, input: inp };
    },
    /* випадний список */
    select(parent, o, on) {
      const w = el('label', 'sim-ctl');
      w.innerHTML = `<span class="sim-ctl-l">${rt(o.label)}</span><select>${o.options.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select>`;
      const s = w.querySelector('select'); if (o.value != null) s.value = o.value;
      s.onchange = () => on && on(s.value); parent.appendChild(w);
      return { get: () => s.value, set: x => { s.value = x; }, el: w };
    },
    /* група кнопок-перемикачів */
    seg(parent, o, on) {
      const w = el('div', 'sim-ctl');
      w.innerHTML = (o.label ? `<span class="sim-ctl-l">${rt(o.label)}</span>` : '') + `<div class="sim-seg">${o.options.map(([v, t]) => `<button type="button" data-v="${esc(v)}">${t}</button>`).join('')}</div>`;
      let cur = o.value;
      const paint = () => w.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === String(cur)));
      w.onclick = e => { const b = e.target.closest('button'); if (!b) return; cur = b.dataset.v; paint(); on && on(cur); };
      paint(); parent.appendChild(w);
      return { get: () => cur, set: x => { cur = x; paint(); }, el: w };
    },
    /* перемикач так/ні */
    check(parent, o, on) {
      const w = el('label', 'sim-ctl sim-chk'); w.innerHTML = `<input type="checkbox" ${o.value ? 'checked' : ''}> <span>${rt(o.label)}</span>`;
      const c = w.querySelector('input'); c.onchange = () => on && on(c.checked); parent.appendChild(w);
      return { get: () => c.checked, set: x => { c.checked = !!x; }, el: w };
    },
    /* кнопки дій */
    buttons(parent, list) {
      const w = el('div', 'sim-btns');
      list.forEach(([t, f, cls]) => { const b = el('button', 'btn sm ' + (cls || 'light'), t); b.type = 'button'; b.onclick = f; w.appendChild(b); });
      parent.appendChild(w); return w;
    },
    /* таблиця показів */
    readout(parent, title) {
      const w = el('div', 'sim-read'); if (title) w.appendChild(el('div', 'sim-read-t', rt(title)));
      const box = el('div', 'sim-read-g'); w.appendChild(box); parent.appendChild(w);
      return { set(rows) { box.innerHTML = rows.map(([k, v, cls]) => `<span class="k">${rt(k)}</span><b class="${cls || ''}">${v}</b>`).join(''); }, el: w };
    },
    note(parent, html, cls) { const n = el('div', 'sim-note ' + (cls || ''), html); parent.appendChild(n); return n; },
    /* полотно з урахуванням щільності пікселів; ширина підлаштовується під контейнер */
    canvas(parent, w, h) {
      const wrap = el('div', 'sim-cv'); const cv = el('canvas'); wrap.appendChild(cv); parent.appendChild(wrap);
      const ctx = cv.getContext('2d'); const st = { cv, ctx, W: w, H: h, k: 1 };
      const fit = () => { const cw = Math.min(wrap.clientWidth || w, w * 1.6); st.k = cw / w; const dpr = window.devicePixelRatio || 1;
        cv.width = Math.round(cw * dpr); cv.height = Math.round(h * st.k * dpr); cv.style.width = cw + 'px'; cv.style.height = (h * st.k) + 'px';
        ctx.setTransform(dpr * st.k, 0, 0, dpr * st.k, 0, 0); st.onfit && st.onfit(); };
      st.fit = fit; st.ro = new ResizeObserver(() => fit()); st.ro.observe(wrap); fit();
      /* координати миші в системі сцени */
      st.pos = e => { const r = cv.getBoundingClientRect(); const t = e.touches ? e.touches[0] : e; return { x: (t.clientX - r.left) / st.k, y: (t.clientY - r.top) / st.k }; };
      st.clear = (bg) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore(); if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); } };
      st.destroy = () => st.ro.disconnect();
      return st;
    },
    /* перетягування на полотні */
    drag(st, hit, move, end) {
      let on = false;
      const down = e => { const p = st.pos(e); if (hit(p)) { on = true; e.preventDefault(); } };
      const mv = e => { if (!on) return; e.preventDefault(); move(st.pos(e)); };
      const up = () => { if (on) { on = false; end && end(); } };
      st.cv.addEventListener('mousedown', down); st.cv.addEventListener('touchstart', down, { passive: false });
      window.addEventListener('mousemove', mv); window.addEventListener('touchmove', mv, { passive: false });
      window.addEventListener('mouseup', up); window.addEventListener('touchend', up);
      st.cv.style.cursor = 'grab';
      return () => { window.removeEventListener('mousemove', mv); window.removeEventListener('touchmove', mv); window.removeEventListener('mouseup', up); window.removeEventListener('touchend', up); };
    },
    /* цикл анімації з кроком у секундах */
    loop(fn) { let id = 0, last = performance.now(), on = true; const f = t => { if (!on) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; fn(dt); id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => { on = false; cancelAnimationFrame(id); }; },
    /* малювання */
    arrow(ctx, x1, y1, x2, y2, color, w = 3, label) {
      const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1); if (L < 2) return;
      ctx.save(); ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * 8, y2 - Math.sin(a) * 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - Math.cos(a - 0.45) * 12, y2 - Math.sin(a - 0.45) * 12); ctx.lineTo(x2 - Math.cos(a + 0.45) * 12, y2 - Math.sin(a + 0.45) * 12); ctx.closePath(); ctx.fill();
      if (label) { ctx.font = 'bold 13px Inter, sans-serif'; ctx.fillText(label, x2 + 6, y2 + (y2 > y1 ? 14 : -4)); }
      ctx.restore();
    },
    rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); },
    text(ctx, s, x, y, o = {}) { ctx.save(); ctx.font = `${o.bold ? '700 ' : ''}${o.size || 13}px Inter, system-ui, sans-serif`; ctx.fillStyle = o.color || '#1F2340'; ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'alphabetic'; ctx.fillText(s, x, y); ctx.restore(); },
    /* простий графік: осі + точки/лінії */
    plot(ctx, box, o) {
      const { x, y, w, h } = box; const xm = o.xmax, ym = o.ymax, x0 = o.xmin || 0, y0 = o.ymin || 0;
      const X = v => x + (v - x0) / (xm - x0) * w, Y = v => y + h - (v - y0) / (ym - y0) * h;
      ctx.save(); ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#E3E1F7'; ctx.lineWidth = 1;
      const gx = o.gx || (xm - x0) / 5, gy = o.gy || (ym - y0) / 5;
      for (let v = x0; v <= xm + 1e-9; v += gx) { ctx.beginPath(); ctx.moveTo(X(v), y); ctx.lineTo(X(v), y + h); ctx.stroke(); H.text(ctx, fmt(v, 1), X(v), y + h + 14, { size: 10, align: 'center', color: '#6B6F8E' }); }
      for (let v = y0; v <= ym + 1e-9; v += gy) { ctx.beginPath(); ctx.moveTo(x, Y(v)); ctx.lineTo(x + w, Y(v)); ctx.stroke(); H.text(ctx, fmt(v, 1), x - 4, Y(v) + 3, { size: 10, align: 'right', color: '#6B6F8E' }); }
      ctx.strokeStyle = '#1F2340'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.stroke();
      if (o.xl) H.text(ctx, o.xl, x + w, y + h + 28, { size: 11, align: 'right', bold: true });
      if (o.yl) H.text(ctx, o.yl, x + 2, y - 6, { size: 11, bold: true });
      (o.series || []).forEach(s => {
        ctx.strokeStyle = ctx.fillStyle = s.color || '#4F46E5'; ctx.lineWidth = s.w || 2.5;
        if (s.dots) s.pts.forEach(([a, b]) => { ctx.beginPath(); ctx.arc(X(a), Y(b), 4, 0, 7); ctx.fill(); });
        else { ctx.beginPath(); s.pts.forEach(([a, b], i) => i ? ctx.lineTo(X(a), Y(b)) : ctx.moveTo(X(a), Y(b))); ctx.stroke(); }
      });
      ctx.restore(); return { X, Y };
    },
    rnd: (a, b, step = 1) => a + Math.floor(Math.random() * ((b - a) / step + 1)) * step,
    pick: a => a[Math.floor(Math.random() * a.length)],
    shuffle: a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  };

  /* =====================================================================
     Жива дошка (з версії 20261229a): точки, які можна тягнути мишкою,
     пальцем або стрілками клавіатури, координатні осі й живі формули.
       const B = H.board(stage);
       const A = B.view(420, 340);                 // сцена, що масштабується
       const G = B.view(300, 260, { fluid: true }); // ширина в пікселях екрана
       A.point({ at: () => [x, y], move: p => {…} });
       B.draw(() => {…}); B.paint();  return B.end(st => …);
     ===================================================================== */
  const C = H.C = { ink: '#1B1640', mute: '#66628C', brand: '#5B4BF5', blue: '#2563EB', red: '#E5484D', green: '#12965A', orange: '#EF8A17', pink: '#DB2777', sky: '#0EA5E9', violet: '#7C3AED', grid: '#E8E5FA', soft: '#F4F2FF', steel: '#8A90A6', wood: '#C99A5B' };
  const FONT = 'Manrope, Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const calm = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const clamp = H.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  H.snap = (v, s) => Math.round(Math.round(v / s) * s * 1e6) / 1e6;
  H.neg = (v, d = 2) => fmt(v, d).replace('-', '−');
  H.shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(x => Math.round(f > 0 ? x + (255 - x) * f : x * (1 + f))); return `rgb(${c})`; };
  /* текст; o.max — найбільша ширина (шрифт зменшиться), o.box — підкладка, щоб напис читався на будь-якому тлі */
  H.tx = (ctx, s, x, y, o = {}) => {
    s = String(s); if (!s) return 0; let z = (o.size || 14) * (ctx._z || 1); ctx.save(); const f = () => { ctx.font = `${o.bold === false ? 500 : 700} ${z}px ${FONT}`; }; f();
    let w = ctx.measureText(s).width; if (o.max && w > o.max) { z = Math.max(9, z * o.max / w); f(); w = ctx.measureText(s).width; }
    const al = o.align || 'left'; let x0 = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x;
    if (o.in) x0 = clamp(x0, 6, Math.max(6, o.in - w - 6));
    if (o.box) { ctx.fillStyle = o.box === true ? 'rgba(255,255,255,.88)' : o.box; H.rrect(ctx, x0 - 5, y - z * 0.95, w + 10, z * 1.35, 6); ctx.fill(); }
    ctx.fillStyle = o.color || C.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x0, y); ctx.restore(); return w;
  };
  H.line = (ctx, pts, col, w = 2, dash) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = ctx.lineCap = 'round'; if (dash) ctx.setLineDash(dash); ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.restore(); };
  H.poly = (ctx, pts, fill, stroke, w = 2) => { ctx.save(); ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.stroke(); } ctx.restore(); };
  H.disc = (ctx, x, y, r, fill, stroke, w = 2) => { ctx.save(); ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); } ctx.restore(); };
  /* стрілка-вектор */
  H.vec = (ctx, x1, y1, x2, y2, col, w = 4) => { const L = Math.hypot(x2 - x1, y2 - y1); if (L < 3) return; const a = Math.atan2(y2 - y1, x2 - x1), h = Math.min(6 + w * 2.2, L * 0.7), c = Math.cos(a), s = Math.sin(a);
    H.line(ctx, [[x1, y1], [x2 - c * h * 0.7, y2 - s * h * 0.7]], col, w); H.poly(ctx, [[x2, y2], [x2 - c * h - s * h * 0.5, y2 - s * h + c * h * 0.5], [x2 - c * h + s * h * 0.5, y2 - s * h - c * h * 0.5]], col); };
  /* об’ємні предмети */
  H.ball = (ctx, x, y, r, col) => { const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, H.shade(col, 0.75)); g.addColorStop(0.55, col); g.addColorStop(1, H.shade(col, -0.35)); H.disc(ctx, x, y, r, g); };
  H.block = (ctx, x, y, w, h, col, r = 5) => { const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h); g.addColorStop(0, H.shade(col, 0.4)); g.addColorStop(0.5, col); g.addColorStop(1, H.shade(col, -0.25)); ctx.save(); H.rrect(ctx, x, y, w, h, Math.min(r, w / 2, h / 2)); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(27,22,64,.35)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); };
  H.liquid = (ctx, x, y, w, h, rgb, t = 0, amp = 1.5) => { if (h <= 0) return; ctx.save(); const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(${rgb},.42)`); g.addColorStop(1, `rgba(${rgb},.78)`); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y);
    for (let i = 0; i <= 24; i++) ctx.lineTo(x + w * i / 24, y + Math.sin(i * 0.9 + t * 3) * amp); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i <= 24; i++) { const yy = y + Math.sin(i * 0.9 + t * 3) * amp; i ? ctx.lineTo(x + w * i / 24, yy) : ctx.moveTo(x, yy); } ctx.stroke(); ctx.restore(); };
  H.glass = (ctx, x, y, w, h) => { ctx.save(); ctx.strokeStyle = 'rgba(70,80,130,.65)'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x, y + 4); ctx.lineTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + 4); ctx.lineTo(x + w + 4, y); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x + 5, y + 10, 4, h - 20); ctx.restore(); };
  H.coil = (ctx, x, y, len, n, r, col, w = 3) => { const p = [[x, y], [x, y + 8]]; for (let i = 0; i <= n * 8; i++) p.push([x + Math.sin(i / 8 * Math.PI * 2) * r, y + 8 + (len - 16) * i / (n * 8)]); p.push([x, y + len - 8], [x, y + len]); H.line(ctx, p, H.shade(col, -0.35), w + 1.5); H.line(ctx, p, H.shade(col, 0.35), w - 1); };
  H.car = (ctx, x, y, s, col, dir = 1) => { ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); ctx.fillStyle = 'rgba(27,22,64,.18)'; ctx.beginPath(); ctx.ellipse(0, 1, 27, 3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-26, -5); ctx.lineTo(-26, -13); ctx.quadraticCurveTo(-25, -16, -18, -16); ctx.quadraticCurveTo(-12, -26, -4, -26); ctx.lineTo(5, -26); ctx.quadraticCurveTo(12, -25, 16, -16); ctx.quadraticCurveTo(26, -15, 26, -9); ctx.lineTo(26, -5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#DDF1FF'; ctx.beginPath(); ctx.moveTo(-14, -16); ctx.quadraticCurveTo(-9, -23, -4, -23); ctx.lineTo(-2, -23); ctx.lineTo(-2, -16); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(1, -23); ctx.lineTo(5, -23); ctx.quadraticCurveTo(10, -22, 13, -16); ctx.lineTo(1, -16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FFE58A'; ctx.fillRect(23, -12, 3, 3); [-15, 15].forEach(q => { H.disc(ctx, q, -4, 5.5, '#25223F'); H.disc(ctx, q, -4, 2.3, '#C9CCDA'); }); ctx.restore(); };
  /* гарний крок шкали */
  H.nice = (span, n = 5) => { const p = Math.pow(10, Math.floor(Math.log10(span / n))), m = span / n / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
  /* координатні осі: o = {x,y,w,h, xmin,xmax,ymin,ymax, gx,gy, xl,yl} */
  H.axes = (ctx, o) => {
    const x0 = o.xmin || 0, y0 = o.ymin || 0, x1 = o.xmax, y1 = o.ymax, { x, y, w, h } = o;
    const X = v => x + (v - x0) / (x1 - x0) * w, Y = v => y + h - (v - y0) / (y1 - y0) * h;
    const gx = o.gx || H.nice(x1 - x0, Math.max(2, Math.round(w / 60))), gy = o.gy || H.nice(y1 - y0, Math.max(2, Math.round(h / 44)));
    const ax = clamp(Y(0), y, y + h), ay = clamp(X(0), x, x + w);
    ctx.save(); ctx.fillStyle = '#fff'; H.rrect(ctx, x - 1, y - 1, w + 2, h + 2, 6); ctx.fill();
    const dg = [gx, gy].map(g => Math.max(0, Math.min(3, Math.ceil(-Math.log10(g) - 1e-9))));
    if (dg[0] < 3 && /[1-9]$/.test(gx.toFixed(dg[0] + 1)) && gx % Math.pow(10, -dg[0]) > 1e-9) dg[0]++; if (dg[1] < 3 && gy % Math.pow(10, -dg[1]) > 1e-9 && /[1-9]$/.test(gy.toFixed(dg[1] + 1))) dg[1]++;
    ctx.lineWidth = 1; for (let k = 0; k < 2; k++) { const st = k ? 1 : 0.5; ctx.strokeStyle = k ? '#DAD5F4' : '#F2F0FC';
      for (let v = Math.ceil(x0 / gx / st - 1e-9) * gx * st; v <= x1 + 1e-9; v += gx * st) { ctx.beginPath(); ctx.moveTo(X(v), y); ctx.lineTo(X(v), y + h); ctx.stroke(); }
      for (let v = Math.ceil(y0 / gy / st - 1e-9) * gy * st; v <= y1 + 1e-9; v += gy * st) { ctx.beginPath(); ctx.moveTo(x, Y(v)); ctx.lineTo(x + w, Y(v)); ctx.stroke(); } }
    for (let v = Math.ceil(x0 / gx - 1e-9) * gx; v <= x1 + 1e-9; v += gx) if (Math.abs(v) > 1e-9 || y0 >= 0) H.tx(ctx, H.neg(v, dg[0]), X(v), (o.cross ? ax : y + h) + 15, { size: 11, align: 'center', color: C.mute, bold: false });
    for (let v = Math.ceil(y0 / gy - 1e-9) * gy; v <= y1 + 1e-9; v += gy) if (Math.abs(v) > 1e-9 || !o.cross) H.tx(ctx, H.neg(v, dg[1]), (o.cross ? ay : x) - 5, Y(v) + 4, { size: 11, align: 'right', color: C.mute, bold: false });
    ctx.restore(); H.vec(ctx, x, ax, x + w + 8, ax, C.ink, 1.6); H.vec(ctx, ay, y + h, ay, y - 10, C.ink, 1.6);
    if (o.xl) H.tx(ctx, o.xl, x + w + 6, y + h + 30, { size: 12, align: 'right' }); if (o.yl) H.tx(ctx, o.yl, ay + 10, y - 4, { size: 12 });
    const cut = f => { ctx.save(); ctx.beginPath(); ctx.rect(x - 1, y - 1, w + 2, h + 2); ctx.clip(); f(); ctx.restore(); };
    return { X, Y, iX: q => x0 + (q - x) / w * (x1 - x0), iY: q => y0 + (y + h - q) / h * (y1 - y0), box: { x, y, w, h },
      path: (pts, col, lw = 3, dash) => cut(() => pts.length > 1 && H.line(ctx, pts.map(p => [X(p[0]), Y(p[1])]), col, lw, dash)),
      fn: (f, col, lw = 3, a = x0, b = x1, dash) => { const p = []; for (let i = 0; i <= 120; i++) { const v = a + (b - a) * i / 120, r = f(v); if (isFinite(r)) p.push([X(v), clamp(Y(r), y - 2000, y + 4000)]); } cut(() => H.line(ctx, p, col, lw, dash)); },
      fill: (pts, col) => cut(() => H.poly(ctx, pts.map(p => [X(p[0]), Y(p[1])]), col)), dot: (a, b, col, r = 5) => H.disc(ctx, X(a), Y(b), r, col, '#fff', 1.5),
      drop: (a, b, col) => { H.line(ctx, [[X(a), ax], [X(a), Y(b)], [ay, Y(b)]], col, 1.5, [4, 4]); } };
  };
  /* жива формула над показами */
  H.live = parent => { const w = el('div', 'sim-live'); parent.appendChild(w); return { set: h => { if (w._h !== h) { w._h = h; w.innerHTML = h; } }, el: w }; };
  H.fr = (a, b) => `<span class="sim-fr"><span>${a}</span><span>${b}</span></span>`;
  H.cv = (s, c) => `<b style="color:${c}">${s}</b>`;

  H.board = stage => {
    const root = el('div', 'sim-views'), hintEl = el('div', 'sim-hint'); hintEl.hidden = true; stage.appendChild(root); stage.appendChild(hintEl);
    const views = [], stops = []; let drawFn = null, dead = false, touched = false, req = 0, ready = false, pulse = 0;
    const paint = () => { if (dead || !drawFn) return; views.forEach(v => v.clear(v.bg)); drawFn(); views.forEach(v => v.marks()); };
    const B = {
      views, paint, later: () => { if (!req && !dead) req = requestAnimationFrame(() => { req = 0; paint(); }); },
      hint: h => { hintEl.hidden = !h; hintEl.innerHTML = h ? '👆 ' + h : ''; },
      draw: f => { drawFn = f; ready = true; },
      loop: fn => { stops.push(H.loop(dt => { if (ready && !dead) fn(dt); })); },
      end: more => { if (!calm()) stops.push(H.loop(dt => { if (touched || pulse > 9) return; pulse += dt; paint(); })); paint(); return { destroy() { dead = true; cancelAnimationFrame(req); stops.forEach(s => s()); views.forEach(v => v.destroy()); more && more(); } }; },
      view(w, h, o = {}) {
        const wrap = el('div', 'sim-view'); wrap.style.setProperty('--b', (o.basis || w) + 'px'); wrap.style.setProperty('--g', o.grow || w);
        const cv = el('canvas'); wrap.appendChild(cv); root.appendChild(wrap); const ctx = cv.getContext('2d'); cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', o.label || 'Інтерактивна модель'); cv.style.touchAction = 'pan-y pinch-zoom';
        const pts = []; let cur = null, act = null, hov = null, pid = null, off = [0, 0], tap = null, pick = null;
        const v = { cv, ctx, W: w, H: typeof h === 'function' ? h(w) : h, k: 1, bg: o.bg };
        const fit = () => { const cw = Math.max(120, Math.floor(wrap.clientWidth || w)), dpr = Math.min(3, window.devicePixelRatio || 1); let ww = cw;
          if (o.fluid) { v.W = cw; v.H = typeof h === 'function' ? h(cw) : h; v.k = 1; } else { ww = Math.min(cw, w * (o.zoom || 1.6)); v.k = ww / w; }
          cv.width = Math.round(ww * dpr); cv.height = Math.round(v.H * v.k * dpr); cv.style.width = ww + 'px'; cv.style.height = v.H * v.k + 'px'; v.d = dpr * v.k; ctx._z = clamp(0.92 / v.k, 1, 1.18); ctx.setTransform(v.d, 0, 0, v.d, 0, 0); if (ready) paint(); };
        v.fit = fit; const ro = new ResizeObserver(() => { if (Math.abs((wrap.clientWidth || w) - (v._cw || 0)) > 0.5) { v._cw = wrap.clientWidth || w; fit(); } }); ro.observe(wrap); v._cw = wrap.clientWidth || w; fit();
        v.clear = bg => { ctx.setTransform(v.d, 0, 0, v.d, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, v.W, v.H); ctx.fillStyle = bg || '#fff'; ctx.fillRect(0, 0, v.W, v.H); };
        const pos = e => { const r = cv.getBoundingClientRect(), t = e.touches ? e.touches[0] || e.changedTouches[0] : e; return { x: (t.clientX - r.left) / v.k, y: (t.clientY - r.top) / v.k }; }; v.pos = pos;
        /* точка: {at, move, end, color, r, on, step, shape:'h'|'v'|'ring'|'ghost'|'none', hit} */
        v.point = p => { pts.push(p); if (!act) act = p; return p; };
        v.tap = f => { tap = f; }; v.pick = f => { pick = f; };
        const find = (p, coarse) => { let b = null, bd = 1e9; pts.forEach(q => { if (q.on && !q.on()) return; const [x, y] = q.at(), d = Math.hypot(p.x - x, p.y - y), R = Math.max(q.hit || 0, (q.r || 9) + 7, (coarse ? 26 : 16) / v.k); if (d < R && d < bd) { b = q; bd = d; } }); return b || (pick && pick(p)) || null; };
        const drag = p => { cur.move({ x: p.x + off[0], y: p.y + off[1] }); paint(); };
        const down = e => { if (pid != null || (e.button != null && e.button > 0)) return; const p = pos(e), q = find(p, e.pointerType === 'touch');
          if (q) { cur = q; if (pts.includes(q)) act = q; pid = e.pointerId; touched = true; const a = q.at ? q.at() : [p.x, p.y]; off = [a[0] - p.x, a[1] - p.y]; try { cv.setPointerCapture(pid); } catch (_) { } cv.style.cursor = 'grabbing'; q.start && q.start(p); drag(p); e.preventDefault && e.preventDefault(); try { cv.focus({ preventScroll: true }); } catch (_) { } }
          else if (tap) { touched = true; tap(p); paint(); } };
        const mv = e => { if (cur && e.pointerId === pid) { drag(pos(e)); return; } if (!cur) { const h2 = find(pos(e), false); if (h2 !== hov) { hov = h2; cv.style.cursor = h2 ? 'grab' : tap ? 'pointer' : 'default'; B.later(); } } };
        const up = e => { if (!cur || (e.pointerId != null && e.pointerId !== pid)) return; const c = cur; cur = null; pid = null; cv.style.cursor = 'grab'; c.end && c.end(); paint(); };
        cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', mv); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { if (hov && !cur) { hov = null; B.later(); } });
        /* палець на точці тягне її, а палець повз точку гортає сторінку */
        cv.addEventListener('touchstart', e => { if (cur || find(pos(e), true)) e.preventDefault(); }, { passive: false }); cv.addEventListener('touchmove', e => { if (cur) e.preventDefault(); }, { passive: false });
        cv.addEventListener('keydown', e => { const list = pts.filter(q => !q.on || q.on()); if (!list.length) return; if (!list.includes(act)) act = list[0]; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (e.key === ' ' || e.key === 'Enter') { act = list[(list.indexOf(act) + 1) % list.length]; e.preventDefault(); paint(); return; } if (!d) return; e.preventDefault(); touched = true; const [x, y] = act.at(), s = typeof act.step === 'function' ? act.step() : act.step || 6; act.start && act.start({ x, y }); act.move({ x: x + d[0] * s, y: y + d[1] * s }); act.end && act.end(); paint(); });
        cv.addEventListener('focus', () => B.later()); cv.addEventListener('blur', () => B.later());
        v.marks = () => { const f = document.activeElement === cv; pts.forEach(q => { if (q.on && !q.on() || q.shape === 'none') return; const [x, y] = q.at(), gh = q.shape === 'ghost', r = q.r || 9, c = q.color || C.brand, big = q === cur || q === hov;
          if (!touched) { const a = calm() ? 0.5 : (pulse * 1.1) % 1; H.disc(ctx, x, y, r + 3 + a * 11, null, c, 2.5 * (1 - a) + 0.3); } if (big && !gh) H.disc(ctx, x, y, r + 7, H.shade(c, 0.6)); if (f && q === act) H.disc(ctx, x, y, r + 5, null, C.ink, 2);
          if (gh) { if (big) H.disc(ctx, x, y, r + 5, null, c, 3); return; }
          if (q.shape === 'ring') { H.disc(ctx, x, y, r, 'rgba(255,255,255,.35)', c, 3); return; }
          H.disc(ctx, x, y, r, c, '#fff', 2.5); if (q.shape === 'h' || q.shape === 'v') { ctx.save(); ctx.translate(x, y); if (q.shape === 'v') ctx.rotate(Math.PI / 2); H.poly(ctx, [[-r * .62, 0], [-r * .15, -r * .42], [-r * .15, r * .42]], '#fff'); H.poly(ctx, [[r * .62, 0], [r * .15, -r * .42], [r * .15, r * .42]], '#fff'); ctx.restore(); } }); };
        v.dragging = () => cur; v.destroy = () => { ro.disconnect(); }; views.push(v); return v;
      }
    };
    return B;
  };

  /* ---------- розбір числа у відповіді ---------- */
  function num(s) {
    s = String(s == null ? '' : s).replace(/[−–—]/g, '-').trim().replace(/\s*[a-zа-яіїєґ°%²³/·]+\.?\s*$/i, '').trim(); if (!s) return null;
    let m = s.match(/^(-?)(\d+)\s+(\d+)\/(\d+)$/); if (m) { const v = +m[2] + m[3] / m[4]; return m[1] ? -v : v; }
    m = s.match(/^(-?\d+(?:[.,]\d+)?)\/(\d+(?:[.,]\d+)?)$/); if (m) return parseFloat(m[1].replace(',', '.')) / parseFloat(m[2].replace(',', '.'));
    s = s.replace(/\s+/g, '').replace(',', '.'); return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN;
  }

  /* ---------- завдання до симуляції ---------- */
  function tasks(box, list, api) {
    if (!list || !list.length) return;
    box.innerHTML = `<h2 class="sim-h2">🎯 Завдання</h2><p class="muted sim-tip">Скористайся симуляцією, щоб знайти відповіді. Десяткові дроби пиши через кому.</p>` +
      list.map((t, i) => `<div class="card sim-task" data-i="${i}"><div class="sim-task-q"><span class="sim-task-n">${i + 1}</span><div>${rt(t.q)}</div></div>
        <div class="sim-task-a">${t.opts ? `<span class="sim-opts">${t.opts.map(o => `<label><input type="radio" name="st${i}" value="${esc(o)}"> ${rt(o)}</label>`).join('')}</span>`
          : `<input class="input" type="text" autocomplete="off" placeholder="відповідь">${t.u ? `<span class="sim-u">${rt(t.u)}</span>` : ''}`}
          <button class="btn brand sm" data-chk="${i}">Перевірити</button>${t.hint ? `<button class="btn light sm" data-hint="${i}">💡 Підказка</button>` : ''}</div>
        <div class="sim-task-r" hidden></div></div>`).join('');
    box.addEventListener('click', e => {
      const h = e.target.closest('[data-hint]'); if (h) { const t = list[+h.dataset.hint], r = h.closest('.sim-task').querySelector('.sim-task-r'); r.hidden = false; r.className = 'sim-task-r hint'; r.innerHTML = '💡 ' + rt(t.hint); return; }
      const b = e.target.closest('[data-chk]'); if (!b) return;
      const t = list[+b.dataset.chk], card = b.closest('.sim-task'), r = card.querySelector('.sim-task-r');
      const a = typeof t.a === 'function' ? t.a(api.state) : t.a;
      let ok;
      if (t.opts) { const c = card.querySelector('input:checked'); ok = !!c && c.value === a; }
      else { const v = num(card.querySelector('input').value), A = typeof a === 'number' ? a : num(a); const tol = t.tol != null ? t.tol : Math.max(Math.abs(A) * 0.02, 1e-9); ok = v != null && !isNaN(v) && Math.abs(v - A) <= tol; }
      r.hidden = false; r.className = 'sim-task-r ' + (ok ? 'ok' : 'bad');
      r.innerHTML = ok ? '✅ Правильно! ' + (t.ex ? rt(t.ex) : '') : `❌ Ще раз подумай.${t.ex ? ' <details><summary>Пояснення</summary>' + rt(t.ex) + (t.opts ? '' : ` Відповідь: <b>${typeof a === 'number' ? fmt(a, 3) : rt(a)}${t.u ? ' ' + rt(t.u) : ''}</b>`) + '</details>' : ''}`;
      card.classList.toggle('done', ok);
    });
  }

  /* ---------- сторінка симуляції ---------- */
  let current = null;
  async function open(root, o) {
    close();
    const libName = o.sim.lib || LIB_OF[(o.course.match(/^[a-z]+/) || [''])[0]] || 'phys';
    const k = libName + ':' + o.sim.type, gk = 'gen:' + o.sim.type;
    if (!TYPES[k]) await o.loadScript(`js/sims/${libName}.js`).catch(() => null);
    if (!TYPES[k] && !TYPES[gk]) await o.loadScript('js/sims/gen.js').catch(() => null);
    const fn = TYPES[k] || TYPES[gk] || TYPES[o.sim.type]; if (!fn) throw new Error('Симуляцію не знайдено: ' + o.sim.type);
    root.innerHTML = `${o.crumbs || ''}
      <div class="card sim-head"><div><h1>🧪 ${esc(o.sim.title)}</h1><p class="muted">${esc(o.subtitle || '')}</p></div>${o.nav || ''}</div>
      ${o.sim.intro ? `<div class="sim-intro">${rt(o.sim.intro)}</div>` : ''}
      <div class="sim-wrap"><div class="card sim-stage"></div><div class="card sim-panel"></div></div>
      <div class="sim-tasks"></div>`;
    const api = { state: {}, H, esc, rt, fmt };
    const inst = fn(root.querySelector('.sim-stage'), root.querySelector('.sim-panel'), o.sim.cfg || {}, api) || {};
    current = inst;
    tasks(root.querySelector('.sim-tasks'), o.sim.tasks, api);
    return { get active() { return false; }, destroy: close };
  }
  function close() { if (current && current.destroy) { try { current.destroy(); } catch (e) { console.warn(e); } } current = null; }

  /* однакові назви типів у різних бібліотеках не заважають одна одній: ключ — «бібліотека:тип» */
  window.Sims = { reg: (t, f) => { const m = ((document.currentScript && document.currentScript.src) || '').match(/sims\/(\w+)\.js/); if (m) TYPES[m[1] + ':' + t] = f; TYPES[t] = f; }, open, close, H, has: t => !!TYPES[t], get: (lib, t) => TYPES[lib + ':' + t] };
})();
