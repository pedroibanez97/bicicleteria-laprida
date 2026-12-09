/* ==========================================================================
   Bicicletería Laprida · Propuesta — navegación
   - Modo presentación (html.deck): una diapositiva por vez; teclado, rueda,
     gestos, índice, hash y barra de progreso.
   - Modo documento (móvil / tablet vertical): scroll natural con revelado.
   - Modo PDF (?pdf o al imprimir): todas las diapositivas a 1280 × 720.
   Sin dependencias externas.
   ========================================================================== */
(function () {
  'use strict';

  var d = document.documentElement;
  var body = document.body;
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var total = slides.length;
  if (!total) return;

  var DECK_QUERY = '(min-width: 1000px) and (min-height: 560px) and (min-aspect-ratio: 5/4)';
  var mq = window.matchMedia ? window.matchMedia(DECK_QUERY) : null;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var idx = 0;
  var wheelLock = false;
  var wheelAcc = 0;
  var lastFocus = null;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var isDeck = function () { return d.classList.contains('deck'); };
  var isPdf = function () { return d.classList.contains('is-pdf'); };

  var ui = {
    current: $('.pager [data-current]'),
    total: $('.pager [data-total]'),
    prev: $('[data-prev]'),
    next: $('[data-next]'),
    chNum: $('[data-chapter-num]'),
    chTitle: $('[data-chapter-title]'),
    progress: $('.progress span'),
    toc: $('#toc'),
    tocList: $('[data-toc-list]')
  };

  /* ---------- Folios e índice, generados desde los atributos de cada slide ---------- */
  slides.forEach(function (s, i) {
    var f = $('.folio', s);
    var ch = s.getAttribute('data-chapter');
    if (f) {
      f.textContent = (ch && ch !== '—' ? ch + ' · ' : '') + s.getAttribute('data-title') + '   ' + pad(i + 1) + ' / ' + pad(total);
    }
  });
  if (ui.total) ui.total.textContent = pad(total);

  if (ui.tocList) {
    var act = null;
    var frag = document.createDocumentFragment();
    slides.forEach(function (s, i) {
      var a = s.getAttribute('data-act');
      if (a !== act) {
        act = a;
        var h = document.createElement('p');
        h.className = 'toc-act';
        h.textContent = a;
        frag.appendChild(h);
      }
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'toc-item';
      b.setAttribute('data-goto', s.id);
      var ch = s.getAttribute('data-chapter');
      b.innerHTML = '<span class="n"></span><span class="t"></span><span class="d"></span>';
      b.querySelector('.n').textContent = ch && ch !== '—' ? ch : 'A';
      b.querySelector('.t').textContent = s.getAttribute('data-title');
      b.querySelector('.d').textContent = s.getAttribute('data-desc') || '';
      frag.appendChild(b);
    });
    ui.tocList.appendChild(frag);
  }

  /* ---------- Videos: se cargan solo cuando se ven ---------- */
  function loadVideo(v) {
    if (!v.getAttribute('src') && v.dataset.src) {
      v.src = v.dataset.src;
      v.load();
    }
  }
  function playIn(slide) {
    if (reduceMotion || isPdf()) return;
    $$('video', slide).forEach(function (v) {
      loadVideo(v);
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    });
  }
  function pauseIn(slide) {
    $$('video', slide).forEach(function (v) { if (!v.paused) v.pause(); });
  }

  /* ---------- Estado visible ---------- */
  function updateChrome() {
    var s = slides[idx];
    if (ui.current) ui.current.textContent = pad(idx + 1);
    if (ui.chNum) ui.chNum.textContent = s.getAttribute('data-chapter') === '—' ? 'A' : s.getAttribute('data-chapter');
    if (ui.chTitle) ui.chTitle.textContent = s.getAttribute('data-title');
    if (ui.progress) ui.progress.style.setProperty('--p', total > 1 ? idx / (total - 1) : 1);
    if (ui.prev) ui.prev.disabled = idx === 0;
    if (ui.next) ui.next.disabled = idx === total - 1;
    body.classList.toggle('is-light-slide', s.classList.contains('on-light'));
    body.classList.toggle('on-first', idx === 0);
    $$('.toc-item').forEach(function (b) { b.classList.toggle('is-current', b.getAttribute('data-goto') === s.id); });
  }

  function setHash(id) {
    if (isPdf()) return;
    try { history.replaceState(null, '', '#' + id); } catch (e) { /* file:// en algunos navegadores */ }
  }

  function show(i) {
    i = Math.max(0, Math.min(total - 1, i));
    var prevIdx = idx;
    idx = i;
    slides.forEach(function (s, k) {
      var active = k === idx;
      s.classList.toggle('is-active', active);
      s.classList.toggle('is-before', k < idx);
      if (isDeck()) {
        s.setAttribute('aria-hidden', active ? 'false' : 'true');
        if ('inert' in s) s.inert = !active;
      }
    });
    if (prevIdx !== idx) pauseIn(slides[prevIdx]);
    playIn(slides[idx]);
    updateChrome();
    setHash(slides[idx].id);
  }

  function go(i) {
    if (isDeck()) {
      show(i);
    } else {
      i = Math.max(0, Math.min(total - 1, i));
      slides[i].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
  }
  function next() { go(idx + 1); }
  function prev() { go(idx - 1); }
  function indexOfId(id) {
    for (var k = 0; k < total; k++) if (slides[k].id === id) return k;
    return -1;
  }

  /* ---------- Modo documento: revelado y diapositiva actual por scroll ---------- */
  var io = null;
  function startFlow() {
    slides.forEach(function (s) {
      s.removeAttribute('aria-hidden');
      if ('inert' in s) s.inert = false;
      s.classList.remove('is-active', 'is-before');
    });
    if (!('IntersectionObserver' in window)) {
      slides.forEach(function (s) { s.classList.add('is-seen'); });
      return;
    }
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var s = e.target;
        if (e.isIntersecting) {
          s.classList.add('is-seen');
          playIn(s);
        } else {
          pauseIn(s);
        }
      });
    }, { threshold: [0, 0.12] });
    slides.forEach(function (s) { io.observe(s); });
    window.addEventListener('scroll', onFlowScroll, { passive: true });
  }
  function stopFlow() {
    if (io) { io.disconnect(); io = null; }
    window.removeEventListener('scroll', onFlowScroll);
  }

  /* Sección actual = la última cuyo borde superior pasó el 40 % de la pantalla
     (funciona aunque la sección sea más alta que la ventana). */
  var flowRaf = 0, hashTimer = 0;
  function onFlowScroll() {
    if (!flowRaf) flowRaf = requestAnimationFrame(flowCurrent);
  }
  function flowCurrent() {
    flowRaf = 0;
    if (isDeck()) return;
    var line = window.innerHeight * 0.4, k = 0;
    for (var j = 0; j < total; j++) {
      if (slides[j].getBoundingClientRect().top <= line) k = j; else break;
    }
    var se = document.scrollingElement || d;
    if (se.scrollTop + window.innerHeight >= se.scrollHeight - 2) k = total - 1;
    if (k === idx) return;
    idx = k;
    updateChrome();
    clearTimeout(hashTimer);
    hashTimer = setTimeout(function () { setHash(slides[idx].id); }, 250);
  }

  function applyMode(initial) {
    if (isPdf()) return;
    var wantDeck = mq ? mq.matches : false;
    var was = isDeck();
    d.classList.toggle('deck', wantDeck);
    if (wantDeck) {
      stopFlow();
      show(idx);
    } else {
      startFlow();
      if (!initial && was) slides[idx].scrollIntoView({ block: 'start' });
      updateChrome();
    }
  }

  /* ---------- Índice (diálogo) ---------- */
  function tocOpen() {
    if (!ui.toc || tocIsOpen()) return;
    lastFocus = document.activeElement;
    ui.toc.hidden = false;
    requestAnimationFrame(function () {
      ui.toc.classList.add('is-open');
      var cur = $('.toc-item.is-current', ui.toc) || $('.toc-item', ui.toc);
      if (cur) { cur.focus({ preventScroll: true }); cur.scrollIntoView({ block: 'center' }); }
    });
  }
  function tocClose() {
    if (!ui.toc || ui.toc.hidden) return;
    ui.toc.classList.remove('is-open');
    setTimeout(function () { ui.toc.hidden = true; }, reduceMotion ? 0 : 360);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  var tocIsOpen = function () { return ui.toc && !ui.toc.hidden && ui.toc.classList.contains('is-open'); };

  /* ---------- Eventos ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-goto],[data-prev],[data-next],[data-toc-open],[data-toc-close]') : null;
    if (!t) {
      if (tocIsOpen() && e.target === ui.toc) tocClose();
      return;
    }
    if (t.hasAttribute('data-goto')) {
      var k = indexOfId(t.getAttribute('data-goto'));
      if (k > -1) {
        e.preventDefault();
        if (tocIsOpen()) {
          ui.toc.classList.remove('is-open');
          ui.toc.hidden = true;
        }
        go(k);
      }
    } else if (t.hasAttribute('data-prev')) { prev(); }
    else if (t.hasAttribute('data-next')) { next(); }
    else if (t.hasAttribute('data-toc-open')) { tocOpen(); }
    else if (t.hasAttribute('data-toc-close')) { tocClose(); }
  });

  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target && e.target.tagName) || '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (e.target && e.target.isContentEditable)) return;
    var k = e.key;

    if (tocIsOpen()) {
      if (k === 'Escape' || k === 'i' || k === 'I' || k === 'g' || k === 'G') { e.preventDefault(); tocClose(); }
      else if (k === 'Tab') {
        var items = $$('button', ui.toc);
        var first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      return;
    }

    if (k === 'i' || k === 'I' || k === 'g' || k === 'G') { e.preventDefault(); tocOpen(); return; }
    if (k === 'f' || k === 'F') {
      e.preventDefault();
      if (document.fullscreenElement) { document.exitFullscreen && document.exitFullscreen(); }
      else if (d.requestFullscreen) { d.requestFullscreen().catch(function () {}); }
      return;
    }
    if (!isDeck()) return;

    var onControl = /^(BUTTON|A)$/.test(tag);
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown') { e.preventDefault(); next(); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') { e.preventDefault(); prev(); }
    else if (k === ' ' || k === 'Spacebar') {
      if (onControl) return;
      e.preventDefault();
      if (e.shiftKey) prev(); else next();
    }
    else if (k === 'Home') { e.preventDefault(); show(0); }
    else if (k === 'End') { e.preventDefault(); show(total - 1); }
  });

  window.addEventListener('wheel', function (e) {
    if (!isDeck() || tocIsOpen()) return;
    e.preventDefault();
    if (wheelLock) return;
    var delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    wheelAcc += delta;
    if (Math.abs(wheelAcc) < 40) return;
    if (wheelAcc > 0) next(); else prev();
    wheelAcc = 0;
    wheelLock = true;
    setTimeout(function () { wheelLock = false; wheelAcc = 0; }, 850);
  }, { passive: false });

  var touch = null;
  window.addEventListener('touchstart', function (e) {
    if (!isDeck() || e.touches.length !== 1) return;
    touch = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  }, { passive: true });
  window.addEventListener('touchend', function (e) {
    if (!touch || !isDeck()) return;
    var c = e.changedTouches[0];
    var dx = c.clientX - touch.x, dy = c.clientY - touch.y;
    var dt = Date.now() - touch.t;
    touch = null;
    if (dt > 800) return;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { if (dx < 0) next(); else prev(); }
    else if (Math.abs(dy) > 60) { if (dy < 0) next(); else prev(); }
  }, { passive: true });

  window.addEventListener('hashchange', function () {
    var k = indexOfId(location.hash.slice(1));
    if (k > -1 && k !== idx) go(k);
  });

  if (mq) {
    var onChange = function () { applyMode(false); };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
  }

  /* ---------- PDF e impresión ---------- */
  function preparePdf() {
    $$('img[loading="lazy"]').forEach(function (img) { img.loading = 'eager'; });
    // JPEG livianas para el PDF: Chrome re-codifica las WebP sin pérdida y el archivo crece mucho
    $$('img').forEach(function (img) {
      var src = img.getAttribute('src') || '';
      var m = src.match(/^assets\/img\/([^\/]+)\.webp$/);
      if (m) {
        img.setAttribute('data-web-src', src);
        img.setAttribute('src', 'assets/img/pdf/' + m[1] + '.jpg');
      }
    });
    // Enlaces a otras páginas del sitio: en el PDF apuntan a la dirección pública (nunca a una ruta local)
    $$('a[data-pdf-href]').forEach(function (a) {
      if (!a.hasAttribute('data-web-href')) a.setAttribute('data-web-href', a.getAttribute('href'));
      a.setAttribute('href', a.getAttribute('data-pdf-href'));
    });
    $$('video').forEach(function (v) {
      var poster = v.getAttribute('poster');
      if (!poster) return;
      var img = document.createElement('img');
      img.src = poster;
      img.alt = '';
      img.className = 'video-still';
      v.parentNode.insertBefore(img, v);
      v.style.display = 'none';
    });
    slides.forEach(function (s) {
      s.classList.add('is-seen');
      if ('inert' in s) s.inert = false;
      s.removeAttribute('aria-hidden');
      if ($('.pdf-head', s)) return;
      var head = document.createElement('div');
      head.className = 'pdf-head';
      head.setAttribute('aria-hidden', 'true');
      var ch = s.getAttribute('data-chapter');
      head.innerHTML = '<span class="pdf-brand"><img src="assets/img/pdf/lp-logo.jpg" alt=""><b>Bicicletería Laprida</b><span>Propuesta · Plataforma integral</span></span><span class="pdf-ch"><b></b><span></span></span>';
      head.querySelector('.pdf-ch b').textContent = ch === '—' ? 'A' : ch;
      head.querySelector('.pdf-ch span').textContent = s.getAttribute('data-title');
      s.insertBefore(head, s.firstChild);
    });
  }

  var printAdded = [];
  window.addEventListener('beforeprint', function () {
    printAdded = ['deck', 'is-pdf'].filter(function (c) { return !d.classList.contains(c); });
    printAdded.forEach(function (c) { d.classList.add(c); });
    preparePdf();
  });
  window.addEventListener('afterprint', function () {
    printAdded.forEach(function (c) { d.classList.remove(c); });
    printAdded = [];
    $$('.pdf-head').forEach(function (h) { h.remove(); });
    $$('a[data-web-href]').forEach(function (a) {
      a.setAttribute('href', a.getAttribute('data-web-href'));
      a.removeAttribute('data-web-href');
    });
    $$('img[data-web-src]').forEach(function (img) {
      img.setAttribute('src', img.getAttribute('data-web-src'));
      img.removeAttribute('data-web-src');
    });
    $$('.video-still').forEach(function (img) {
      var v = img.nextElementSibling;
      if (v && v.tagName === 'VIDEO') v.style.display = '';
      img.remove();
    });
    applyMode(false);
  });

  /* ---------- Inicio ---------- */
  var start = indexOfId(location.hash.slice(1));
  if (start > -1) idx = start;

  if (isPdf()) {
    preparePdf();
    updateChrome();
  } else {
    applyMode(true);
    if (!isDeck() && start > 0) {
      requestAnimationFrame(function () { slides[start].scrollIntoView({ block: 'start' }); });
    }
  }
  d.classList.add('is-ready');
})();
