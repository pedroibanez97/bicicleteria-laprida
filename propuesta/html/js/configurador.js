/* ==========================================================================
   Armá tu bici — configurador conceptual
   Todos los precios y disponibilidades son ficticios (demostración).
   ========================================================================== */
(function () {
  'use strict';

  var root = document.querySelector('[data-config]');
  if (!root) return;

  var BASE = 960000; // cuadro y componentes base (valor ficticio)
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var bike = root.querySelector('[data-bike]');
  var totalEl = root.querySelector('[data-cfg-total]');
  var availEl = root.querySelector('[data-avail]');
  var compatEl = root.querySelector('[data-compat]');
  var groups = Array.prototype.slice.call(root.querySelectorAll('fieldset[data-group]'));

  var fmt = function (n) { return '$ ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };

  /* Rayos de las ruedas (cruzados, 24 por rueda) */
  Array.prototype.slice.call(root.querySelectorAll('[data-wheel] .spokes')).forEach(function (g) {
    var n = 24;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var off = (i % 2 ? 1 : -1) * 0.32;
      var l = document.createElementNS(SVG_NS, 'line');
      l.setAttribute('x1', (12 * Math.cos(a + off)).toFixed(2));
      l.setAttribute('y1', (12 * Math.sin(a + off)).toFixed(2));
      l.setAttribute('x2', (136 * Math.cos(a)).toFixed(2));
      l.setAttribute('y2', (136 * Math.sin(a)).toFixed(2));
      g.appendChild(l);
    }
  });

  /* Clases del SVG según cada opción */
  var CLASSES = {
    manubrio: { flat: 'is-flat' },
    ruedas: { deep: 'is-deep' },
    cubiertas: { gum: 'is-gum' },
    transmision: { '2x': 'is-2x' },
    frenos: { mech: 'is-mech' },
    accesorios: { bottle: 'has-bottle', light: 'has-light' }
  };

  function selected(group) {
    return Array.prototype.slice.call(group.querySelectorAll('button.on'));
  }
  function getGroup(name) {
    for (var i = 0; i < groups.length; i++) if (groups[i].getAttribute('data-group') === name) return groups[i];
    return null;
  }

  var lastTotal = null;
  function render() {
    var total = BASE;
    var warnings = [];
    var cls = [];

    groups.forEach(function (g) {
      var name = g.getAttribute('data-group');
      selected(g).forEach(function (b) {
        total += parseInt(b.getAttribute('data-price') || '0', 10);
        var opt = b.getAttribute('data-opt');
        var stock = b.getAttribute('data-stock');
        if (stock === 'pedido') warnings.push(b.getAttribute('data-name') + ': a pedido');
        if (stock === 'pocas') warnings.push(b.getAttribute('data-name') + ': últimas unidades');
        if (name === 'color') {
          bike.style.setProperty('--frame', opt);
          var lbl = g.querySelector('[data-label]');
          if (lbl) lbl.textContent = b.getAttribute('data-name');
        }
        if (CLASSES[name] && CLASSES[name][opt]) cls.push(CLASSES[name][opt]);
      });
    });

    ['is-flat', 'is-deep', 'is-gum', 'is-2x', 'is-mech', 'has-bottle', 'has-light'].forEach(function (c) {
      bike.classList.toggle(c, cls.indexOf(c) > -1);
    });

    if (totalEl) {
      totalEl.textContent = fmt(total);
      if (lastTotal !== null && lastTotal !== total) {
        totalEl.classList.remove('bump');
        void totalEl.offsetWidth;
        totalEl.classList.add('bump');
        setTimeout(function () { totalEl.classList.remove('bump'); }, 450);
      }
      lastTotal = total;
    }

    if (availEl) {
      var txt = availEl.querySelector('span:last-child');
      availEl.classList.toggle('warn', warnings.length > 0);
      txt.textContent = warnings.length ? warnings.join(' · ') : 'Todas las partes disponibles';
    }

    if (compatEl) {
      var flat = cls.indexOf('is-flat') > -1;
      var twoX = cls.indexOf('is-2x') > -1;
      var warn = flat && twoX;
      compatEl.classList.toggle('warn', warn);
      compatEl.querySelector('span').textContent = warn
        ? 'Manubrio plano + 2×12: requiere comandos específicos. Lo confirma un vendedor.'
        : 'Combinación compatible';
      compatEl.querySelector('use').setAttribute('href', warn ? '#i-alert' : '#i-check');
    }
  }

  /* Selección de opciones */
  groups.forEach(function (g) {
    var multi = g.hasAttribute('data-multi');
    g.querySelectorAll('button[data-opt]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.classList.contains('on') ? 'true' : 'false');
      b.addEventListener('click', function () {
        if (multi) {
          b.classList.toggle('on');
        } else {
          g.querySelectorAll('button[data-opt]').forEach(function (o) { o.classList.remove('on'); o.setAttribute('aria-pressed', 'false'); });
          b.classList.add('on');
        }
        b.setAttribute('aria-pressed', b.classList.contains('on') ? 'true' : 'false');
        render();
      });
    });
  });

  /* Puntos interactivos sobre la bici */
  Array.prototype.slice.call(root.querySelectorAll('.hs[data-focus]')).forEach(function (hs) {
    hs.setAttribute('tabindex', '0');
    hs.setAttribute('role', 'button');
    var g = getGroup(hs.getAttribute('data-focus'));
    hs.setAttribute('aria-label', 'Elegir ' + (g ? g.querySelector('legend').firstChild.textContent.trim().toLowerCase() : 'opción'));
    var activate = function () {
      if (!g) return;
      groups.forEach(function (o) { o.classList.remove('focus'); });
      g.classList.add('focus');
      if (!document.documentElement.classList.contains('deck')) g.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var first = g.querySelector('button.on') || g.querySelector('button');
      if (first) first.focus({ preventScroll: true });
      clearTimeout(g._t);
      g._t = setTimeout(function () { g.classList.remove('focus'); }, 1800);
    };
    hs.addEventListener('click', activate);
    hs.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); }
    });
  });

  /* Acciones (solo demostración) */
  var left = root.querySelector('.cfg-left');
  var toast = document.createElement('div');
  toast.className = 'u-toast cfg-toast';
  toast.setAttribute('role', 'status');
  toast.innerHTML = '<span class="dot"></span><span></span>';
  left.appendChild(toast);
  var MSG = {
    guardar: 'Configuración guardada en la cuenta del cliente (demostración)',
    compartir: 'Enlace para compartir listo (demostración)',
    presupuesto: 'Pedido de presupuesto enviado al equipo (demostración)',
    carrito: 'Agregado al carrito con stock reservado (demostración)'
  };
  var tTimer;
  root.querySelectorAll('[data-cfg-action]').forEach(function (b) {
    b.addEventListener('click', function () {
      toast.lastChild.textContent = MSG[b.getAttribute('data-cfg-action')] || 'Acción de demostración';
      toast.classList.add('show');
      clearTimeout(tTimer);
      tTimer = setTimeout(function () { toast.classList.remove('show'); }, 2400);
    });
  });

  render();
})();
