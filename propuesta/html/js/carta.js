/* ==========================================================================
   Bicicletería Laprida · Carta de estilos e inspiración visual
   carta.js — navegación de la página (riel, índice, progreso), aparición de
   bloques y las demostraciones interactivas: filtros del laboratorio, paleta,
   tipografía variable, configurador, buscador de bicis y movimiento.
   Sin dependencias. Todo funciona también sin animaciones.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document.documentElement;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var params = new URLSearchParams(location.search);
  var staticMode = params.has('static'); // exportación de imágenes: todo visible y quieto
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduced = function () { return mqReduce.matches || doc.classList.contains('cx-rm'); };
  var fmt = function (n) { return '$ ' + Math.round(n).toLocaleString('es-AR'); };

  if (staticMode) doc.classList.add('cx-static', 'cx-rm');

  /* ---------- Aviso breve ---------- */
  var toast = $('[data-cx-toast]');
  var toastTx = $('[data-cx-toast-tx]');
  var toastTimer;
  function say(text) {
    if (!toast) return;
    toastTx.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2600);
  }

  /* ---------- Capítulos: riel, índice, etiqueta y progreso ---------- */
  var sections = $$('main > section[data-n]');
  var rail = $('[data-cx-rail]');
  var tocList = $('[data-cx-toc-list]');
  var numEl = $('[data-cx-num]');
  var titleEl = $('[data-cx-title]');
  var topbar = $('.topbar');
  var progress = $('.progress span');

  if (rail) {
    sections.forEach(function (s) {
      var a = document.createElement('a');
      a.href = '#' + s.id;
      a.dataset.id = s.id;
      a.setAttribute('aria-label', s.dataset.n + ' · ' + s.dataset.t);
      a.innerHTML = '<span class="t">' + s.dataset.t + '</span>' + s.dataset.n;
      rail.appendChild(a);
    });
  }

  if (tocList) {
    var lastAct = '';
    sections.forEach(function (s) {
      if (s.dataset.m !== lastAct) {
        lastAct = s.dataset.m;
        var h = document.createElement('p');
        h.className = 'toc-act';
        h.textContent = lastAct;
        tocList.appendChild(h);
      }
      var a = document.createElement('a');
      a.className = 'toc-item';
      a.href = '#' + s.id;
      a.dataset.id = s.id;
      var lead = $('.lead, .cx-lead-lg', s);
      var desc = lead ? lead.textContent.trim() : '';
      if (desc.length > 92) desc = desc.slice(0, desc.lastIndexOf(' ', 90)) + '…';
      a.innerHTML = '<span class="n">' + s.dataset.n + '</span><span class="t">' + s.dataset.t + '</span><span class="d"></span>';
      a.querySelector('.d').textContent = desc;
      tocList.appendChild(a);
    });
    var back = document.createElement('p');
    back.className = 'toc-act';
    back.textContent = 'Propuesta';
    tocList.appendChild(back);
    var ret = document.createElement('a');
    ret.className = 'toc-item';
    ret.href = 'index.html#carta-de-estilos';
    ret.innerHTML = '<span class="n">←</span><span class="t">Volver a la propuesta</span><span class="d">Capítulo 22 dentro de la presentación completa</span>';
    tocList.appendChild(ret);
  }

  var current = null;
  function setCurrent(sec) {
    if (!sec || sec === current) return;
    current = sec;
    if (numEl) numEl.textContent = sec.dataset.n;
    if (titleEl) titleEl.textContent = sec.dataset.t;
    $$('[data-id]', rail).concat($$('[data-id]', tocList)).forEach(function (a) {
      var on = a.dataset.id === sec.id;
      a.classList.toggle('is-current', on);
      if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
  }

  function onScroll() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    if (topbar) topbar.classList.toggle('is-scrolled', y > 24);
    // Capítulo actual: el último cuyo borde superior pasó el 35 % de la ventana.
    var line = window.innerHeight * 0.35;
    var pick = sections[0];
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= line) pick = sections[i];
    }
    setCurrent(pick);
    // Riel claro u oscuro según el fondo que tiene detrás (a media altura).
    var mid = window.innerHeight / 2;
    var under = sections.filter(function (s) { var r = s.getBoundingClientRect(); return r.top <= mid && r.bottom >= mid; })[0];
    document.body.classList.toggle('cx-on-light', !!under && (under.classList.contains('on-light') || under.classList.contains('on-paper')));
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; onScroll(); });
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Índice (diálogo) ---------- */
  var toc = $('#cx-toc');
  var tocBtn = $('[data-cx-toc]');
  var lastFocus = null;
  function openToc() {
    if (!toc) return;
    lastFocus = document.activeElement;
    toc.hidden = false;
    requestAnimationFrame(function () { toc.classList.add('is-open'); });
    tocBtn && tocBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    var cur = $('.toc-item.is-current', toc) || $('.toc-item', toc);
    setTimeout(function () { (cur || $('[data-cx-toc-close]', toc)).focus(); }, 30);
  }
  function closeToc(keepFocus) {
    if (!toc || toc.hidden) return;
    toc.classList.remove('is-open');
    tocBtn && tocBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    setTimeout(function () { toc.hidden = true; }, reduced() ? 0 : 340);
    if (!keepFocus && lastFocus) lastFocus.focus();
  }
  if (tocBtn) { tocBtn.setAttribute('aria-expanded', 'false'); tocBtn.addEventListener('click', openToc); }
  if (toc) {
    $('[data-cx-toc-close]', toc).addEventListener('click', function () { closeToc(); });
    toc.addEventListener('click', function (e) {
      var a = e.target.closest('a.toc-item');
      if (!a) return;
      if (a.getAttribute('href').charAt(0) === '#') {
        closeToc(true);
        var target = document.getElementById(a.dataset.id);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' });
          history.replaceState(null, '', '#' + a.dataset.id);
          var h = $('h1, h2', target);
          if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
        }
      }
    });
    toc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeToc(); return; }
      if (e.key !== 'Tab') return;
      var f = $$('a, button', toc).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ---------- Aparición de bloques ---------- */
  var reveal = $$('.cx-r');
  if (staticMode || !('IntersectionObserver' in window)) {
    reveal.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveal.forEach(function (el) { io.observe(el); });
    // Al llegar por un ancla, lo que ya está en pantalla aparece sin esperar.
    window.addEventListener('beforeprint', function () { reveal.forEach(function (el) { el.classList.add('is-in'); }); });
  }

  /* ---------- Paralaje suave de la portada (solo puntero fino) ---------- */
  var stage = $('[data-cx-parallax]');
  if (stage && !staticMode && window.matchMedia('(pointer: fine)').matches) {
    var floats = $$('[data-depth]', stage);
    var raf = 0, px = 0, py = 0;
    stage.closest('section').addEventListener('pointermove', function (e) {
      if (reduced()) return;
      var r = stage.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width - 0.5;
      py = (e.clientY - r.top) / r.height - 0.5;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        floats.forEach(function (f) {
          var d = parseFloat(f.dataset.depth) || 0;
          f.style.transform = 'translate3d(' + (px * d).toFixed(1) + 'px,' + (py * d).toFixed(1) + 'px,0)';
        });
      });
    });
    stage.closest('section').addEventListener('pointerleave', function () {
      floats.forEach(function (f) { f.style.transform = ''; });
    });
  }

  /* ---------- Laboratorio: filtros ---------- */
  var filters = $('[data-cx-filters]');
  if (filters) {
    var refs = $$('[data-cx-refs] .cx-ref');
    var count = $('[data-cx-count]');
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('[data-f]');
      if (!b) return;
      $$('[data-f]', filters).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      var f = b.dataset.f, n = 0;
      refs.forEach(function (r) {
        var show = f === 'all' || r.dataset.cat === f;
        r.hidden = !show;
        if (show) { n++; r.classList.add('is-in'); }
      });
      if (count) count.textContent = n === 1 ? '1 referencia visible' : n + ' referencias visibles';
    });
  }

  /* ---------- Paleta: copiar el color ---------- */
  var pal = $('[data-cx-pal]');
  if (pal) {
    pal.addEventListener('click', function (e) {
      var sw = e.target.closest('[data-hex]');
      if (!sw) return;
      var hex = sw.dataset.hex;
      var done = function () {
        sw.classList.add('is-copied');
        say('Color ' + hex + ' copiado');
        setTimeout(function () { sw.classList.remove('is-copied'); }, 1200);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(hex).then(done, function () { say('Color ' + hex); });
      else say('Color ' + hex);
    });
  }

  /* ---------- Tipografía variable ---------- */
  var typeDemo = $('[data-cx-type]');
  $$('[data-cx-axis]').forEach(function (input) {
    var out = $('[data-cx-out="' + input.dataset.cxAxis + '"]');
    var apply = function () {
      var v = input.value;
      if (input.dataset.cxAxis === 'w') { typeDemo.style.setProperty('--w', v); out.textContent = v; }
      else { typeDemo.style.setProperty('--s', v + '%'); out.textContent = v + ' %'; }
    };
    input.addEventListener('input', apply);
    apply();
  });

  /* ---------- Armá tu bici: configurador por capas ---------- */
  var cfg = $('[data-cx-cfg]');
  if (cfg) {
    var BASE = 980000;
    var svgNS = 'http://www.w3.org/2000/svg';
    // Rayos de las ruedas, dibujados una sola vez.
    $$('[data-spokes]', cfg).forEach(function (g) {
      for (var i = 0; i < 16; i++) {
        var a = (i / 16) * Math.PI * 2;
        var l = document.createElementNS(svgNS, 'line');
        l.setAttribute('class', 'spk');
        l.setAttribute('x1', (Math.cos(a) * 14).toFixed(1));
        l.setAttribute('y1', (Math.sin(a) * 14).toFixed(1));
        l.setAttribute('x2', (Math.cos(a + 0.32) * 132).toFixed(1));
        l.setAttribute('y2', (Math.sin(a + 0.32) * 132).toFixed(1));
        g.appendChild(l);
      }
    });
    var stageEl = $('[data-cx-stage]', cfg);
    var svgEl = $('.cx-cfg-svg', cfg);
    var totalEl = $('[data-cx-total]', cfg);
    var checksEl = $('[data-cx-checks]', cfg);
    var colorName = $('[data-cx-colorname]', cfg);
    var modeEl = $('[data-cx-mode]', cfg);
    var deep = $('[data-deep]', cfg);
    var ring2 = $('[data-ring2]', cfg);
    var barDrop = $('[data-bar-drop]', cfg);
    var barFlat = $('[data-bar-flat]', cfg);

    var state = function (g) { var b = $('.cx-cfg-opt[data-g="' + g + '"][aria-pressed="true"]', cfg); return b ? { v: b.dataset.v, p: +b.dataset.p } : { v: '', p: 0 }; };
    var check = function (kind, text) { return '<p class="' + kind + '"><svg class="ic" aria-hidden="true"><use href="#i-' + (kind === 'ok' ? 'check' : 'alert') + '"/></svg><span>' + text + '</span></p>'; };

    function render() {
      var tr = state('tr'), rd = state('rd'), mb = state('mb');
      var total = BASE + tr.p + rd.p + mb.p;
      totalEl.textContent = fmt(total);
      $$('circle', deep).forEach(function (c) { c.setAttribute('opacity', rd.v === 'deep' ? '1' : '0'); });
      ring2.setAttribute('opacity', tr.v === '2x' ? '1' : '0');
      barDrop.style.display = mb.v === 'drop' ? '' : 'none';
      barFlat.style.display = mb.v === 'flat' ? '' : 'none';
      var html = check('ok', 'Cuadro talle M: 1 en el local');
      html += tr.v === '2x' ? check('ok', '2 × 12 compatible con el cuadro; suma desviador delantero') : check('ok', '1 × 12 compatible con el cuadro');
      html += mb.v === 'drop' ? check('ok', 'Manubrio curvo: la posición de gravel') : check('ok', 'Manubrio plano: posición más erguida');
      if (rd.v === 'deep') html += check('warn', 'Ruedas de perfil alto: el taller confirma el paso de cubiertas anchas');
      if (rd.v === 'deep' && tr.v === '2x') html += check('warn', 'Entrega estimada en 7 días hábiles: ruedas a pedido');
      checksEl.innerHTML = html;
    }

    cfg.addEventListener('click', function (e) {
      var opt = e.target.closest('.cx-cfg-opt');
      if (opt) {
        $$('.cx-cfg-opt[data-g="' + opt.dataset.g + '"]', cfg).forEach(function (b) { b.setAttribute('aria-pressed', String(b === opt)); });
        render();
        return;
      }
      var col = e.target.closest('[data-cx-color]');
      if (col) {
        $$('[data-cx-color]', cfg).forEach(function (b) { b.setAttribute('aria-pressed', String(b === col)); });
        svgEl.style.setProperty('--frame', col.dataset.cxColor);
        colorName.textContent = col.dataset.name;
        return;
      }
      var ex = e.target.closest('[data-cx-explode]');
      if (ex) {
        var on = ex.getAttribute('aria-pressed') !== 'true';
        ex.setAttribute('aria-pressed', String(on));
        stageEl.classList.toggle('is-exploded', on);
        modeEl.textContent = on ? 'Vista por capas' : 'Nivel 2 · capas 2D';
        return;
      }
      var act = e.target.closest('[data-cx-act]');
      if (act) say(act.dataset.cxAct);
    });
    var first = $('[data-cx-color][aria-pressed="true"]', cfg);
    if (first) svgEl.style.setProperty('--frame', first.dataset.cxColor);
    render();
  }

  /* ---------- Compra inteligente: buscador por uso y altura ---------- */
  var finder = $('[data-cx-finder]');
  if (finder) {
    var USES = {
      montana: {
        label: 'tierra y caminos',
        why: 'una rodado 29 con suspensión delantera: estable en ripio y cómoda en salidas largas.',
        items: [
          { img: 'pr-xtrada6', name: 'Polygon Xtrada 6 · R29', stock: '3 en el local', price: 1390000 },
          { img: 'pr-venzo', name: 'Venzo · MTB', stock: 'Disponible', price: 890000 }
        ]
      },
      ciudad: {
        label: 'ciudad y paseo',
        why: 'posición erguida, guardabarros y portaequipaje: cómoda para ir y venir todos los días.',
        items: [
          { img: 'cat-urbana', name: 'Urbana rodado 28', stock: '2 en el local', price: 520000 },
          { img: 'cat-ebike', name: 'Bici eléctrica urbana', stock: 'A pedido', price: 2450000 }
        ]
      },
      entreno: {
        label: 'entrenar o competir',
        why: 'cuadro liviano y más cambios: cada gramo y cada pedalada cuentan.',
        items: [
          { img: 'pr-leopard', name: 'Twitter Leopard Pro · R29 carbono', stock: 'M · 1 en el local', price: 3200000 },
          { img: 'pr-xtrada7', name: 'Polygon Xtrada 7 · R29', stock: 'Últimas 2', price: 1690000 }
        ]
      },
      chicos: {
        label: 'chicos',
        why: 'el rodado se elige por la altura: que apoyen los pies en el piso y frenen con comodidad.',
        items: [
          { img: 'cat-infantil', name: 'Infantil rodado 20', stock: '2 en el local', price: 310000 },
          { img: 'pr-viking', name: 'Viking X · Tuff 25', stock: 'Disponible', price: 640000 }
        ]
      }
    };
    var altIn = $('[data-cx-alt]', finder);
    var altOut = $('[data-cx-alt-out]', finder);
    var sizeEl = $('[data-cx-size]', finder);
    var sizeTx = $('[data-cx-size-tx]', finder);
    var whyEl = $('[data-cx-why]', finder);
    var recoEl = $('[data-cx-reco]', finder);
    var p3 = $('[data-p3]', finder);
    var use = ($('[data-use][aria-pressed="true"]', finder) || {}).dataset;
    use = use ? use.use : 'montana';

    var m = function (cm) { return (cm / 100).toFixed(2).replace('.', ',') + ' m'; };
    function size(cm, kids) {
      if (kids) {
        if (cm < 120) return ['R16', 'Rodado sugerido para ' + m(cm) + '.'];
        if (cm < 135) return ['R20', 'Rodado sugerido para ' + m(cm) + '.'];
        if (cm < 150) return ['R24', 'Rodado sugerido para ' + m(cm) + '.'];
        return ['XS', 'Con ' + m(cm) + ' ya puede andar en una bici de adulto talle XS.'];
      }
      if (cm < 140) return ['XS', 'Con ' + m(cm) + ', conviene mirar también las bicis para chicos.'];
      var t = cm < 155 ? 'XS' : cm < 165 ? 'S' : cm < 176 ? 'M' : cm < 186 ? 'L' : 'XL';
      return [t, 'Talle de cuadro sugerido para ' + m(cm) + '.'];
    }
    function renderFinder() {
      var cm = +altIn.value;
      var d = USES[use];
      altOut.textContent = m(cm);
      var s = size(cm, use === 'chicos');
      sizeEl.textContent = s[0];
      sizeTx.textContent = s[1] + ' Confirmalo probándola en el local.';
      whyEl.innerHTML = 'Para <b>' + d.label + '</b>, ' + d.why;
      recoEl.innerHTML = d.items.map(function (it) {
        return '<article><span class="im"><img src="assets/img/' + it.img + '.webp" alt=""></span><b>' + it.name + '</b><span>' + it.stock + '</span><em>' + fmt(it.price) + '</em></article>';
      }).join('');
    }
    finder.addEventListener('click', function (e) {
      var b = e.target.closest('[data-use]');
      if (!b) return;
      $$('[data-use]', finder).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      use = b.dataset.use;
      if (use === 'chicos' && +altIn.value > 150) altIn.value = 128;
      if (use !== 'chicos' && +altIn.value < 140) altIn.value = 172;
      renderFinder();
    });
    altIn.addEventListener('input', function () { if (p3) p3.classList.add('on'); renderFinder(); });
    renderFinder();
  }

  /* ---------- Movimiento: demostraciones ---------- */
  var addBtn = $('[data-cx-addcart]');
  var bag = $('[data-cx-bag]');
  var bagN = $('[data-cx-bag-n]');
  if (addBtn) {
    var busy = false;
    addBtn.addEventListener('click', function () {
      if (busy) return;
      busy = true;
      addBtn.classList.add('done');
      bagN.textContent = String(+bagN.textContent + 1);
      bag.classList.remove('bump'); void bag.offsetWidth; bag.classList.add('bump');
      setTimeout(function () { addBtn.classList.remove('done'); busy = false; }, reduced() ? 900 : 1400);
    });
  }

  var skel = $('[data-cx-skel]');
  var pay = $('[data-cx-pay]');
  var payT = $('[data-cx-pay-t]');
  var payS = $('[data-cx-pay-s]');
  var runners = $$('[data-cx-run]');
  var timers = {};
  var demos = {
    skel: function () {
      if (!skel) return;
      skel.classList.remove('loaded');
      clearTimeout(timers.skel);
      timers.skel = setTimeout(function () { skel.classList.add('loaded'); }, reduced() ? 300 : 1500);
    },
    pay: function () {
      if (!pay) return;
      pay.classList.remove('ok');
      payT.textContent = 'Esperando la confirmación del pago';
      payS.textContent = 'Tu producto está reservado';
      clearTimeout(timers.pay);
      timers.pay = setTimeout(function () {
        pay.classList.add('ok');
        payT.textContent = 'Pago aprobado';
        payS.textContent = 'Pedido #L-10482 confirmado';
      }, reduced() ? 400 : 2200);
    },
    run: function () {
      runners.forEach(function (r) { r.classList.remove('go'); });
      void document.body.offsetWidth;
      runners.forEach(function (r) { r.classList.add('go'); });
    }
  };
  $$('[data-cx-play]').forEach(function (b) {
    b.addEventListener('click', function () { demos[b.dataset.cxPlay](); });
  });
  // Cada demostración arranca sola la primera vez que entra en pantalla.
  if (staticMode) {
    if (skel) skel.classList.add('loaded');
    if (pay) { pay.classList.add('ok'); payT.textContent = 'Pago aprobado'; payS.textContent = 'Pedido #L-10482 confirmado'; }
  } else if ('IntersectionObserver' in window) {
    var dio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var k = en.target.dataset.cxDemoKey;
        if (demos[k]) demos[k]();
        dio.unobserve(en.target);
      });
    }, { threshold: 0.5 });
    if (skel) { skel.dataset.cxDemoKey = 'skel'; dio.observe(skel); }
    if (pay) { pay.dataset.cxDemoKey = 'pay'; dio.observe(pay); }
    if (runners[0]) { runners[0].dataset.cxDemoKey = 'run'; dio.observe(runners[0]); }
  }

  /* ---------- Interruptor de movimiento reducido ---------- */
  var rmBtn = $('[data-cx-rm]');
  if (rmBtn) {
    var KEY = 'laprida-carta-rm';
    var stored = null;
    try { stored = localStorage.getItem(KEY); } catch (err) { /* sin almacenamiento */ }
    var setRm = function (on, announce) {
      doc.classList.toggle('cx-rm', on);
      rmBtn.setAttribute('aria-pressed', String(on));
      if (on) reveal.forEach(function (el) { el.classList.add('is-in'); });
      if (announce) say(on ? 'Movimiento reducido activado en esta página' : 'Movimiento completo activado');
    };
    if (stored === '1' || mqReduce.matches || staticMode) setRm(true, false);
    rmBtn.addEventListener('click', function () {
      var on = rmBtn.getAttribute('aria-pressed') !== 'true';
      setRm(on, true);
      try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (err) { /* sin almacenamiento */ }
    });
  }

  /* ---------- Atajos de teclado ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if ((e.key === 'i' || e.key === 'I') && toc && toc.hidden) { e.preventDefault(); openToc(); }
  });
})();
