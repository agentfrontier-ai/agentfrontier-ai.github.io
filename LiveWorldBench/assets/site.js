/* LiveWorldBench: clips, leaderboard, tempo chart, world clock, contribute page. No dependencies. Data comes from window.LWA. */
(function(){
  'use strict';
  var D = window.LWA || null, reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function $(s, r){ return (r || document).querySelector(s); }
  function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, cls, text){ var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function press(btns, on){ btns.forEach(function(b){ b.setAttribute('aria-pressed', b === on ? 'true' : 'false'); }); }
  // 95% Wilson interval for k passes in n trials, in percent
  function wilson(k, n){ var z = 1.96, p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [Math.max(0, 100 * (c - h)), Math.min(100, 100 * (c + h))]; }

  function clock(){
    var c = $('.live b'), t0 = Date.now(); if (!c) return;
    function tick(){ var s = Math.floor((Date.now() - t0) / 1000), m = Math.floor(s / 60); c.textContent = (m < 10 ? '0' : '') + m + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
    tick(); if (!reduced) setInterval(tick, 1000);
  }
  function clips(){
    // clips play only while they are on screen, and not at all when motion is reduced
    if (reduced || !window.IntersectionObserver) return;
    var vo = new IntersectionObserver(function(es){ es.forEach(function(e){
      var v = e.target;
      if (e.isIntersecting && v.offsetParent !== null){ var pr = v.play(); if (pr && pr.catch) pr.catch(function(){}); }
      else if (!v.paused) v.pause();
    }); }, { rootMargin: '80px' });
    $$('video').forEach(function(v){ vo.observe(v); });
  }
  function reveal(){
    if (reduced || !window.IntersectionObserver) return;
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.remove('rv-pre'); e.target.classList.add('rv-in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -6% 0px' });
    $$('[data-rv]').forEach(function(n){ if (n.getBoundingClientRect().top > window.innerHeight * 0.94){ n.classList.add('rv-pre'); io.observe(n); } });
  }

  function gallery(){
    // one task at a time: its run plays, the others stop and rewind
    var tabs = $$('.picks button'), stages = $$('.stage');
    tabs.forEach(function(b, i){ b.addEventListener('click', function(){
      tabs.forEach(function(o){ o.setAttribute('aria-selected', o === b ? 'true' : 'false'); });
      stages.forEach(function(s, k){
        var v = $('video', s); s.hidden = k !== i;
        if (k !== i){ v.pause(); }
        else { try { v.currentTime = 0; } catch (e) {} if (!reduced){ var pr = v.play(); if (pr && pr.catch) pr.catch(function(){}); } }
      });
    }); });
  }

  function leaderboard(){
    var rowsEl = $('#lb-rows'); if (!rowsEl || !D) return;
    var tabs = $$('#results .tabs button'), dom = 'all', shown = false, MAX = 40;
    var open = D.rows.filter(function(r){ return r.open; }), closed = D.rows.filter(function(r){ return !r.open; });
    function kn(r){ return dom === 'all' ? [r.k, r.n] : r.dom[dom]; }
    function grow(){
      var fs = $$('.fill', rowsEl);
      if (reduced) fs.forEach(function(f){ f.style.transition = 'none'; });
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ fs.forEach(function(f){ f.style.width = f.getAttribute('data-w') + '%'; f.parentNode.classList.add('on'); }); }); });
    }
    function draw(){
      var rows = closed.map(function(r){ var v = kn(r); return { r: r, k: v[0], n: v[1] }; });
      rows.sort(function(a, b){ return b.k / b.n - a.k / a.n; });
      var ok = 0, on = 0; open.forEach(function(r){ var v = kn(r); ok += v[0]; on += v[1]; });
      rows.push({ r: { name: 'Open-weight models', maker: open.length + ' configurations', color: '#8089A0', tint: '#E3E7EE', logo: '' }, k: ok, n: on });
      rowsEl.replaceChildren();
      rows.forEach(function(x, i){
        var r = x.r, p = 100 * x.k / x.n, ci = wilson(x.k, x.n);
        var row = el('div', 'lrow' + (i === 0 && x.k ? ' first' : '') + (x.k ? '' : ' zero')); row.setAttribute('role', 'row');
        var id = el('div', 'mid'); id.setAttribute('role', 'rowheader');
        id.appendChild(el('span', 'rank', String(i + 1)));
        var lg = el('span', 'mlogo'); lg.style.setProperty('--tint', r.tint);
        if (r.logo){ var im = new Image(); im.src = D.base + 'assets/logos/' + r.logo; im.alt = ''; im.width = 22; im.height = 22; lg.appendChild(im); }
        else lg.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/></svg>';
        id.appendChild(lg);
        var nm = el('span', 'mname'), b = el('b', null, r.name); if (r.tier) b.appendChild(el('em', null, r.tier)); nm.appendChild(b); nm.appendChild(el('small', null, r.maker)); id.appendChild(nm);
        var cell = el('span', 'bar-cell'); cell.setAttribute('role', 'cell');
        var bar = el('span', 'lbar'); bar.style.setProperty('--c', r.color); bar.setAttribute('role', 'img');
        var label = r.name + (r.tier ? ' ' + r.tier : '') + ': ' + x.k + ' of ' + x.n + ' trials passed, 95% interval ' + ci[0].toFixed(0) + ' to ' + ci[1].toFixed(0) + '%';
        bar.setAttribute('aria-label', label); bar.title = label;
        var f = el('i', 'fill'); f.setAttribute('data-w', Math.min(100, p * 100 / MAX).toFixed(2)); bar.appendChild(f);
        var c = el('i', 'ci'), lo = Math.min(100, ci[0] * 100 / MAX), hi = Math.min(100, ci[1] * 100 / MAX); c.style.left = lo.toFixed(2) + '%'; c.style.width = (hi - lo).toFixed(2) + '%'; bar.appendChild(c);
        cell.appendChild(bar);
        var rate = el('span', 'rate', p.toFixed(1) + '%'); rate.setAttribute('role', 'cell');
        var pass = el('span', 'passed', x.k + '/' + x.n); pass.setAttribute('role', 'cell');
        row.appendChild(id); row.appendChild(cell); row.appendChild(rate); row.appendChild(pass); rowsEl.appendChild(row);
      });
      if (shown) grow();
    }
    tabs.forEach(function(b){ b.addEventListener('click', function(){ dom = b.getAttribute('data-k'); press(tabs, b); draw(); }); });
    draw();
    if (window.IntersectionObserver){ var bo = new IntersectionObserver(function(es){ if (es[0].isIntersecting){ bo.disconnect(); shown = true; grow(); } }, { rootMargin: '0px 0px -8% 0px' }); bo.observe(rowsEl); }
    else { shown = true; grow(); }
  }

  function tempo(){
    var svg = $('#tempo-chart'), chips = $('#tempo-chips'); if (!svg || !D) return;
    var NS = 'http://www.w3.org/2000/svg', W = 720, H = 400, L = 54, R = 30, T = 34, B = 54, X = ['paused', '0.5', '1', '2'], XL = ['Paused', '0.5×', '1×', '2×'], YM = 40;
    function sv(tag, at, text){ var n = document.createElementNS(NS, tag); for (var k in at) n.setAttribute(k, at[k]); if (text != null) n.textContent = text; return n; }
    function px(i){ return L + (W - L - R) * i / (X.length - 1); }
    function py(p){ return T + (H - T - B) * (1 - p / YM); }
    var series = [{ name: 'All closed models', v: D.tempo.pooled, color: '#6DB3FF' }].concat(D.tempo.curve);
    for (var g = 0; g <= YM; g += 10){
      svg.appendChild(sv('line', { 'class': 'gl', x1: L, x2: W - R, y1: py(g), y2: py(g) }));
      svg.appendChild(sv('text', { x: L - 10, y: py(g) + 4.5, 'text-anchor': 'end' }, g + '%'));
    }
    XL.forEach(function(t, i){ svg.appendChild(sv('text', { 'class': 'xl', x: px(i), y: H - 24, 'text-anchor': i === 0 ? 'start' : i === XL.length - 1 ? 'end' : 'middle' }, t)); });
    svg.appendChild(sv('text', { x: (L + W - R) / 2, y: H - 3, 'text-anchor': 'middle' }, 'World speed'));
    var lines = series.map(function(s){
      var d = X.map(function(x, i){ return (i ? 'L' : 'M') + px(i).toFixed(1) + ' ' + py(100 * s.v[x][0] / s.v[x][1]).toFixed(1); }).join(' ');
      var p = sv('path', { 'class': 'ln', d: d }); svg.appendChild(p); return p;
    });
    var marks = sv('g', {}); svg.appendChild(marks);
    var btns = [];
    function pick(i){
      press(btns, btns[i]);
      lines.forEach(function(p, j){ p.setAttribute('class', 'ln' + (j === i ? ' on' : '')); p.style.stroke = j === i ? series[i].color : ''; });
      svg.insertBefore(lines[i], marks);
      marks.replaceChildren();
      X.forEach(function(x, j){
        var v = series[i].v[x], p = 100 * v[0] / v[1];
        var c = sv('circle', { 'class': 'pt', cx: px(j), cy: py(p), r: 5.5 }); c.style.stroke = series[i].color; marks.appendChild(c);
        marks.appendChild(sv('text', { 'class': 'val', x: px(j), y: py(p) - 14, 'text-anchor': j === 0 ? 'start' : j === X.length - 1 ? 'end' : 'middle' }, p.toFixed(1) + '%'));
      });
    }
    btns = series.map(function(s, i){
      var b = el('button', null, s.name); b.type = 'button';
      b.addEventListener('click', function(){ pick(i); });
      b.addEventListener('mouseenter', function(){ pick(i); });
      chips.appendChild(b); return b;
    });
    pick(0);
  }

  function contribute(){
    var tabs = $$('.steps5 button'), panels = $$('.panel[data-step]');
    tabs.forEach(function(b, i){ b.addEventListener('click', function(){
      tabs.forEach(function(o){ o.setAttribute('aria-selected', o === b ? 'true' : 'false'); });
      panels.forEach(function(p, j){ p.hidden = j !== i; });
    }); });
    var boxes = $$('.check input'), count = $('.count');
    function upd(){ if (count) count.textContent = boxes.filter(function(x){ return x.checked; }).length + ' of ' + boxes.length + ' checked'; }
    boxes.forEach(function(x){ x.addEventListener('change', upd); }); upd();
  }

  function start(){ clock(); gallery(); leaderboard(); tempo(); contribute(); clips(); reveal(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
