/* Показ программы: ролик, увеличение снимков, «отправить ссылку на компьютер». Без библиотек.
   Снимок: <button class="zoom" data-full="полный.webp" data-cap="Подпись"><img ...><span>Увеличить</span></button>
   Ролик:  <div class="film"><video data-phone="ролик-м.mp4" data-phone-poster="..." src poster muted loop playsinline preload="none"></video>... */
(() => {
  'use strict';
  const phone = matchMedia('(max-width:820px)').matches, touch = matchMedia('(pointer:coarse)').matches;
  if (touch) document.body.classList.add('touch');

  /* ---------- ролик ---------- */
  const film = document.querySelector('.film'), v = film && film.querySelector('video');
  if (v) {
    if (phone && v.dataset.phone) { v.poster = v.dataset.phonePoster; v.src = v.dataset.phone; }
    v.removeAttribute('controls');
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;      // человек просил без движения: только по нажатию
    let byHand = false;
    const mark = () => film.classList.toggle('on', !v.paused);
    v.addEventListener('play', mark); v.addEventListener('pause', mark);
    const toggle = () => { byHand = true; v.paused ? v.play().catch(() => {}) : v.pause(); };
    film.querySelector('.play').onclick = toggle; v.onclick = toggle;
    if (!calm && !(navigator.connection && navigator.connection.saveData))
      new IntersectionObserver((e) => { if (byHand) return; e[0].isIntersecting ? v.play().catch(() => {}) : v.pause(); }, { threshold: .35 }).observe(v);
  }

  /* ---------- просмотр во весь экран ---------- */
  const items = [...document.querySelectorAll('.zoom')];
  const box = document.createElement('dialog');
  box.className = 'lb'; box.setAttribute('aria-label', 'Снимок крупно');
  box.innerHTML = '<div class="st"></div><div class="hd"><span></span><button class="m" aria-label="Мельче">-</button><button class="p" aria-label="Крупнее">+</button>'
    + '<button class="nav b" aria-label="Предыдущий снимок">‹</button><button class="nav n" aria-label="Следующий снимок">›</button><button class="x">Закрыть</button></div>';
  document.body.append(box);
  const st = box.querySelector('.st'), $ = (s) => box.querySelector(s);
  let img = null, at = 0, k = 1, fit = 1, x = 0, y = 0;
  const clamp = (a, lo, hi) => Math.min(Math.max(a, lo), hi);
  function put() {
    const w = img.naturalWidth * k, h = img.naturalHeight * k, W = st.clientWidth, H = st.clientHeight;
    x = w <= W ? (W - w) / 2 : clamp(x, W - w, 0); y = h <= H ? (H - h) / 2 : clamp(y, H - h, 0);
    img.style.transform = `translate(${x}px,${y}px) scale(${k})`; st.classList.toggle('z', k > fit * 1.02);
  }
  function zoom(to, cx = st.clientWidth / 2, cy = st.clientHeight / 2) {      // точка под пальцем или мышью остаётся на месте
    to = clamp(to, fit, Math.max(1.5, fit * 4)); x = cx - (cx - x) * to / k; y = cy - (cy - y) * to / k; k = to; put();
  }
  function reset() { if (!img || !img.naturalWidth) return; fit = Math.min(st.clientWidth / img.naturalWidth, st.clientHeight / img.naturalHeight, 1); k = fit; x = y = 0; put(); }
  function open(i) {
    at = (i + items.length) % items.length; const el = items[at];
    st.innerHTML = ''; img = new Image(); img.alt = el.dataset.cap; img.draggable = false; img.onload = reset; img.src = el.dataset.full; st.append(img);
    $('.hd span').textContent = el.dataset.cap; box.classList.remove('v'); ['.m', '.p', '.b', '.n'].forEach((s) => { $(s).hidden = false; });
    if (!box.open) box.showModal();
  }
  function openFilm() {
    st.innerHTML = ''; img = null; const c = document.createElement('video');
    c.src = v.currentSrc || v.src; c.poster = v.poster; c.controls = c.loop = c.muted = c.playsInline = true; st.append(c); c.play().catch(() => {}); v.pause();
    $('.hd span').textContent = 'Программа в работе'; ['.m', '.p', '.b', '.n'].forEach((s) => { $(s).hidden = true; }); box.showModal();
  }
  items.forEach((el, i) => { el.onclick = () => open(i); });
  const big = document.querySelector('.film .big'); if (big) big.onclick = openFilm;
  $('.x').onclick = () => box.close(); $('.p').onclick = () => zoom(k * 1.5); $('.m').onclick = () => zoom(k / 1.5);
  $('.b').onclick = () => open(at - 1); $('.n').onclick = () => open(at + 1);
  box.addEventListener('close', () => { st.innerHTML = ''; img = null; });
  box.addEventListener('keydown', (e) => {
    if (!img) return;
    if (e.key === 'ArrowLeft') open(at - 1); else if (e.key === 'ArrowRight') open(at + 1); else if (e.key === '+' || e.key === '=') zoom(k * 1.5); else if (e.key === '-') zoom(k / 1.5);
  });
  addEventListener('resize', reset);
  st.addEventListener('wheel', (e) => { if (!img) return; e.preventDefault(); const r = st.getBoundingClientRect(); zoom(k * Math.exp(-e.deltaY * .0016), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  const pts = new Map(); let moved = 0, gap = 0;
  st.addEventListener('pointerdown', (e) => { if (!img) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; gap = 0; st.setPointerCapture(e.pointerId); });
  st.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p || !img) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 1) { x += dx; y += dy; put(); return; }
    const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]), r = st.getBoundingClientRect();
    if (gap) zoom(k * g / gap, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); gap = g; moved += 99;
  });
  const up = (e) => {
    if (!pts.delete(e.pointerId) || !img || pts.size) { gap = 0; return; } gap = 0;
    if (moved < 8 && e.type === 'pointerup') { const r = st.getBoundingClientRect(); k > fit * 1.02 ? reset() : zoom(Math.max(phone ? .8 : 1 / devicePixelRatio, fit * 1.8), e.clientX - r.left, e.clientY - r.top); }
  };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);

  /* ---------- с телефона программу для Windows не поставить: человек отправляет ссылку себе ---------- */
  document.querySelectorAll('.send').forEach((b) => {
    b.onclick = async () => {
      const url = location.origin + location.pathname, was = b.textContent;
      try { if (navigator.share) { await navigator.share({ title: document.title, url }); return; } } catch (e) { return; }
      try { await navigator.clipboard.writeText(url); b.textContent = 'Ссылка скопирована'; } catch (e) { b.textContent = url; }
      setTimeout(() => { b.textContent = was; }, 4000);
    };
  });
})();
