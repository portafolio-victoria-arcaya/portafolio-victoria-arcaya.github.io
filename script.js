/* =========================================================
   Victoria Arcaya · Portafolio · interacciones
   Motor de animación por trayectorias (como "Create an Animation" de Canva)
   ========================================================= */
(() => {
  'use strict';
  document.documentElement.classList.add('js');

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Toast y portapapeles ---------- */
  const toastEl = $('#toast');
  let toastTimer = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 2600);
  }
  async function copyText(text, okMsg) {
    try {
      await navigator.clipboard.writeText(text);
      toast(okMsg);
    } catch {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand && document.execCommand('copy');
      ta.remove();
      toast(ok ? okMsg : `Cópialo a mano: ${text}`);
    }
  }

  /* =========================================================
     1. MOTOR DE TRAYECTORIAS
     Cada elemento sigue una curva dibujada (como arrastrarlo en Canva)
     y termina en su lugar. Se muestrea la curva y se anima con WAAPI.
     ========================================================= */
  const PATHS = {
    // coordenadas relativas: la curva siempre termina en 0,0 (posición final)
    drop:  'M 140 -560 C 300 -300 -180 -170 0 0',
    arcR:  'M 460 -280 C 320 -420 60 -210 0 0',
    arcL:  'M -420 240 C -320 -90 -90 -130 0 0',
    swoop: 'M 560 200 C 280 340 90 -150 0 0',
    sheetIn:  'M -760 140 C -460 -70 -130 40 0 0',
    sheetOut: 'M 0 0 C -120 30 -420 90 -780 160',
  };
  const svgNS = 'http://www.w3.org/2000/svg';
  const sampler = document.createElementNS(svgNS, 'path');
  const samplerSvg = document.createElementNS(svgNS, 'svg');
  samplerSvg.setAttribute('width', '0');
  samplerSvg.setAttribute('height', '0');
  samplerSvg.style.position = 'absolute';
  samplerSvg.append(sampler);
  document.body.append(samplerSvg);
  const cache = new Map();

  function samplePath(name, steps = 36) {
    if (cache.has(name)) return cache.get(name);
    sampler.setAttribute('d', PATHS[name]);
    const len = sampler.getTotalLength();
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const p = sampler.getPointAtLength((len * i) / steps);
      const q = sampler.getPointAtLength(Math.min(len, (len * i) / steps + 1));
      pts.push({ x: p.x, y: p.y, a: Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI });
    }
    cache.set(name, pts);
    return pts;
  }
  const scaleFor = () => Math.min(1, Math.max(0.45, innerWidth / 1280));

  /**
   * Anima un elemento por una trayectoria.
   * @param {Element} el
   * @param {string} name  clave de PATHS
   * @param {{duration?:number, delay?:number, orient?:number, from?:object, to?:object, fade?:'in'|'out'}} o
   */
  function animatePath(el, name, o = {}) {
    const pts = samplePath(name);
    const k = scaleFor();
    const n = pts.length - 1;
    const orient = o.orient ?? 0.12;          // "orientar elemento a la trayectoria", suavizado
    const frames = pts.map((p, i) => {
      const t = i / n;
      const rot = (o.from?.rotate ?? 0) * (1 - t) + (o.to?.rotate ?? 0) * t
                + (i === n ? 0 : (p.a - pts[n - 1].a) * orient * (1 - t));
      const sc = (o.from?.scale ?? 1) * (1 - t) + (o.to?.scale ?? 1) * t;
      const f = { offset: t, transform: `translate(${p.x * k}px, ${p.y * k}px) rotate(${rot}deg) scale(${sc})` };
      if (o.fade === 'in') f.opacity = Math.min(1, t * 3.2);
      if (o.fade === 'out') f.opacity = t < 0.45 ? 1 : 1 - (t - 0.45) / 0.55;
      return f;
    });
    return el.animate(frames, {
      duration: o.duration ?? 1100,
      delay: o.delay ?? 0,
      easing: o.easing ?? 'cubic-bezier(.22, 1, .36, 1)',
      fill: 'both',
    });
  }

  const ENTER = {
    appear: (el, delay) => el.animate(
      [{ opacity: 0, filter: 'blur(10px)', transform: 'scale(.94)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }],
      { duration: 800, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }),
    rise: (el, delay) => el.animate(
      [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }],
      { duration: 700, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }),
  };

  function playEntrance(page) {
    const items = $$('[data-anim]', page);
    let d = 260;
    const anims = [];
    for (const el of items) {
      const type = el.dataset.anim;
      if (type === 'path') {
        anims.push(animatePath(el, el.dataset.path, { delay: d, duration: 1200, fade: 'in', from: { rotate: -10, scale: 0.85 } }));
        d += 120;
      } else if (type === 'list') {
        [...el.children].forEach((li, i) => anims.push(ENTER.rise(li, d + i * 70)));
        d += 90;
      } else {
        anims.push(ENTER[type](el, d));
        d += 90;
      }
    }
    // al terminar se sueltan, para que los efectos CSS (girar, latir…) sigan solos
    Promise.allSettled(anims.map((a) => a.finished)).then(() => anims.forEach((a) => a.cancel()));
  }

  /* =========================================================
     2. DECK: cambiar de carpeta
     ========================================================= */
  const pages = $$('.page');
  const tabs = $$('.tab');
  const ids = pages.map((p) => p.id);
  const pageNow = $('#pageNow');
  let current = -1;
  let busy = false;

  function setCurrentUI(i) {
    tabs.forEach((t, j) => (j === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));
    pageNow.textContent = String(i + 1);
    const tab = tabs[i];
    tab.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: reduced.matches ? 'auto' : 'smooth' });
    document.title = i === 0 ? 'Victoria Arcaya · Portafolio de Diseño Gráfico' : `${tab.textContent.trim()} · Victoria Arcaya`;
  }

  function go(i, { instant = false, fromHash = false } = {}) {
    i = (i + pages.length) % pages.length;
    if (i === current || busy) return;
    const prev = pages[current];
    const next = pages[i];
    current = i;
    setCurrentUI(i);
    if (!fromHash) history.replaceState(null, '', `#${ids[i]}`);
    onOpen.forEach((fn) => fn(i));

    next.hidden = false;
    next.querySelector('.sheet').scrollTop = 0;
    const still = instant || reduced.matches;

    if (prev) {
      prev.classList.remove('is-live');
      if (still) prev.hidden = true;
      else {
        prev.classList.add('is-leaving');
        animatePath(prev, 'sheetOut', { duration: 650, easing: 'cubic-bezier(.55,0,.75,.2)', fade: 'out', to: { rotate: -6, scale: 0.92 }, orient: 0 })
          .finished.then((a) => { prev.hidden = true; prev.classList.remove('is-leaving'); a.cancel(); });
      }
    }
    next.classList.add('is-live');
    if (still) return;

    busy = true;
    next.classList.add('is-entering');
    const a = animatePath(next, 'sheetIn', { duration: 950, from: { rotate: -7, scale: 0.9 }, orient: 0.05 });
    playEntrance(next);
    a.finished.then(() => { a.cancel(); next.classList.remove('is-entering'); busy = false; });
    setTimeout(() => { busy = false; }, 1000); // por si el navegador interrumpe la animación
  }
  const onOpen = [];

  $$('[data-go]').forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault();
    stopPresenting();
    go(Number(b.dataset.go));
  }));
  $('#prevBtn').addEventListener('click', () => { stopPresenting(); go(current - 1); });
  $('#nextBtn').addEventListener('click', () => { stopPresenting(); go(current + 1); });

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select, [role="tablist"]') || $('#caseModal').open) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); stopPresenting(); go(current + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); stopPresenting(); go(current - 1); }
    if (/^[1-6]$/.test(e.key)) { stopPresenting(); go(Number(e.key) - 1); }
  });

  // deslizar con el dedo
  let sx = 0, sy = 0;
  $('#deck').addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  $('#deck').addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) { stopPresenting(); go(current + (dx < 0 ? 1 : -1)); }
  }, { passive: true });

  addEventListener('hashchange', () => {
    const i = ids.indexOf(location.hash.slice(1));
    if (i >= 0) go(i, { fromHash: true });
  });

  /* ---------- Modo presentación ---------- */
  const presentBtn = $('#presentBtn');
  const bar = $('.deck-nav__bar span');
  const SLIDE_MS = 7000;
  let presenting = false, raf = 0, t0 = 0;
  function tick(now) {
    const p = Math.min(1, (now - t0) / SLIDE_MS);
    bar.style.setProperty('--progress', `${p * 100}%`);
    if (p >= 1) { t0 = now; go(current + 1); }
    raf = requestAnimationFrame(tick);
  }
  function startPresenting() {
    presenting = true;
    presentBtn.setAttribute('aria-pressed', 'true');
    presentBtn.querySelector('span').textContent = 'Pausar';
    t0 = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function stopPresenting() {
    if (!presenting) return;
    presenting = false;
    cancelAnimationFrame(raf);
    presentBtn.setAttribute('aria-pressed', 'false');
    presentBtn.querySelector('span').textContent = 'Presentar';
    bar.style.setProperty('--progress', '0%');
  }
  presentBtn.addEventListener('click', () => (presenting ? stopPresenting() : startPresenting()));

  /* =========================================================
     3. HERRAMIENTAS
     ========================================================= */
  const TOOLS = {
    ai: { name: 'Illustrator', level: 86, desc: 'Mi base para logotipos, íconos e ilustraciones que deben verse nítidas en cualquier tamaño.', uses: ['Logotipos y monogramas', 'Ilustración vectorial y patrones', 'Efectos 3D y tramas'] },
    ps: { name: 'Photoshop', level: 84, desc: 'Uno fotografías, texturas y luz para crear composiciones y afiches.', uses: ['Fotomontaje', 'Afiches y campañas', 'Retoque y color'] },
    id: { name: 'InDesign', level: 70, desc: 'Organizo texto e imagen en retículas para revistas, folletos y documentos de varias páginas.', uses: ['Maquetación de revistas', 'Folletos y trípticos', 'Estilos tipográficos'] },
    an: { name: 'Animate', level: 66, desc: 'Doy movimiento a ilustraciones y creo botones interactivos que se publican en la web.', uses: ['Botones interactivos', 'Animación cuadro a cuadro e interpolada', 'Exportación a HTML5 Canvas'] },
    cv: { name: 'Canva', level: 90, desc: 'Produzco piezas rápidas, presentaciones animadas y plantillas consistentes.', uses: ['Publicaciones y stories', 'Presentaciones animadas', 'Plantillas de marca'] },
    dm: { name: 'Dibujo a mano', level: 88, desc: 'Todo empieza en papel: bocetos a lápiz y estudios de composición antes de digitalizar.', uses: ['Bocetos', 'Entintado y lettering', 'Estudios de personaje'] },
  };
  const toolBtns = $$('.tool');
  const tEl = { title: $('#toolTitle'), desc: $('#toolDesc'), uses: $('#toolUses'), value: $('#toolValue'), fill: $('#toolFill') };
  let countRaf = 0;
  function selectTool(key) {
    const d = TOOLS[key];
    toolBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === key)));
    tEl.title.textContent = d.name;
    tEl.desc.textContent = d.desc;
    tEl.uses.replaceChildren(...d.uses.map((u) => Object.assign(document.createElement('li'), { textContent: u })));
    tEl.fill.style.width = '0%';
    requestAnimationFrame(() => requestAnimationFrame(() => { tEl.fill.style.width = `${d.level}%`; }));
    cancelAnimationFrame(countRaf);
    if (reduced.matches) { tEl.value.textContent = `${d.level}%`; return; }
    const s = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - s) / 900);
      tEl.value.textContent = `${Math.round(d.level * (1 - Math.pow(1 - t, 3)))}%`;
      if (t < 1) countRaf = requestAnimationFrame(step);
    };
    countRaf = requestAnimationFrame(step);
  }
  toolBtns.forEach((b) => b.addEventListener('click', () => selectTool(b.dataset.tool)));
  let toolsSeen = false;
  onOpen.push((i) => { if (i === 2 && !toolsSeen) { toolsSeen = true; setTimeout(() => selectTool('ai'), 500); } });

  /* =========================================================
     4. PROYECTOS
     ========================================================= */
  const WORK = [
    {
      id: 'marca', tool: 'Illustrator', filter: 'illustrator',
      title: 'Marca personal Victoria Arcaya', img: 'assets/marca-victoria.jpg',
      alt: 'Monograma VA en rosa y vino aplicado a tarjetas de presentación',
      palette: ['#7C2D45', '#E9B2C2', '#FBF6F4', '#3E2433'],
      idea: ['Una firma que suene a mí: las iniciales VA en una serif cursiva y una paleta corta en rosa y vino.', 'Funciona igual en papel, en pantalla y en una sola tinta.'],
      proceso: ['Bocetos a mano de más de veinte variantes de monograma.', 'Vectorización en Illustrator y ajuste del espacio entre letras.', 'Pruebas a tamaño ícono, sello y tarjeta.'],
      entrega: ['Monograma principal y versión reducida', 'Paleta con códigos HEX', 'Tarjeta de presentación', 'Plantillas para redes'],
    },
    {
      id: 'oceano', tool: 'Photoshop', filter: 'photoshop',
      title: 'Océano de historias, fotomontaje', img: 'assets/composicion-oceano.jpg',
      alt: 'Fotomontaje: un libro abierto flota sobre el mar bajo una luna',
      palette: ['#B3C6DB', '#6F8FB3', '#F3DED6', '#F1D08C'],
      idea: ['¿Y si las historias de un libro se desbordaran como agua? La lectura se vuelve un mar tranquilo bajo la luna.'],
      proceso: ['Moodboard de escenas y referencias surrealistas.', 'Composición por capas con máscaras.', 'Unificación de luz y color con capas de ajuste.'],
      entrega: ['Pieza en alta resolución', 'Versión para redes', 'Archivo PSD organizado'],
    },
    {
      id: 'ruido', tool: 'Photoshop', filter: 'photoshop',
      title: 'Afiche: el ruido nos distrae', img: 'assets/afiche-ruido.jpg',
      alt: 'Afiche con ondas concéntricas y onomatopeyas alrededor de una cabeza',
      palette: ['#F1D08C', '#3E2433', '#E9B2C2', '#FFFDFC'],
      idea: ['Un afiche de conciencia ciudadana: el ruido se dibuja como ondas y palabras que invaden la cabeza de una persona.'],
      proceso: ['Lluvia de ideas con onomatopeyas reales del barrio.', 'Composición radial que lleva la mirada al centro.', 'Jerarquía tipográfica en tres niveles.'],
      entrega: ['Afiche 50 × 70 cm', 'Adaptación para stories', 'Versión a una tinta'],
    },
    {
      id: 'triptico', tool: 'Illustrator', filter: 'illustrator',
      title: 'Tríptico vectorial: volumen y textura', img: 'assets/triptico-vectorial.jpg',
      alt: 'Tres paneles con formas en 3D, partículas y trama de puntos',
      palette: ['#C6D2A6', '#E9B2C2', '#B3C6DB', '#7C2D45'],
      idea: ['Un ejercicio para dominar tres efectos de Illustrator y presentarlos como una sola pieza: volumen, movimiento y textura.'],
      proceso: ['Panel 1: formas con efecto 3D.', 'Panel 2: dispersión de partículas.', 'Panel 3: trama de puntos con mezclas.'],
      entrega: ['Tríptico vertical', 'Cada panel por separado', 'Archivo vectorial editable'],
    },
    {
      id: 'boton', tool: 'Animate', filter: 'animate', canvas: true,
      title: 'Botón interactivo animado',
      alt: 'Botón con una estrella que gira, se ilumina al pasar el cursor y lanza destellos al hacer clic',
      palette: ['#E9B2C2', '#7C2D45', '#F1D08C', '#FFFDFC'],
      idea: ['Un botón que se siente vivo: la estrella gira en reposo, brilla al pasar el cursor y suelta destellos al hacer clic.', 'Pruébalo aquí al lado: pasa el cursor o tócalo.'],
      proceso: ['Estados dibujados en Animate: reposo, encima y presionado.', 'Interpolaciones para el giro y el pulso.', 'Exportación a HTML5 Canvas en alta resolución.'],
      entrega: ['Botón publicado en HTML5 Canvas', 'Archivo .fla con línea de tiempo', 'Guía de estados para desarrollo'],
    },
  ];

  function drawButton(ctx, size, t, st) {
    const c = size / 2;
    ctx.clearRect(0, 0, size, size);
    const bg = ctx.createLinearGradient(0, 0, size, size);
    bg.addColorStop(0, '#F3DED6'); bg.addColorStop(1, '#E9B2C2');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size);
    st.rings = st.rings.filter((r) => t - r < 1.1);
    for (const r0 of st.rings) {
      const p = (t - r0) / 1.1;
      ctx.strokeStyle = `rgba(124,45,69,${0.5 * (1 - p)})`;
      ctx.lineWidth = size * 0.012;
      ctx.beginPath(); ctx.arc(c, c, size * (0.24 + p * 0.28), 0, Math.PI * 2); ctx.stroke();
    }
    const R = size * 0.24 * (1 + Math.sin(t * 2.4) * 0.02 + st.hover * 0.05) * (st.down ? 0.94 : 1);
    ctx.save();
    ctx.shadowColor = 'rgba(62,36,51,.35)'; ctx.shadowBlur = size * 0.06; ctx.shadowOffsetY = size * 0.02;
    ctx.fillStyle = '#7C2D45';
    ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // estrella de cuatro puntas
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(t * (0.8 + st.hover * 2.5));
    const s = R * 0.62;
    const g = ctx.createLinearGradient(-s, -s, s, s);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.5, '#F1D08C'); g.addColorStop(1, '#E9B2C2');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.08, -s * 0.3, s * 0.3, -s * 0.08, s, 0);
    ctx.bezierCurveTo(s * 0.3, s * 0.08, s * 0.08, s * 0.3, 0, s);
    ctx.bezierCurveTo(-s * 0.08, s * 0.3, -s * 0.3, s * 0.08, -s, 0);
    ctx.bezierCurveTo(-s * 0.3, -s * 0.08, -s * 0.08, -s * 0.3, 0, -s);
    ctx.fill();
    ctx.restore();
    st.parts = st.parts.filter((p) => t - p.t0 < 0.9);
    for (const p of st.parts) {
      const k = (t - p.t0) / 0.9;
      const d = R + k * size * 0.3;
      ctx.fillStyle = `rgba(124,45,69,${1 - k})`;
      ctx.beginPath(); ctx.arc(c + Math.cos(p.a) * d, c + Math.sin(p.a) * d, size * 0.01 * (1 - k) + 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#7C2D45';
    ctx.font = `700 ${Math.round(size * 0.05)}px Archivo, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(st.hover ? '¡Haz clic!' : 'Pasa el cursor', c, size * 0.9);
  }
  function mountButton(canvas, interactive) {
    const st = { hover: 0, target: 0, down: false, rings: [], parts: [] };
    const ctx = canvas.getContext('2d');
    let size = 0, id = 0, alive = true;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      size = Math.max(200, Math.round(Math.min(r.width, r.height || r.width) * Math.min(devicePixelRatio, 2)));
      canvas.width = canvas.height = size;
    };
    resize();
    const loop = (now) => {
      if (!alive) return;
      const t = now / 1000;
      st.hover += (st.target - st.hover) * 0.12;
      drawButton(ctx, size, reduced.matches ? 0 : t, st);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    if (interactive) {
      canvas.addEventListener('pointerenter', () => { st.target = 1; });
      canvas.addEventListener('pointerleave', () => { st.target = 0; st.down = false; });
      canvas.addEventListener('pointerdown', () => { st.down = true; });
      canvas.addEventListener('pointerup', () => {
        st.down = false;
        const t = performance.now() / 1000;
        st.rings.push(t);
        for (let i = 0; i < 18; i++) st.parts.push({ a: (i / 18) * Math.PI * 2, t0: t });
      });
    }
    return { stop() { alive = false; cancelAnimationFrame(id); }, resize };
  }

  const gallery = $('#gallery');
  const thumbs = [];
  WORK.forEach((w) => {
    const li = document.createElement('li');
    li.dataset.filter = w.filter;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'card';
    btn.setAttribute('aria-haspopup', 'dialog');
    const fig = document.createElement('span');
    fig.className = 'card__img';
    if (w.canvas) {
      const cv = document.createElement('canvas');
      cv.setAttribute('role', 'img');
      cv.setAttribute('aria-label', w.alt);
      fig.append(cv);
      thumbs.push(cv);
    } else {
      const img = new Image();
      img.src = w.img; img.alt = w.alt; img.loading = 'lazy'; img.decoding = 'async'; img.width = 800; img.height = 1000;
      fig.append(img);
    }
    fig.append(Object.assign(document.createElement('span'), { className: 'card__tool', textContent: w.tool }));
    btn.append(fig,
      Object.assign(document.createElement('span'), { className: 'card__title', textContent: w.title }),
      Object.assign(document.createElement('span'), { className: 'card__more', textContent: 'Ver proyecto' }));
    btn.addEventListener('click', () => openCase(w));
    li.append(btn);
    gallery.append(li);
  });
  gallery.dataset.anim = 'list';
  let thumbCtl = [];
  onOpen.push((i) => {
    if (i === 3 && !thumbCtl.length) requestAnimationFrame(() => { thumbCtl = thumbs.map((c) => mountButton(c, false)); });
  });

  $$('[data-filter]').forEach((chip) => chip.addEventListener('click', () => {
    const f = chip.dataset.filter;
    $$('[data-filter]').forEach((c) => { const on = c === chip; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
    const shown = [];
    $$('li', gallery).forEach((li) => {
      const on = f === 'all' || li.dataset.filter === f;
      li.hidden = !on;
      if (on) shown.push(li);
    });
    if (!reduced.matches) shown.forEach((li, k) => ENTER.rise(li, k * 60));
  }));

  /* ---------- Caso de estudio ---------- */
  const modal = $('#caseModal');
  const tabsC = $$('[role="tab"]', modal);
  const panels = { idea: $('#panel-idea'), proceso: $('#panel-proceso'), entrega: $('#panel-entrega') };
  let modalCtl = null;
  function selectTab(tab, focus) {
    tabsC.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $(`#${t.getAttribute('aria-controls')}`).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabsC.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); selectTab(tabsC[(i + d + tabsC.length) % tabsC.length], true); }
    });
  });
  function openCase(w) {
    $('#caseTool').textContent = `Hecho en ${w.tool}`;
    $('#caseTitle').textContent = w.title;
    panels.idea.replaceChildren(...w.idea.map((p) => Object.assign(document.createElement('p'), { textContent: p })));
    const ul = (arr) => { const u = document.createElement('ul'); u.append(...arr.map((x) => Object.assign(document.createElement('li'), { textContent: x }))); return u; };
    panels.proceso.replaceChildren(ul(w.proceso));
    panels.entrega.replaceChildren(ul(w.entrega));
    $('#casePalette').replaceChildren(...w.palette.map((hex) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'swatch'; b.style.setProperty('--sw', hex);
      b.setAttribute('aria-label', `Copiar color ${hex}`);
      b.append(Object.assign(document.createElement('span'), { textContent: hex }));
      b.addEventListener('click', () => copyText(hex, `Color ${hex} copiado`));
      return b;
    }));
    const media = $('#caseMedia');
    modalCtl?.stop();
    if (w.canvas) {
      const cv = document.createElement('canvas');
      cv.setAttribute('role', 'img');
      cv.setAttribute('aria-label', w.alt);
      media.replaceChildren(cv);
      selectTab(tabsC[0]);
      modal.showModal();
      modalCtl = mountButton(cv, true);
    } else {
      const img = new Image();
      img.src = w.img; img.alt = w.alt;
      media.replaceChildren(img);
      selectTab(tabsC[0]);
      modal.showModal();
    }
  }
  $('#caseClose').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });
  modal.addEventListener('close', () => { modalCtl?.stop(); modalCtl = null; });

  /* =========================================================
     5. CONTACTO
     ========================================================= */
  $('#copyEmail').addEventListener('click', () => copyText('victoriaarcaya25@gmail.com', 'Correo copiado: victoriaarcaya25@gmail.com'));

  const form = $('#contactForm');
  const err = $('#formError');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const labels = { nombre: 'tu nombre', correo: 'tu correo', mensaje: 'tu mensaje' };
    const missing = Object.keys(labels).filter((k) => !String(fd.get(k) || '').trim());
    const emailBad = !missing.includes('correo') && !form.correo.checkValidity();
    if (missing.length || emailBad) {
      const list = missing.map((k) => labels[k]);
      err.textContent = emailBad ? 'Revisa tu correo: parece incompleto.'
        : `Falta ${list.length > 1 ? `${list.slice(0, -1).join(', ')} y ${list.at(-1)}` : list[0]}.`;
      err.hidden = false;
      form[emailBad ? 'correo' : missing[0]].focus();
      return;
    }
    err.hidden = true;
    const subject = `Portafolio · ${fd.get('tipo')} · ${fd.get('nombre')}`;
    const body = `Hola Victoria,\n\n${fd.get('mensaje')}\n\n${fd.get('nombre')}\n${fd.get('correo')}`;
    location.href = `mailto:victoriaarcaya25@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    toast('Se abrió tu correo con el mensaje listo para enviar');
  });

  /* ---------- Inicio ---------- */
  const start = Math.max(0, ids.indexOf(location.hash.slice(1)));
  pages.forEach((p, j) => { p.hidden = j !== start; });
  go(start, { instant: true, fromHash: true });
  if (!reduced.matches) playEntrance(pages[start]);
})();
