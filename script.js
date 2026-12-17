/* =========================================================
   VA★ · Portafolio de Victoria Arcaya · interacciones
   ========================================================= */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const mobileLayout = window.matchMedia('(max-width: 760px)');
  const EMAIL = 'victoriaarcaya25@gmail.com';

  /* ---------- Toast ---------- */
  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
      return ok;
    }
  }

  /* =========================================================
     1. CARPETAS
     ========================================================= */
  const folders = $$('.folder');
  let current = 0;
  const onOpenHooks = [];

  function openFolder(index, { focus = false, scroll = true } = {}) {
    index = Math.max(0, Math.min(folders.length - 1, index));
    folders.forEach((folder, i) => {
      const open = i === index;
      const tab = $('.folder__tab', folder);
      const body = $('.folder__body', folder);
      folder.classList.toggle('is-open', open);
      tab.setAttribute('aria-expanded', String(open));
      body.hidden = false;
      body.inert = !open;
      body.setAttribute('aria-hidden', String(!open));
    });
    const changed = index !== current;
    current = index;
    if (history.replaceState) history.replaceState(null, '', `#folder-${index}`);
    if (mobileLayout.matches && scroll && changed) {
      $('#cabinet').scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    }
    if (!mobileLayout.matches) $('.folder__inner', folders[index]).scrollTop = 0;
    if (focus) $('.folder__tab', folders[index]).focus({ preventScroll: true });
    onOpenHooks.forEach((fn) => fn(index));
  }

  folders.forEach((folder, i) => {
    $('.folder__tab', folder).addEventListener('click', () => openFolder(i));
  });
  $$('[data-go]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      openFolder(Number(el.dataset.go));
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if ($('#caseModal').open) return;
    const t = e.target;
    if (t.closest('input, textarea, select, [contenteditable], [role="tablist"]')) return;
    if (e.key === 'ArrowRight') { openFolder(current + 1, { focus: t.classList?.contains('folder__tab') }); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { openFolder(current - 1, { focus: t.classList?.contains('folder__tab') }); e.preventDefault(); }
    else if (/^[1-5]$/.test(e.key)) openFolder(Number(e.key) - 1);
  });

  // Gestos swipe
  let touchStart = null;
  $('#cabinet').addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || e.target.closest('.compare__stage, input, textarea, select, canvas')) { touchStart = null; return; }
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  }, { passive: true });
  $('#cabinet').addEventListener('touchend', (e) => {
    if (!touchStart) return;
    const dx = e.changedTouches[0].clientX - touchStart.x;
    const dy = e.changedTouches[0].clientY - touchStart.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6 && Date.now() - touchStart.t < 700) {
      openFolder(current + (dx < 0 ? 1 : -1));
    }
    touchStart = null;
  }, { passive: true });

  /* =========================================================
     2. TEMAS
     ========================================================= */
  const themeBtns = $$('.themes__btn');
  function setTheme(name) {
    root.setAttribute('data-chakra-theme', name);
    themeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.theme === name)));
    try { localStorage.setItem('va-theme', name); } catch { /* sin almacenamiento */ }
    chakra.setTheme(name);
  }
  themeBtns.forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.theme)));

  /* =========================================================
     3. CANVAS: HOJAS DE KONOHA Y BRASAS DE CHAKRA
     ========================================================= */
  const chakra = (() => {
    const canvas = $('#chakraCanvas');
    const ctx = canvas.getContext('2d');
    const THEMES = {
      uzumaki: { leaf: ['#3FA34D', '#6CC24A', '#2E7D32'], ember: [255, 150, 40] },
      rasengan: { leaf: ['#4CB97A', '#8BD3A6', '#2E8B6A'], ember: [120, 220, 255] },
      jonin: { leaf: ['#5C7A3A', '#8AA65B', '#3F5A26'], ember: [255, 214, 10] },
    };
    let theme = THEMES.uzumaki;
    let w = 0, h = 0, dpr = 1, leaves = [], embers = [], raf = 0, last = 0;

    const rand = (a, b) => a + Math.random() * (b - a);

    function makeLeaf(initial) {
      return {
        x: initial ? rand(-50, w) : rand(-120, -20),
        y: initial ? rand(0, h) : rand(-40, h * 0.7),
        s: rand(7, 15),
        vx: rand(0.6, 1.6),
        vy: rand(0.15, 0.6),
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.03, 0.03),
        sway: rand(0, Math.PI * 2),
        c: theme.leaf[(Math.random() * theme.leaf.length) | 0],
      };
    }
    function makeEmber(initial) {
      return {
        x: rand(0, w),
        y: initial ? rand(0, h) : h + rand(0, 40),
        r: rand(0.8, 2.4),
        vy: rand(0.3, 1.1),
        drift: rand(0, Math.PI * 2),
        life: rand(0.4, 1),
      };
    }
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const area = (w * h) / 1e6;
      const nLeaves = Math.round(Math.min(26, Math.max(8, area * 14)));
      const nEmbers = Math.round(Math.min(70, Math.max(18, area * 40)));
      leaves = Array.from({ length: nLeaves }, () => makeLeaf(true));
      embers = Array.from({ length: nEmbers }, () => makeEmber(true));
    }
    function drawLeaf(l) {
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(l.rot);
      ctx.fillStyle = l.c;
      ctx.beginPath();
      ctx.moveTo(-l.s, 0);
      ctx.quadraticCurveTo(0, -l.s * 0.75, l.s, 0);
      ctx.quadraticCurveTo(0, l.s * 0.75, -l.s, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-l.s * 0.9, 0);
      ctx.lineTo(l.s * 0.9, 0);
      ctx.stroke();
      ctx.restore();
    }
    function frame(now) {
      const dt = Math.min(3, (now - last) / 16.67 || 1);
      last = now;
      ctx.clearRect(0, 0, w, h);
      const [r, g, b] = theme.ember;
      ctx.globalCompositeOperation = 'lighter';
      for (const e of embers) {
        e.y -= e.vy * dt;
        e.drift += 0.02 * dt;
        e.x += Math.sin(e.drift) * 0.3 * dt;
        const a = Math.max(0, Math.min(1, e.y / h)) * e.life;
        if (e.y < -10) Object.assign(e, makeEmber(false));
        const grd = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 4);
        grd.addColorStop(0, `rgba(${r},${g},${b},${0.9 * a})`);
        grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.85;
      for (const l of leaves) {
        l.sway += 0.03 * dt;
        l.x += (l.vx + Math.sin(l.sway) * 0.5) * dt;
        l.y += (l.vy + Math.cos(l.sway * 0.7) * 0.4) * dt;
        l.rot += l.vr * dt;
        if (l.x > w + 40 || l.y > h + 40) Object.assign(l, makeLeaf(false));
        drawLeaf(l);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    function start() {
      cancelAnimationFrame(raf);
      if (reducedMotion.matches) { last = 0; frame(performance.now()); cancelAnimationFrame(raf); return; }
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() { cancelAnimationFrame(raf); }
    function setTheme(name) {
      theme = THEMES[name] || THEMES.uzumaki;
      leaves.forEach((l) => { l.c = theme.leaf[(Math.random() * theme.leaf.length) | 0]; });
      if (reducedMotion.matches) start();
    }

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { resize(); start(); }, 150);
    });
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    reducedMotion.addEventListener?.('change', start);
    resize();
    start();
    return { setTheme };
  })();

  /* =========================================================
     4. CORTINA COMPARADORA (boceto ↔ digital)
     ========================================================= */
  (() => {
    const stage = $('#compareStage');
    const range = $('#compareRange');
    const chips = $$('[data-compare]');
    let tween = 0;

    function set(v) {
      v = Math.max(0, Math.min(100, v));
      stage.style.setProperty('--pos', `${v}%`);
      range.value = String(Math.round(v));
      range.setAttribute('aria-valuetext', `${Math.round(v)}% boceto, ${100 - Math.round(v)}% digital`);
      chips.forEach((c) => c.classList.toggle('is-active', Number(c.dataset.compare) === Math.round(v)));
    }
    function animateTo(target, dur = 650) {
      cancelAnimationFrame(tween);
      const from = Number(range.value);
      if (reducedMotion.matches) return set(target);
      const t0 = performance.now();

      const ease = (t) => 1 - Math.pow(1 - t, 4);
      const step = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        set(from + (target - from) * ease(t));
        if (t < 1) tween = requestAnimationFrame(step);
      };
      tween = requestAnimationFrame(step);
    }
    function fromPointer(e) {
      const r = stage.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width) * 100);
    }

    range.style.pointerEvents = 'none';
    range.addEventListener('input', () => set(Number(range.value)));
    stage.addEventListener('pointerdown', (e) => {
      cancelAnimationFrame(tween);
      stage.setPointerCapture(e.pointerId);
      fromPointer(e);
      range.focus({ preventScroll: true });
    });
    stage.addEventListener('pointermove', (e) => { if (stage.hasPointerCapture(e.pointerId)) fromPointer(e); });
    chips.forEach((c) => c.addEventListener('click', () => animateTo(Number(c.dataset.compare))));
    // Entrada: la pieza empieza como boceto y se revela el arte digital
    const introCover = current === 0 && !/^#folder-[1-4]$/.test(location.hash) && !reducedMotion.matches;
    if (introCover) {
      set(100);
      $('.cover').classList.add('is-intro');
      setTimeout(() => animateTo(50, 1300), 900);
      setTimeout(() => $('.cover').classList.remove('is-intro'), 2000);
    } else {
      set(50);
    }
  })();

  /* =========================================================
     5. ARSENAL
     ========================================================= */
  const TOOLS = {
    ai: {
      name: 'Adobe Illustrator', jutsu: 'Fūton · Ilustración vectorial', level: 86,
      desc: 'Mi base para logotipos, íconos e ilustraciones que deben verse nítidas en cualquier tamaño.',
      uses: ['Monogramas y marcas personales', 'Ilustración vectorial y patrones', 'Efectos 3D, dispersión y halftone'],
    },
    ps: {
      name: 'Adobe Photoshop', jutsu: 'Genjutsu · Composición y fotomontaje', level: 84,
      desc: 'Uno fotografías, texturas y luz para crear escenas que no existen, como si fueran reales.',
      uses: ['Fotomontaje surrealista', 'Afiches y campañas', 'Retoque y tratamiento de color'],
    },
    id: {
      name: 'Adobe InDesign', jutsu: 'Fūinjutsu · Diseño editorial', level: 70,
      desc: 'Organizo texto e imagen en retículas para revistas, folletos y documentos de varias páginas.',
      uses: ['Maquetación de revistas', 'Folletos y trípticos', 'Hojas de estilo tipográficas'],
    },
    an: {
      name: 'Adobe Animate CC', jutsu: 'Kage Bunshin · Animación 2D y HTML5 Canvas', level: 66,
      desc: 'Doy movimiento a ilustraciones y creo botones e interacciones que se publican en HTML5 Canvas.',
      uses: ['Botones interactivos', 'Animación cuadro a cuadro e interpolada', 'Exportación a HTML5 Canvas'],
    },
    cv: {
      name: 'Canva', jutsu: 'Hiraishin · Sistemas ágiles y redes sociales', level: 90,
      desc: 'Produzco piezas rápidas y plantillas consistentes cuando el tiempo de entrega es corto.',
      uses: ['Publicaciones y stories', 'Plantillas de marca', 'Presentaciones'],
    },
    dm: {
      name: 'Dibujo manual', jutsu: 'Senjutsu · Bocetación y tinta', level: 88,
      desc: 'Todo empieza en papel: bocetos a lápiz, entintado y estudios de composición antes de digitalizar.',
      uses: ['Bocetos y storyboards', 'Entintado y lettering', 'Estudios de personaje'],
    },
  };
  const COMBOS = {
    identidad: {
      name: 'Combo · Identidad visual', jutsu: 'Del boceto al sistema de marca', tools: ['dm', 'ai', 'cv'], level: 88,
      desc: 'Bocetos a mano para explorar ideas, Illustrator para vectorizar el logotipo y Canva para entregar plantillas listas para usar.',
      uses: ['1. Bocetos y moodboard', '2. Vectorización y paleta', '3. Plantillas para redes'],
    },
    editorial: {
      name: 'Combo · Revista / Editorial', jutsu: 'Imagen tratada y retícula', tools: ['ps', 'ai', 'id'], level: 78,
      desc: 'Photoshop para las imágenes, Illustrator para gráficos e íconos e InDesign para maquetar todas las páginas.',
      uses: ['1. Tratamiento de fotos', '2. Infografías e íconos', '3. Maquetación y exportación a PDF'],
    },
    animada: {
      name: 'Combo · Ilustración animada', jutsu: 'Trazo que cobra vida', tools: ['dm', 'ai', 'an'], level: 74,
      desc: 'Dibujo el personaje a mano, lo separo en piezas vectoriales y lo animo en Animate para publicarlo en la web.',
      uses: ['1. Boceto y poses clave', '2. Piezas vectoriales', '3. Animación y HTML5 Canvas'],
    },
  };

  const toolBtns = $$('.tool');
  const toolsWrap = $('.tools');
  const comboBtns = $$('[data-combo]');
  const insp = {
    kicker: $('#inspKicker'), title: $('#inspTitle'), jutsu: $('#inspJutsu'),
    desc: $('#inspDesc'), uses: $('#inspUses'), value: $('#inspValue'), fill: $('#inspFill'),
  };
  let meterTarget = 0;

  function renderInspector(data, kicker) {
    insp.kicker.textContent = kicker;
    insp.title.textContent = data.name;
    insp.jutsu.textContent = data.jutsu;
    insp.desc.textContent = data.desc;
    insp.uses.replaceChildren(...data.uses.map((u) => Object.assign(document.createElement('li'), { textContent: u })));
    meterTarget = data.level;
    insp.fill.style.width = '0%';
    requestAnimationFrame(() => requestAnimationFrame(() => { insp.fill.style.width = `${meterTarget}%`; }));
    countUp(insp.value, meterTarget);
  }
  let countRaf = 0;
  function countUp(el, to) {
    cancelAnimationFrame(countRaf);
    if (reducedMotion.matches) { el.textContent = `${to}%`; return; }
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 900);
      el.textContent = `${Math.round(to * (1 - Math.pow(1 - t, 3)))}%`;
      if (t < 1) countRaf = requestAnimationFrame(step);
    };
    countRaf = requestAnimationFrame(step);
  }
  function selectTool(key) {
    toolBtns.forEach((b) => {
      const on = b.dataset.tool === key;
      b.classList.toggle('is-selected', on);
      b.setAttribute('aria-pressed', String(on));
      b.classList.remove('is-lit');
    });
    toolsWrap.classList.remove('is-combo');
    comboBtns.forEach((c) => { c.classList.remove('is-active'); c.setAttribute('aria-pressed', 'false'); });
    renderInspector(TOOLS[key], 'Inspector técnico · herramienta');
  }
  function selectCombo(key) {
    const combo = COMBOS[key];
    toolBtns.forEach((b) => {
      b.classList.remove('is-selected');
      b.setAttribute('aria-pressed', 'false');
      b.classList.toggle('is-lit', combo.tools.includes(b.dataset.tool));
    });
    toolsWrap.classList.add('is-combo');
    comboBtns.forEach((c) => {
      const on = c.dataset.combo === key;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', String(on));
    });
    renderInspector(combo, `Inspector técnico · ${combo.tools.length} herramientas combinadas`);
  }
  toolBtns.forEach((b) => b.addEventListener('click', () => selectTool(b.dataset.tool)));
  comboBtns.forEach((c) => c.addEventListener('click', () => selectCombo(c.dataset.combo)));
  let arsenalSeen = false;
  onOpenHooks.push((i) => {
    if (i === 2 && !arsenalSeen) { arsenalSeen = true; selectTool('ai'); }
  });

  /* =========================================================
     6. MISIONES
     ========================================================= */
  const MISSIONS = [
    {
      id: 'marca', rank: 'S', tool: 'Illustrator', filter: 'illustrator',
      title: 'Marca personal: Victoria Arcaya (VA★)', img: 'assets/marca-victoria.jpg',
      alt: 'Sistema de marca VA con estrella rosa, paleta negra, rosa y blanca y tarjetas de presentación',
      palette: ['#1D1D1B', '#F4A8CA', '#FFFFFF'],
      concepto: ['Una firma que suene a mí: las iniciales VA en una serif editorial cursiva, con una estrella que marca el punto de energía de la composición.', 'La paleta es corta a propósito: negro tinta, rosa y blanco, para que funcione igual en papel, en pantalla y en una sola tinta.'],
      proceso: ['Bocetos a mano de más de veinte variantes de monograma.', 'Vectorización en Illustrator y ajuste óptico del espacio entre letras.', 'Pruebas a tamaño favicon, sello y tarjeta para revisar legibilidad.'],
      entregables: ['Monograma principal y versión reducida', 'Paleta cromática con códigos HEX', 'Tarjeta de presentación y firma de correo', 'Plantillas para redes sociales'],
    },
    {
      id: 'oceano', rank: 'S', tool: 'Photoshop', filter: 'photoshop',
      title: 'Océano de historias: fotomontaje surrealista', img: 'assets/composicion-oceano.jpg',
      alt: 'Fotomontaje nocturno: un libro abierto flota sobre olas bajo una luna, con peces naranjas en el cielo',
      palette: ['#0B1F44', '#143D7A', '#00B4D8', '#FFE9A8', '#FF6B00'],
      concepto: ['¿Qué pasaría si las historias de un libro se desbordaran como agua? La pieza convierte la lectura en un océano nocturno donde los peces nadan en el cielo.'],
      proceso: ['Moodboard de escenas nocturnas y referencias surrealistas.', 'Composición por capas: cielo, luna, mar y libro, con máscaras de capa.', 'Unificación de luz y color con capas de ajuste y modos de fusión.'],
      entregables: ['Pieza final en alta resolución para impresión', 'Versión recortada para redes sociales', 'Archivo PSD organizado por grupos'],
    },
    {
      id: 'ruido', rank: 'A', tool: 'Photoshop', filter: 'photoshop',
      title: 'Campaña: el ruido excesivo distrae a todos', img: 'assets/afiche-ruido.jpg',
      alt: 'Afiche amarillo y negro con ondas concéntricas, onomatopeyas caóticas y una cabeza en el centro',
      palette: ['#FFD60A', '#1D1D1B', '#E63946', '#FFFFFF'],
      concepto: ['Un afiche de conciencia ciudadana: el ruido se dibuja como ondas y palabras que invaden la cabeza de una persona hasta no dejarla pensar.', 'El amarillo y el negro vienen de la señalética de advertencia, para que el mensaje se lea desde lejos.'],
      proceso: ['Lluvia de ideas de onomatopeyas reales del barrio y el salón de clase.', 'Composición radial que lleva la mirada al centro.', 'Jerarquía tipográfica en tres niveles para el titular.'],
      entregables: ['Afiche 50 × 70 cm', 'Adaptación para stories', 'Versión en blanco y negro para fotocopia'],
    },
    {
      id: 'triptico', rank: 'A', tool: 'Illustrator', filter: 'illustrator',
      title: 'Tríptico vectorial: 3D, dispersión y halftone', img: 'assets/triptico-vectorial.jpg',
      alt: 'Tres paneles: cubos isométricos naranjas, una esfera cian que se dispersa en partículas y un degradado de puntos de semitono',
      palette: ['#15438C', '#FFD60A', '#FF6B00', '#00B4D8', '#F4A8CA'],
      concepto: ['Un ejercicio para dominar tres efectos de Illustrator y presentarlos como una sola pieza: volumen, movimiento y textura.'],
      proceso: ['Panel 1: cubos isométricos con efecto 3D y extrusión.', 'Panel 2: dispersión de partículas a partir de una forma base.', 'Panel 3: trama halftone construida con mezclas y efectos de pixelado.'],
      entregables: ['Tríptico en formato vertical', 'Cada panel como pieza independiente', 'Archivo vectorial editable'],
    },
    {
      id: 'boton', rank: 'B', tool: 'Adobe Animate CC', filter: 'animate',
      title: 'Botón interactivo animado (HTML5 Canvas 4K)', canvas: true,
      alt: 'Botón animado con espiral que reacciona al pasar el cursor y al hacer clic',
      palette: ['#FF6B00', '#FFD60A', '#15438C', '#FFFFFF'],
      concepto: ['Un botón que se siente vivo: la espiral gira en reposo, se ilumina al pasar el cursor y libera una onda de chakra al hacer clic.', 'Prueba la simulación aquí al lado: pasa el cursor o toca el botón.'],
      proceso: ['Estados del botón dibujados en Animate: reposo, encima, presionado.', 'Interpolaciones clásicas para la espiral y el pulso.', 'Exportación a HTML5 Canvas a resolución 4K para pantallas de alta densidad.'],
      entregables: ['Botón publicado en HTML5 Canvas', 'Archivo .fla con línea de tiempo', 'Guía de estados para desarrollo'],
    },
  ];

  const FALLBACK = (title) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#15438C"/><circle cx="200" cy="220" r="90" fill="none" stroke="#FFD60A" stroke-width="10"/><text x="200" y="420" text-anchor="middle" font-family="Georgia" font-style="italic" font-size="22" fill="#fff">${title.replace(/[<&]/g, '')}</text></svg>`
  );

  // Dibujo del botón animado (miniatura y modal)
  function drawChakraButton(ctx, size, t, st) {
    const c = size / 2;
    ctx.clearRect(0, 0, size, size);
    const bg = ctx.createLinearGradient(0, 0, size, size);
    bg.addColorStop(0, '#0B1F44'); bg.addColorStop(1, '#2168C4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    // ondas del clic
    st.rings = st.rings.filter((r) => t - r < 1.2);
    for (const r0 of st.rings) {
      const p = (t - r0) / 1.2;
      ctx.strokeStyle = `rgba(255,214,10,${1 - p})`;
      ctx.lineWidth = size * 0.02 * (1 - p);
      ctx.beginPath(); ctx.arc(c, c, size * (0.22 + p * 0.3), 0, Math.PI * 2); ctx.stroke();
    }
    const hover = st.hover;
    const pressed = st.down ? 0.94 : 1;
    const pulse = 1 + Math.sin(t * 3) * 0.02 + hover * 0.06;
    const R = size * 0.22 * pulse * pressed;
    const glow = ctx.createRadialGradient(c, c, R * 0.6, c, c, R * 1.8);
    glow.addColorStop(0, `rgba(255,150,40,${0.45 + hover * 0.35})`);
    glow.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(c, c, R * 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FF6B00';
    ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = size * 0.012; ctx.strokeStyle = '#1D1D1B'; ctx.stroke();
    // espiral
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(t * (1.2 + hover * 3));
    ctx.strokeStyle = '#FFD60A';
    ctx.lineWidth = size * 0.018;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 5; a += 0.08) {
      const rr = (a / (Math.PI * 5)) * R * 0.78;
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      a === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
    // partículas
    st.parts = st.parts.filter((p) => t - p.t0 < 1);
    for (const p of st.parts) {
      const k = (t - p.t0);
      const d = R + k * size * 0.35;
      ctx.fillStyle = `rgba(255,255,255,${1 - k})`;
      ctx.beginPath(); ctx.arc(c + Math.cos(p.a) * d, c + Math.sin(p.a) * d, size * 0.008 * (1 - k) + 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.font = `700 ${Math.round(size * 0.05)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(st.label, c, size * 0.86);
  }
  function burst(st, t) {
    st.rings.push(t);
    for (let i = 0; i < 28; i++) st.parts.push({ a: (i / 28) * Math.PI * 2 + Math.random() * 0.2, t0: t });
  }

  const gallery = $('#gallery');
  let thumbLoop = 0;
  const thumbState = { hover: 0, down: false, rings: [], parts: [], label: 'CLIC', canvas: null };

  MISSIONS.forEach((m) => {
    const li = document.createElement('li');
    li.className = 'mission';
    li.dataset.filter = m.filter;
    li.innerHTML = `
      <button class="mission__card" type="button" aria-haspopup="dialog">
        <span class="mission__thumb">
          <span class="mission__rank" data-rank="${m.rank}">Rango ${m.rank}</span>
        </span>
        <span class="mission__meta">
          <span class="mission__title"></span>
          <span class="mission__tool">${m.tool}</span>
        </span>
      </button>`;
    $('.mission__title', li).textContent = m.title;
    const thumb = $('.mission__thumb', li);
    if (m.canvas) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 600;
      cv.setAttribute('role', 'img');
      cv.setAttribute('aria-label', m.alt);
      thumb.prepend(cv);
      thumbState.canvas = cv;
    } else {
      const img = new Image();
      img.src = m.img;
      img.alt = m.alt;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.onerror = () => { img.onerror = null; img.src = FALLBACK(m.title); };
      thumb.prepend(img);
    }
    const card = $('.mission__card', li);
    card.addEventListener('click', () => openCase(m, card));
    addTilt(card);
    gallery.appendChild(li);
  });

  function runThumb() {
    cancelAnimationFrame(thumbLoop);
    const cv = thumbState.canvas;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const loop = (now) => {
      drawChakraButton(ctx, cv.width, now / 1000, thumbState);
      if (current === 3 && !reducedMotion.matches && !document.hidden) thumbLoop = requestAnimationFrame(loop);
    };
    thumbLoop = requestAnimationFrame(loop);
  }
  onOpenHooks.push((i) => { if (i === 3) runThumb(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && current === 3) runThumb(); });
  runThumb();

  function addTilt(card) {
    card.addEventListener('pointermove', (e) => {
      if (!finePointer.matches || reducedMotion.matches) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.classList.add('is-tilting');
      card.style.setProperty('--ry', `${px * 12}deg`);
      card.style.setProperty('--rx', `${-py * 12}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('is-tilting');
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--rx', '0deg');
    });
  }

  // Filtros
  const filterBtns = $$('[data-filter]');
  filterBtns.forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.filter;
    filterBtns.forEach((x) => {
      const on = x === b;
      x.classList.toggle('is-active', on);
      x.setAttribute('aria-pressed', String(on));
    });
    let visible = 0;
    $$('.mission', gallery).forEach((li) => {
      const show = f === 'all' || li.dataset.filter === f;
      li.hidden = !show;
      if (show) visible++;
    });
    $('#galleryEmpty').hidden = visible > 0;
  }));

  /* ---------- Modal de caso de estudio ---------- */
  const modal = $('#caseModal');
  const tabs = $$('[role="tab"]', modal);
  const panels = { concepto: $('#panel-concepto'), proceso: $('#panel-proceso'), entregables: $('#panel-entregables') };
  let lastTrigger = null;
  let modalLoop = 0;
  const modalState = { hover: 0, hoverTarget: 0, down: false, rings: [], parts: [], label: 'PASA EL CURSOR O TOCA' };

  function selectTab(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', (e) => {
      let n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = tabs.length - 1;
      if (n !== null) { e.preventDefault(); selectTab(tabs[n], true); }
    });
  });

  const para = (arr) => arr.map((p) => Object.assign(document.createElement('p'), { textContent: p }));
  const list = (arr) => {
    const ul = document.createElement('ul');
    arr.forEach((x) => ul.appendChild(Object.assign(document.createElement('li'), { textContent: x })));
    return ul;
  };

  function openCase(m, trigger) {
    lastTrigger = trigger;
    $('#caseRank').textContent = `Rango ${m.rank} · ${m.tool}`;
    $('#caseTitle').textContent = m.title;
    panels.concepto.replaceChildren(...para(m.concepto));
    panels.proceso.replaceChildren(list(m.proceso));
    panels.entregables.replaceChildren(list(m.entregables));
    selectTab(tabs[0]);

    const media = $('#caseMedia');
    cancelAnimationFrame(modalLoop);
    if (m.canvas) {
      const cv = document.createElement('canvas');
      const px = Math.min(2160, Math.round(720 * Math.min(window.devicePixelRatio || 1, 3)));
      cv.width = cv.height = px;
      cv.setAttribute('role', 'button');
      cv.setAttribute('tabindex', '0');
      cv.setAttribute('aria-label', 'Simulación del botón animado. Pulsa Enter o haz clic para activarlo.');
      media.replaceChildren(cv);
      bindSimulation(cv);
    } else {
      const img = new Image();
      img.src = m.img;
      img.alt = m.alt;
      img.onerror = () => { img.onerror = null; img.src = FALLBACK(m.title); };
      media.replaceChildren(img);
    }

    const pal = $('#casePalette');
    pal.replaceChildren(...m.palette.map((hex) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.style.background = hex;
      b.setAttribute('aria-label', `Copiar color ${hex}`);
      b.innerHTML = `<span>${hex}</span>`;
      b.addEventListener('click', async () => toast((await copyText(hex)) ? `Color ${hex} copiado` : `No se pudo copiar. El color es ${hex}`));
      return b;
    }));

    modal.showModal();
    $('#caseClose').focus();
  }

  function bindSimulation(cv) {
    const ctx = cv.getContext('2d');
    const st = modalState;
    st.rings = []; st.parts = []; st.hover = 0; st.hoverTarget = 0; st.down = false;
    st.label = finePointer.matches ? 'PASA EL CURSOR Y HAZ CLIC' : 'TOCA EL BOTÓN';
    const inside = (e) => {
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      return Math.hypot(x, y) < 0.26;
    };
    cv.addEventListener('pointermove', (e) => { st.hoverTarget = inside(e) ? 1 : 0; cv.style.cursor = st.hoverTarget ? 'pointer' : 'default'; });
    cv.addEventListener('pointerleave', () => { st.hoverTarget = 0; st.down = false; });
    cv.addEventListener('pointerdown', (e) => { if (inside(e)) { st.down = true; st.hoverTarget = 1; } });
    cv.addEventListener('pointerup', (e) => {
      if (st.down && inside(e)) { burst(st, performance.now() / 1000); st.label = '¡JUTSU ACTIVADO!'; }
      st.down = false;
      if (e.pointerType !== 'mouse') st.hoverTarget = 0;
    });
    cv.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); burst(st, performance.now() / 1000); st.label = '¡JUTSU ACTIVADO!'; }
    });
    cv.addEventListener('focus', () => { st.hoverTarget = 1; });
    cv.addEventListener('blur', () => { st.hoverTarget = 0; });
    const loop = (now) => {
      st.hover += (st.hoverTarget - st.hover) * 0.12;
      drawChakraButton(ctx, cv.width, now / 1000, st);
      if (modal.open) modalLoop = requestAnimationFrame(loop);
    };
    modalLoop = requestAnimationFrame(loop);
  }

  $('#caseClose').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });
  modal.addEventListener('close', () => {
    cancelAnimationFrame(modalLoop);
    lastTrigger?.focus({ preventScroll: true });
  });

  /* =========================================================
     7. CONTACTO
     ========================================================= */
  $('#copyEmail').addEventListener('click', async () => {
    toast((await copyText(EMAIL)) ? 'Correo copiado' : `No se pudo copiar. El correo es ${EMAIL}`);
  });
  $('#printBtn').addEventListener('click', () => window.print());

  const form = $('#contractForm');
  const formError = $('#formError');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const nombre = String(data.get('nombre') || '').trim();
    const correo = String(data.get('correo') || '').trim();
    const tipo = String(data.get('tipo') || '');
    const mensaje = String(data.get('mensaje') || '').trim();
    const missing = [];
    if (!nombre) missing.push('tu nombre');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) missing.push('un correo válido');
    if (!mensaje) missing.push('los detalles de la misión');
    if (missing.length) {
      const lista = missing.length > 1 ? `${missing.slice(0, -1).join(', ')} y ${missing.at(-1)}` : missing[0];
      formError.textContent = `Falta ${lista} para firmar el contrato.`;
      formError.hidden = false;
      const first = !nombre ? form.nombre : !correo || missing.includes('un correo válido') ? form.correo : form.mensaje;
      first.focus();
      return;
    }
    formError.hidden = true;
    const subject = `Misión: ${tipo} · ${nombre}`;
    const body = `Hola Victoria,\n\n${mensaje}\n\n— ${nombre}\n${correo}`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    toast('Abriendo tu correo con el contrato listo');
  });

  /* =========================================================
     INICIO
     ========================================================= */
  let saved = 'uzumaki';
  try { saved = localStorage.getItem('va-theme') || 'uzumaki'; } catch { /* nada */ }
  setTheme(['uzumaki', 'rasengan', 'jonin'].includes(saved) ? saved : 'uzumaki');

  const fromHash = /^#folder-([0-4])$/.exec(location.hash);
  openFolder(fromHash ? Number(fromHash[1]) : 0, { scroll: false });

  window.addEventListener('beforeprint', () => $$('.folder__body').forEach((b) => { b.inert = false; b.removeAttribute('aria-hidden'); }));
  window.addEventListener('afterprint', () => openFolder(current, { scroll: false }));
})();
