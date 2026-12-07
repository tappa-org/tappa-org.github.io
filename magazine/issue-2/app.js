/* ==========================================================================
   TAPPA Quarterly — interactions
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // charts collapse their bars to zero width only once we know we can grow
  // them again; without scripting they render at full width
  document.documentElement.classList.add('js');

  /* ------------------------------------------------------------------
     Reading progress + current section in the rail
     ------------------------------------------------------------------ */
  (function progressRail() {
    var bar = document.getElementById('progress');
    var links = [].slice.call(document.querySelectorAll('#nav a'));
    if (!bar || !links.length) return;
    var sections = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
    var ticking = false;

    function update() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';
      var current = -1;
      for (var i = 0; i < sections.length; i++) {
        if (sections[i] && sections[i].getBoundingClientRect().top <= 120) current = i;
      }
      links.forEach(function (a, i) { a.classList.toggle('is-current', i === current); });
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  })();

  /* ------------------------------------------------------------------
     Reveal figures and cards on scroll
     ------------------------------------------------------------------ */
  (function reveal() {
    var targets = document.querySelectorAll('.fig, .card, .break, .stat-tile, .chart');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      [].forEach.call(targets, function (t) { t.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    [].forEach.call(targets, function (t) { io.observe(t); });
  })();

  /* ------------------------------------------------------------------
     Estimated reading time
     ------------------------------------------------------------------ */
  (function readingTime() {
    // each <span class="read-time" data-for="id"> counts the words of #id
    var els = document.querySelectorAll('.read-time[data-for]');
    [].forEach.call(els, function (el) {
      var article = document.getElementById(el.getAttribute('data-for'));
      if (!article) return;
      var words = article.textContent.trim().split(/\s+/).length;
      el.textContent = Math.max(1, Math.round(words / 220)) + ' min read';
    });
  })();

  /* ------------------------------------------------------------------
     Top bar height, for things that stick beneath it
     ------------------------------------------------------------------ */
  (function topbarHeight() {
    // the bar grows when its brand wraps, so the CSS can't know its height
    var bar = document.querySelector('.topbar');
    if (!bar) return;
    function set() {
      document.documentElement.style.setProperty('--topbar-h', bar.offsetHeight + 'px');
    }
    set();
    window.addEventListener('resize', set);
  })();

  /* ------------------------------------------------------------------
     Who answered — a pie slice and its legend line light up together
     ------------------------------------------------------------------ */
  (function pies() {
    [].forEach.call(document.querySelectorAll('.pie-block'), function (block) {
      var parts = block.querySelectorAll('.pie-slice, .pie-legend li');
      function hot(i) {
        block.classList.toggle('is-hot', i !== null);
        [].forEach.call(parts, function (el) {
          el.classList.toggle('is-hot', i !== null && el.getAttribute('data-i') === i);
        });
      }
      [].forEach.call(parts, function (el) {
        var i = el.getAttribute('data-i');
        el.addEventListener('pointerenter', function () { hot(i); });
        el.addEventListener('pointerleave', function () { hot(null); });
        el.addEventListener('focus', function () { hot(i); });
        el.addEventListener('blur', function () { hot(null); });
      });
    });
  })();

  /* ------------------------------------------------------------------
     Cover — a drifting field of sampled curves
     ------------------------------------------------------------------ */
  (function coverField() {
    var canvas = document.getElementById('cover-field');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var w = 0, h = 0, raf = null;

    // each curve is a sum of sines with its own phases and drift speeds
    var curves = [];
    for (var i = 0; i < 7; i++) {
      var terms = [];
      for (var k = 0; k < 4; k++) {
        terms.push({
          amp: (18 + Math.random() * 42) / (k + 1),
          freq: (0.6 + Math.random() * 1.8) * (k + 1),
          phase: Math.random() * Math.PI * 2,
          speed: (0.06 + Math.random() * 0.16) * (Math.random() < 0.5 ? -1 : 1)
        });
      }
      curves.push({ terms: terms, offset: 0.16 + i * 0.115, alpha: 0.10 + Math.random() * 0.16 });
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      var steps = Math.max(60, Math.round(w / 8));
      curves.forEach(function (c) {
        ctx.beginPath();
        for (var s = 0; s <= steps; s++) {
          var x = s / steps;
          var y = c.offset * h;
          for (var j = 0; j < c.terms.length; j++) {
            var tm = c.terms[j];
            y += tm.amp * Math.sin(tm.freq * x * Math.PI * 2 + tm.phase + tm.speed * t);
          }
          s === 0 ? ctx.moveTo(x * w, y) : ctx.lineTo(x * w, y);
        }
        ctx.strokeStyle = 'rgba(195, 212, 186, ' + c.alpha + ')';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      });
    }

    function loop(now) {
      draw(now / 1000);
      raf = window.requestAnimationFrame(loop);
    }

    resize();
    window.addEventListener('resize', function () {
      resize();
      if (reduceMotion) draw(0);
    });

    if (reduceMotion) { draw(0); return; }

    // pause the animation when the cover scrolls out of view
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting && raf === null) raf = window.requestAnimationFrame(loop);
          else if (!e.isIntersecting && raf !== null) { window.cancelAnimationFrame(raf); raf = null; }
        });
      }, { threshold: 0 }).observe(canvas);
    } else {
      raf = window.requestAnimationFrame(loop);
    }
  })();

  // Scroll carries glints along the silver ribbon and loose stars down
  // through its folds. Positions follow the same path that draws the tree.
  (function silverTree() {
    const ribbon = document.getElementById('tree-ribbon');
    if (!ribbon) return;
    const shower = ribbon.parentNode.querySelector('.tree-shower');
    const length = ribbon.getTotalLength();
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stars = Array.from({ length: 28 }, (_, i) => {
      const star = document.createElementNS(ribbon.namespaceURI, 'use');
      star.setAttribute('href', '#tree-star');
      shower.appendChild(star);
      return star;
    });
    const comet = ribbon.parentNode.querySelector('.tree-comet');
    const trail = ribbon.parentNode.querySelector('.tree-trail');
    const topper = ribbon.parentNode.querySelector('.tree-glint');
    let introFrame;
    function finishIntro() {
      cancelAnimationFrame(introFrame);
      trail.removeAttribute('d');
      ribbon.style.strokeDasharray = '';
      ribbon.style.strokeDashoffset = '';
      comet.setAttribute('opacity', '0');
      topper.style.opacity = '';
      shower.style.opacity = '';
    }
    if (!motion.matches) {
      // Trace from the foot to the crown, where the comet becomes the topper.
      const duration = 3400;
      let start;
      ribbon.style.strokeDasharray = length + ' ' + length;
      ribbon.style.strokeDashoffset = -length;
      topper.style.opacity = '0';
      shower.style.opacity = '0';
      function trace(now) {
        if (start === undefined) start = now;
        const t = Math.min(1, (now - start) / duration);
        const remaining = length * Math.pow(1 - t, 1.3);
        const tip = ribbon.getPointAtLength(remaining);
        // A tapered wake hugs the last stretch of ribbon, including tight turns.
        const tailLength = Math.min(58, length - remaining);
        const left = [], right = [];
        let point = tip;
        for (let i = 0; i < 20 && tailLength > 0; i++) {
          const next = ribbon.getPointAtLength(remaining + tailLength * (i + 1) / 20);
          const dx = next.x - point.x, dy = next.y - point.y;
          const radius = 2.4 * Math.pow(1 - i / 20, 1.5);
          const scale = radius / (Math.hypot(dx, dy) || 1);
          left.push([point.x - dy * scale, point.y + dx * scale]);
          right.push([point.x + dy * scale, point.y - dx * scale]);
          point = next;
        }
        trail.setAttribute('d', left.length ? 'M' + left.concat([ [point.x, point.y] ], right.reverse()).join(' L') + 'Z' : '');
        trail.setAttribute('opacity', Math.min(1, (1 - t) * 20));
        ribbon.style.strokeDashoffset = -remaining;
        comet.setAttribute('transform', 'translate(' + tip.x + ' ' + tip.y + ')');
        comet.setAttribute('opacity', Math.min(1, t * 30, (1 - t) * 20));
        topper.style.opacity = Math.max(0, (t - 0.9) * 10);
        shower.style.opacity = Math.max(0, (t - 0.8) * 5);
        if (t < 1) introFrame = requestAnimationFrame(trace);
        else finishIntro();
      }
      introFrame = requestAnimationFrame(trace);
    }
    let pending = false;
    function draw() {
      pending = false;
      const progress = motion.matches ? 0 : window.scrollY / Math.max(400, window.innerHeight);
      stars.forEach((star, i) => {
        const falling = i >= 8;
        const phase = (i * 0.618034 + progress * (falling ? 1.4 : 0.65)) % 1;
        const point = ribbon.getPointAtLength(length * (falling ? (i * 0.414214) % 1 : phase));
        const y = point.y + (falling ? 24 * phase : 0);
        const x = point.x + (falling ? 7 * phase : 0);
        const gleam = Math.sin(Math.PI * phase);
        const size = falling ? 0.14 + 0.18 * gleam : 0.33 + 0.25 * gleam;
        star.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + size + ')');
        star.setAttribute('opacity', (falling ? 0.78 : 1) * gleam);
      });
    }
    function schedule() {
      if (!pending) { pending = true; requestAnimationFrame(draw); }
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        window.addEventListener('scroll', schedule, { passive: true });
        schedule();
      } else {
        window.removeEventListener('scroll', schedule);
      }
    });
    observer.observe(ribbon.parentNode);
    motion.addEventListener('change', () => { if (motion.matches) finishIntro(); schedule(); });
    draw();
  })();

  /* ------------------------------------------------------------------
     Interactive figure — a Gaussian process posterior the reader feeds
     ------------------------------------------------------------------ */
  (function gpFigure() {
    var canvas = document.getElementById('gp-canvas');
    if (!canvas) return;

    var ctx = canvas.getContext('2d');
    var resetBtn = document.getElementById('gp-reset');
    var countEl = document.getElementById('gp-count');

    var LENGTH = 0.13, SIGMA_F = 1.0, SIGMA_N = 0.06;
    var MAX_POINTS = 80;   // the exact posterior is cubic in n; 80 still redraws in a frame
    var GRID = 160;
    var seed = [[0.16, 0.62], [0.44, -0.35], [0.78, 0.30]];
    var points = seed.map(function (p) { return p.slice(); });
    var w = 0, h = 0;

    function kernel(a, b) {
      var d = a - b;
      return SIGMA_F * SIGMA_F * Math.exp(-(d * d) / (2 * LENGTH * LENGTH));
    }

    // Cholesky decomposition of a small symmetric positive-definite matrix
    function cholesky(A) {
      var n = A.length, L = [];
      for (var i = 0; i < n; i++) L.push(new Array(n).fill(0));
      for (i = 0; i < n; i++) {
        for (var j = 0; j <= i; j++) {
          var sum = A[i][j];
          for (var k = 0; k < j; k++) sum -= L[i][k] * L[j][k];
          if (i === j) L[i][j] = Math.sqrt(Math.max(sum, 1e-9));
          else L[i][j] = sum / L[j][j];
        }
      }
      return L;
    }

    function solveWithChol(L, b) {
      var n = L.length, y = new Array(n), x = new Array(n), i, k, s;
      for (i = 0; i < n; i++) {
        s = b[i];
        for (k = 0; k < i; k++) s -= L[i][k] * y[k];
        y[i] = s / L[i][i];
      }
      for (i = n - 1; i >= 0; i--) {
        s = y[i];
        for (k = i + 1; k < n; k++) s -= L[k][i] * x[k];
        x[i] = s / L[i][i];
      }
      return x;
    }

    function posterior() {
      var n = points.length;
      var xs = [], mean = [], sd = [], i, j;
      for (i = 0; i <= GRID; i++) xs.push(i / GRID);

      if (n === 0) {
        for (i = 0; i <= GRID; i++) { mean.push(0); sd.push(SIGMA_F); }
        return { xs: xs, mean: mean, sd: sd };
      }

      var K = [], y = [];
      for (i = 0; i < n; i++) {
        K.push([]);
        y.push(points[i][1]);
        for (j = 0; j < n; j++) {
          K[i].push(kernel(points[i][0], points[j][0]) + (i === j ? SIGMA_N * SIGMA_N : 0));
        }
      }
      var L = cholesky(K);
      var alpha = solveWithChol(L, y);

      for (i = 0; i <= GRID; i++) {
        var ks = [];
        for (j = 0; j < n; j++) ks.push(kernel(xs[i], points[j][0]));
        var m = 0;
        for (j = 0; j < n; j++) m += ks[j] * alpha[j];
        var v = solveWithChol(L, ks);
        var varr = SIGMA_F * SIGMA_F;
        for (j = 0; j < n; j++) varr -= ks[j] * v[j];
        mean.push(m);
        sd.push(Math.sqrt(Math.max(varr, 0)));
      }
      return { xs: xs, mean: mean, sd: sd };
    }

    function toPx(x, yv) {
      return [x * w, h / 2 - yv * (h / 2 - 22) / 1.9];
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function band(p, mult, alpha) {
      ctx.beginPath();
      var i, pt;
      for (i = 0; i <= GRID; i++) {
        pt = toPx(p.xs[i], p.mean[i] + mult * p.sd[i]);
        i === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1]);
      }
      for (i = GRID; i >= 0; i--) {
        pt = toPx(p.xs[i], p.mean[i] - mult * p.sd[i]);
        ctx.lineTo(pt[0], pt[1]);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(39, 79, 56, ' + alpha + ')';
      ctx.fill();
    }

    function draw() {
      var p = posterior();
      ctx.clearRect(0, 0, w, h);

      // baseline
      ctx.beginPath();
      ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
      ctx.strokeStyle = '#DFD7CA'; ctx.lineWidth = 1; ctx.stroke();

      band(p, 2, 0.09);
      band(p, 1, 0.14);

      // posterior mean
      ctx.beginPath();
      for (var i = 0; i <= GRID; i++) {
        var pt = toPx(p.xs[i], p.mean[i]);
        i === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1]);
      }
      ctx.strokeStyle = '#274F38'; ctx.lineWidth = 2.4; ctx.stroke();

      // observations
      points.forEach(function (pt) {
        var c = toPx(pt[0], pt[1]);
        ctx.beginPath(); ctx.arc(c[0], c[1], 5, 0, Math.PI * 2);
        ctx.fillStyle = '#17130F'; ctx.fill();
        ctx.strokeStyle = '#F5F7EF'; ctx.lineWidth = 1.5; ctx.stroke();
      });

      if (countEl) {
        countEl.textContent = points.length === 1
          ? '1 observation'
          : points.length + ' observations';
      }
    }

    function addPoint(clientX, clientY) {
      var r = canvas.getBoundingClientRect();
      var x = (clientX - r.left) / r.width;
      var yv = ((r.height / 2) - (clientY - r.top)) / ((r.height / 2 - 22) / 1.9);
      if (x < 0 || x > 1) return;
      points.push([x, Math.max(-1.9, Math.min(1.9, yv))]);
      if (points.length > MAX_POINTS) points.shift();
      draw();
    }

    canvas.addEventListener('click', function (e) { addPoint(e.clientX, e.clientY); });

    canvas.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        points.push([Math.random(), (Math.random() * 2 - 1) * 1.4]);
        if (points.length > MAX_POINTS) points.shift();
        draw();
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        points = seed.map(function (p) { return p.slice(); });
        draw();
      });
    }

    window.addEventListener('resize', resize);
    resize();
  })();

  /* ------------------------------------------------------------------
     Conference footprint estimator
     ------------------------------------------------------------------ */
  (function flightEstimator() {
    var form = document.getElementById('estimator');
    if (!form) return;

    var trips = document.getElementById('est-trips');
    var km = document.getElementById('est-km');
    var factor = document.getElementById('est-factor');
    var outTotal = document.getElementById('est-total');
    var outTrain = document.getElementById('est-compare');
    var outBar = document.getElementById('est-bar');

    function fmt(n) {
      return n >= 1000 ? (n / 1000).toFixed(1) + ' t' : Math.round(n) + ' kg';
    }

    function update() {
      var t = Math.max(0, Number(trips.value) || 0);
      var d = Math.max(0, Number(km.value) || 0);
      var f = Math.max(0, Number(factor.value) || 0);
      var total = t * d * 2 * f;                 // return trips
      outTotal.textContent = fmt(total);
      // a rough reference point the editors should replace with a sourced figure
      outTrain.textContent = fmt(total * 0.12);
      outBar.style.width = Math.min(100, total / 40) + '%';
      [].forEach.call(form.querySelectorAll('output'), function (o) {
        o.classList.remove('flash');
        void o.offsetWidth;
        if (!reduceMotion) o.classList.add('flash');
      });
    }

    [trips, km, factor].forEach(function (i) {
      i.addEventListener('input', update);
    });
    update();
  })();

  /* ------------------------------------------------------------------
     Copy a link to any chapter
     ------------------------------------------------------------------ */
  (function chapterLinks() {
    var heads = document.querySelectorAll('.chapter[id] .chapter-head');
    [].forEach.call(heads, function (head) {
      var id = head.closest('.chapter').id;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chapter-link';
      btn.setAttribute('aria-label', 'Copy a link to this section');
      btn.textContent = 'Link';
      btn.addEventListener('click', function () {
        var href = location.origin + location.pathname + '#' + id;
        var done = function () {
          btn.textContent = 'Copied';
          btn.classList.add('is-done');
          window.setTimeout(function () {
            btn.textContent = 'Link';
            btn.classList.remove('is-done');
          }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(href).then(done, function () { location.hash = id; });
        } else {
          location.hash = id;
        }
      });
      head.appendChild(btn);
    });
  })();

  /* ------------------------------------------------------------------
     Lightbox — enlarge any figure
     ------------------------------------------------------------------ */
  (function lightbox() {
    var dialog = document.getElementById('lightbox');
    if (!dialog || typeof dialog.showModal !== 'function') return;

    var stage = document.getElementById('lightbox-stage');
    var caption = document.getElementById('lightbox-caption');
    var closeBtn = document.getElementById('lightbox-close');

    // every figure image except the live canvas and the deliberately empty slot
    var frames = document.querySelectorAll('figure .ph:not(.gp-stage):not(.ph-empty):not(.ph-video)');

    [].forEach.call(frames, function (frame) {
      var zoom = document.createElement('button');
      zoom.type = 'button';
      zoom.className = 'ph-zoom';
      zoom.innerHTML = '<span aria-hidden="true">⤢</span>';
      zoom.setAttribute('aria-label', 'Enlarge this figure');

      zoom.addEventListener('click', function () {
        var art = frame.querySelector('svg, img');
        stage.innerHTML = '';
        if (art) stage.appendChild(art.cloneNode(true));

        var fig = frame.closest('figure');
        var cap = fig && fig.querySelector('figcaption');
        caption.textContent = cap ? cap.textContent.replace(/\s+/g, ' ').trim() : '';
        dialog.showModal();
      });

      frame.appendChild(zoom);
    });

    closeBtn.addEventListener('click', function () { dialog.close(); });

    // click the backdrop to dismiss
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', function () { stage.innerHTML = ''; });
  })();

  /* ------------------------------------------------------------------
     Flashcards — German word and idiom
     ------------------------------------------------------------------ */
  (function flashcards() {
    var cards = document.querySelectorAll('.flash');
    [].forEach.call(cards, function (card) {
      card.addEventListener('click', function () {
        var open = card.getAttribute('aria-pressed') === 'true';
        card.setAttribute('aria-pressed', open ? 'false' : 'true');
        card.classList.toggle('is-flipped', !open);
      });
    });
  })();

  /* ------------------------------------------------------------------
     What's on — filtering and .ics download
     ------------------------------------------------------------------ */
  (function calendar() {
    var cal = document.getElementById('calendar');
    if (!cal) return;

    var chips = [].slice.call(cal.querySelectorAll('.cal-chip'));
    var items = [].slice.call(cal.querySelectorAll('.cal-item'));
    var count = document.getElementById('cal-count');
    var allBtn = document.getElementById('cal-all');

    function applyFilter(kind) {
      var shown = 0;
      items.forEach(function (li) {
        // events carry several tags, e.g. "academic scientific entrepreneurial"
        var tags = (li.dataset.kind || '').split(/\s+/);
        var match = kind === 'all' || tags.indexOf(kind) !== -1;
        li.hidden = !match;
        if (match) shown++;
      });
      count.textContent = shown === 1 ? '1 event' : shown + ' events';
      chips.forEach(function (c) {
        var on = c.dataset.filter === kind;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    chips.forEach(function (c) {
      c.addEventListener('click', function () { applyFilter(c.dataset.filter); });
    });

    /* -- iCalendar generation ------------------------------------------ */
    // timed values are floating local times; all-day values are plain dates
    function stampTime(local) { return local.replace(/[-:]/g, '') + '00'; }
    function stampDate(local) { return local.replace(/-/g, ''); }

    function escapeICS(s) {
      return String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
    }

    function toEvent(li) {
      var allDay = li.dataset.allday === 'true';
      var link = li.querySelector('.cal-title');
      var desc = li.querySelector('.cal-desc');
      var body = (desc ? desc.textContent.trim() + ' ' : '') +
                 (link && link.href ? link.href + ' ' : '') +
                 '— TAPPA Quarterly, Issue 02.';

      var lines = [
        'BEGIN:VEVENT',
        'UID:' + stampDate(li.dataset.start) + '-' +
                 Math.random().toString(36).slice(2, 8) + '@tappa-quarterly',
        'DTSTAMP:' + stampTime(new Date().toISOString().slice(0, 16)) + 'Z'
      ];

      if (allDay) {
        // DTEND is exclusive for all-day events: the day *after* the last one
        lines.push('DTSTART;VALUE=DATE:' + stampDate(li.dataset.start));
        lines.push('DTEND;VALUE=DATE:' + stampDate(li.dataset.end));
      } else {
        lines.push('DTSTART:' + stampTime(li.dataset.start));
        lines.push('DTEND:' + stampTime(li.dataset.end));
      }

      lines.push('SUMMARY:' + escapeICS(li.dataset.title));
      lines.push('LOCATION:' + escapeICS(li.dataset.where));
      lines.push('DESCRIPTION:' + escapeICS(body));
      if (link && link.href) lines.push('URL:' + link.href);
      lines.push('END:VEVENT');
      return lines.join('\r\n');
    }
    function download(events, name) {
      var ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//TAPPA Quarterly//EN',
        'CALSCALE:GREGORIAN'
      ].concat(events).concat(['END:VCALENDAR']).join('\r\n');

      var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    items.forEach(function (li) {
      li.querySelector('.cal-add').addEventListener('click', function (e) {
        var btn = e.currentTarget;
        download([toEvent(li)], 'tappa-event.ics');
        btn.textContent = 'Added';
        btn.classList.add('is-done');
        window.setTimeout(function () {
          btn.textContent = 'Add';
          btn.classList.remove('is-done');
        }, 1600);
      });
    });

    allBtn.addEventListener('click', function () {
      var visible = items.filter(function (li) { return !li.hidden; });
      download(visible.map(toEvent), 'tappa-quarterly.ics');
    });

    applyFilter('all');
  })();

  /* ------------------------------------------------------------------
     Christmas markets — a status label computed from today's date
     ------------------------------------------------------------------ */
  (function markets() {
    var wrap = document.getElementById('markets');
    if (!wrap) return;

    function day(iso) {
      var p = iso.split('-');
      return new Date(+p[0], +p[1] - 1, +p[2]);
    }
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var DAY = 86400000;
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    [].forEach.call(wrap.querySelectorAll('.market[data-start][data-end]'), function (m) {
      var label = m.querySelector('.market-status');
      if (!label) return;
      var start = day(m.dataset.start);
      var end = day(m.dataset.end);   // the last day, inclusive
      var text, cls = '';
      if (today < start) {
        var n = Math.round((start - today) / DAY);
        text = n === 1 ? 'Opens tomorrow' : 'Opens in ' + n + ' days';
        if (n <= 7) cls = 'is-soon';
      } else if (today <= end) {
        text = today.getTime() === end.getTime() ? 'Last day today'
             : 'On now · until ' + end.getDate() + ' ' + MONTHS[end.getMonth()];
        cls = 'is-on';
      } else {
        text = 'Over for this year';
      }
      label.textContent = text;
      if (cls) label.classList.add(cls);
    });
  })();

  /* ------------------------------------------------------------------
     Ice cream parlours — the ordering really is i.i.d.
     ------------------------------------------------------------------ */
  (function scoops() {
    var wrap = document.getElementById('scoops');
    if (!wrap) return;

    var cards = [].slice.call(wrap.querySelectorAll('.scoop'));
    var count = document.getElementById('scoops-count');
    var favBtn = document.getElementById('scoops-fav');
    var shuffleBtn = document.getElementById('scoops-shuffle');
    var favOnly = false;

    function tally() {
      var shown = cards.filter(function (c) { return !c.hidden; }).length;
      count.textContent = shown === 1 ? '1 parlour' : shown + ' parlours';
    }

    function applyFav() {
      cards.forEach(function (c) {
        c.hidden = favOnly && c.dataset.fav !== 'true';
      });
      favBtn.classList.toggle('is-on', favOnly);
      favBtn.setAttribute('aria-pressed', favOnly ? 'true' : 'false');
      tally();
    }

    function shuffle() {
      // Fisher–Yates, so the claim in the byline stays true
      var order = cards.slice();
      for (var i = order.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = order[i]; order[i] = order[j]; order[j] = t;
      }
      order.forEach(function (c) { wrap.appendChild(c); });
    }

    favBtn.addEventListener('click', function () { favOnly = !favOnly; applyFav(); });
    shuffleBtn.addEventListener('click', shuffle);

    shuffle();
    tally();
  })();

  /* ------------------------------------------------------------------
     Do You Know Your Reps? — quiz
     ------------------------------------------------------------------ */
  (function repsQuiz() {
    var quiz = document.getElementById('quiz');
    if (!quiz) return;

    // Placeholder content — replace with the real reps before publishing.
    var QUESTIONS = [
      {
        q: '[Question 1 — e.g. how many student reps does the programme have?]',
        options: ['[Answer A]', '[Answer B — correct]', '[Answer C]'],
        correct: 1
      },
      {
        q: '[Question 2 — e.g. who chairs the PhD council this year?]',
        options: ['[Answer A — correct]', '[Answer B]', '[Answer C]'],
        correct: 0
      },
      {
        q: '[Question 3 — e.g. how often does the council meet?]',
        options: ['[Answer A]', '[Answer B]', '[Answer C — correct]'],
        correct: 2
      },
      {
        q: '[Question 4 — e.g. where are the minutes published?]',
        options: ['[Answer A]', '[Answer B — correct]', '[Answer C]'],
        correct: 1
      },
      {
        q: '[Question 5 — e.g. who do you contact about contracts?]',
        options: ['[Answer A — correct]', '[Answer B]', '[Answer C]'],
        correct: 0
      }
    ];

    var stage = document.getElementById('quiz-stage');
    var stepEl = document.getElementById('quiz-step');
    var qEl = document.getElementById('quiz-q');
    var optsEl = document.getElementById('quiz-options');
    var fbEl = document.getElementById('quiz-feedback');
    var barEl = document.getElementById('quiz-bar');
    var resultEl = document.getElementById('quiz-result');
    var scoreEl = document.getElementById('quiz-score');
    var verdictEl = document.getElementById('quiz-verdict');
    var againBtn = document.getElementById('quiz-again');

    var index = 0, score = 0, locked = false;

    function paintBar() {
      barEl.style.width = (index / QUESTIONS.length * 100) + '%';
    }

    function show() {
      var item = QUESTIONS[index];
      locked = false;
      stepEl.textContent = 'Question ' + (index + 1) + ' of ' + QUESTIONS.length;
      qEl.textContent = item.q;
      fbEl.textContent = '';
      fbEl.className = 'quiz-feedback';
      optsEl.innerHTML = '';

      item.options.forEach(function (label, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'quiz-option';
        b.textContent = label;
        b.addEventListener('click', function () { answer(i, b); });
        optsEl.appendChild(b);
      });
      paintBar();
    }

    function answer(picked, btn) {
      if (locked) return;
      locked = true;

      var item = QUESTIONS[index];
      var right = picked === item.correct;
      if (right) score++;

      [].forEach.call(optsEl.children, function (b, i) {
        b.disabled = true;
        if (i === item.correct) b.classList.add('is-right');
        else if (i === picked) b.classList.add('is-wrong');
      });

      fbEl.textContent = right ? 'Correct.' : 'Not quite — the right answer is highlighted.';
      fbEl.className = 'quiz-feedback ' + (right ? 'is-right' : 'is-wrong');

      window.setTimeout(function () {
        index++;
        if (index < QUESTIONS.length) show();
        else finish();
      }, right ? 700 : 1400);
    }

    function finish() {
      barEl.style.width = '100%';
      stage.hidden = true;
      resultEl.hidden = false;
      scoreEl.textContent = score;
      verdictEl.textContent =
        score === QUESTIONS.length ? 'Full marks. You are almost certainly a rep.' :
        score >= QUESTIONS.length - 1 ? 'Close enough — you have been reading the minutes.' :
        score >= 2 ? 'A respectable showing. The minutes are online.' :
                     'Worth a look at the council page before the next meeting.';
    }

    againBtn.addEventListener('click', function () {
      index = 0; score = 0;
      stage.hidden = false;
      resultEl.hidden = true;
      show();
    });

    show();
  })();

  /* ------------------------------------------------------------------
     Guess the PI — matching puzzle
     ------------------------------------------------------------------ */
  (function matchPuzzle() {
    var puzzle = document.getElementById('puzzle');
    if (!puzzle) return;

    var status = document.getElementById('puzzle-status');
    var resetBtn = document.getElementById('puzzle-reset');
    var selected = null;
    var solved = 0;

    var tiles = [].slice.call(puzzle.querySelectorAll('.tile'));
    var totalPairs = tiles.length / 2;

    function shuffleColumn(sel) {
      var col = puzzle.querySelector(sel);
      var kids = [].slice.call(col.children);
      for (var i = kids.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        col.appendChild(kids[j]);
        kids.splice(j, 1);
      }
    }

    function clearSelection() {
      tiles.forEach(function (t) { t.classList.remove('is-selected'); });
      selected = null;
    }

    function onPick(tile) {
      if (tile.classList.contains('is-solved')) return;

      if (!selected) {
        selected = tile;
        tile.classList.add('is-selected');
        status.textContent = 'Now pick its match from the other column.';
        return;
      }
      if (selected === tile) { clearSelection(); status.textContent = 'Pick a name, then its first paper.'; return; }
      if (selected.dataset.side === tile.dataset.side) {
        clearSelection();
        selected = tile;
        tile.classList.add('is-selected');
        return;
      }

      if (selected.dataset.pair === tile.dataset.pair) {
        [selected, tile].forEach(function (t) {
          t.classList.remove('is-selected');
          t.classList.add('is-solved');
          t.setAttribute('aria-disabled', 'true');
        });
        selected = null;
        solved++;
        status.textContent = solved === totalPairs
          ? 'All matched — no peeking at the back page required.'
          : solved + ' of ' + totalPairs + ' matched.';
      } else {
        var wrong = [selected, tile];
        wrong.forEach(function (t) { t.classList.add('is-wrong'); });
        status.textContent = 'Not that one.';
        window.setTimeout(function () {
          wrong.forEach(function (t) { t.classList.remove('is-wrong', 'is-selected'); });
        }, 480);
        selected = null;
      }
    }

    tiles.forEach(function (t) {
      t.addEventListener('click', function () { onPick(t); });
    });

    resetBtn.addEventListener('click', function () {
      solved = 0;
      clearSelection();
      tiles.forEach(function (t) {
        t.classList.remove('is-solved', 'is-wrong');
        t.removeAttribute('aria-disabled');
      });
      shuffleColumn('.tile-col-b');
      status.textContent = 'Pick a name, then its first paper.';
    });

    shuffleColumn('.tile-col-b');
  })();


  // ---- Photo of the Quarter: one vote per browser, sent to the editors' sheet ----
  (function photoVote() {
    var box = document.getElementById('photo-vote');
    if (!box) return;
    var endpoint = box.getAttribute('data-endpoint') || '';
    var closes = new Date(box.getAttribute('data-closes') || '');
    var open = !(closes.getTime() <= Date.now());
    var closesLabel = isNaN(closes) ? '' :
      closes.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Europe/Berlin' });
    var KEY = 'tappa-photo-vote-issue-02';
    var figures = [].slice.call(box.querySelectorAll('.photo-candidate[data-photo]'));
    var statuses = [].slice.call(box.querySelectorAll('.vote-status'));
    var saved = read();
    var busy = false;

    function read() {
      try { return JSON.parse(window.localStorage.getItem(KEY)); } catch (e) { return null; }
    }
    function write(v) {
      try { window.localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* private mode: vote still counts */ }
    }
    function newId() {
      var bytes = new Uint8Array(12);
      window.crypto.getRandomValues(bytes);
      return [].map.call(bytes, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    }
    function say(msg, kind) {
      statuses.forEach(function (s) {
        s.textContent = msg;
        if (kind) s.setAttribute('data-kind', kind); else s.removeAttribute('data-kind');
      });
    }
    function render() {
      var mine = saved && saved.photo;
      figures.forEach(function (fig) {
        var btn = fig.querySelector('.vote-btn');
        var n = Number(fig.getAttribute('data-photo'));
        var isMine = n === mine;
        fig.classList.toggle('is-voted', isMine);
        btn.setAttribute('aria-pressed', isMine ? 'true' : 'false');
        btn.textContent = isMine ? 'Your vote ✓' : (open ? 'Vote' : 'Closed');
        btn.disabled = busy || !open;
      });
    }
    function send(n) {
      if (!open || busy) return;
      if (!endpoint) { say('Voting opens when the issue is out.', 'info'); return; }
      var voter = (saved && saved.voter) || newId();
      busy = true;
      render();
      say('Sending your vote…', 'info');
      fetch(endpoint, { method: 'POST', body: JSON.stringify({ photo: n, voter: voter }) })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res && res.ok) {
            saved = { voter: voter, photo: n };
            write(saved);
            say('Thank you! Your vote for Photo ' + n + ' is in. You can change it until ' + closesLabel + '.', 'ok');
          } else if (res && res.error === 'closed') {
            open = false;
            say('Voting has closed. The winner is revealed in the next issue.', 'info');
          } else {
            throw new Error(res && res.error);
          }
        })
        .catch(function () {
          say('Your vote could not be sent. Please try again in a moment.', 'error');
        })
        .then(function () { busy = false; render(); });
    }

    figures.forEach(function (fig) {
      fig.querySelector('.vote-btn').addEventListener('click', function () {
        send(Number(fig.getAttribute('data-photo')));
      });
    });

    render();
    if (!open) say('Voting has closed. The winner is revealed in the next issue.', 'info');
    else if (saved && saved.photo) say('Your vote: Photo ' + saved.photo + '. You can change it until ' + closesLabel + '.', 'ok');
  })();

})();

// Keep exact counts in the table for assistive technology and script-free readers.
document.querySelectorAll('.respondent-chart table').forEach(table => {
  const groups = Array.from(table.querySelectorAll('[data-group-size]'));
  const columns = groups.map(header => header.dataset.groupSize + 'fr');
  table.style.setProperty('--dot-columns', columns.join(' '));
  groups.forEach((header, i) => {
    const size = Number(header.dataset.groupSize);
    header.style.width = (63 * size / groups.reduce((sum, group) => sum + Number(group.dataset.groupSize), 0)) + '%';
    for (const row of table.tBodies[0].rows) {
      const cell = row.cells[i + 1];
      const count = Number(cell.dataset.count);
      const label = count + ' of ' + size;
      const dots = document.createElement('span');
      dots.className = 'dot-group';
      dots.style.setProperty('--people', size);
      dots.setAttribute('role', 'img');
      dots.setAttribute('aria-label', label);
      dots.title = label;
      for (let j = 0; j < size; j++) {
        const dot = document.createElement('i');
        dot.className = j < count ? 'dot ' + header.dataset.pattern : 'dot';
        dots.appendChild(dot);
      }
      cell.dataset.caption = header.textContent;
      cell.replaceChildren(dots);
    }
  });
});
