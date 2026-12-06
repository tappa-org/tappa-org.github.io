/* Each vignette starts with the previous chapter's finished decorations. */
(() => {
  const chapters = [
    ['editorial', 'string', 'A decorator strings the first warm lights across the lowest branches.', 0, 0, '#ffda94'],
    ['people', 'bauble', 'They hang a ruby-red bauble.', 188, 104, '#f29087'],
    ['numbers', 'bells', 'A pair of tiny silver bells joins the lights.', 224, 102, '#e1e9fa'],
    ['startups', 'bow', 'They tie a rose-colored bow to a branch.', 198, 83, '#f4a8b8'],
    ['research', 'string', 'A second strand of pearl lights winds through the middle branches.', 0, 0, '#e6ecff'],
    ['photo', 'lantern', 'They hang a little amber lantern.', 219, 80, '#ffd591'],
    ['fun', 'cane', 'A striped candy cane hooks over a branch.', 182, 91, '#ffb4ad'],
    ['life', 'bauble', 'They add a blue glass bauble near the crown.', 204, 61, '#a7d6f1'],
    ['culture', 'string', 'They weave a final strand of lights around the upper branches.', 0, 0, '#ffd19b'],
    ['credits', 'star', 'They lift a bright silver star onto the fully decorated tree.', 207, 27, '#fff1cc']
  ];
  const svgNS = 'http://www.w3.org/2000/svg';
  const ribbon = document.querySelector('#tree-ribbon').getAttribute('d');
  const star = 'M0 -7 L1.7 -2.1 6.8 -2.1 2.8 1.2 4.2 6.3 0 3.4 -4.2 6.3 -2.8 1.2 -6.8 -2.1 -1.7 -2.1Z';
  const shapes = {
    bauble: '<path d="M0 0v3" stroke="#ddd3ba"/><circle cy="7" r="4.3"/><path d="M-2 6q0-1.6 1.5-2" fill="none" stroke="#fff9e7"/>',
    bells: '<path d="M0 0l-2 3m2-3 3 2" stroke="#d7ccbc"/><path d="M-6 9q2-2 2-4 2-4 4 0l1 5Zm6-2q2-2 2-4 2-3 4 0l1 5Z"/><circle cx="-2" cy="10" r="1"/><circle cx="4" cy="8" r="1"/>',
    bow: '<path d="M0 2Q-10-7-7 4q2 3 7-1 6 6 8 2 3-8-8-3Zm-1 1-3 8 4-2 1-6 3 8 2-2-4-7Z"/>',
    lantern: '<path d="M-2 4q0-7 4-2v2M-4 5h8l-1 8h-6Z" fill="none" stroke="#d0aa78"/><rect x="-2.4" y="6" width="4.8" height="6" rx="1"/><path d="M0 7v4" stroke="#fffde9"/>',
    cane: '<path d="M-3 4q-1-6 3-4 2 1 1 3l-3 9" fill="none" stroke="#fff1d8" stroke-width="2.7"/><path d="m-.6 5 2 .8m-3 2 2 .8" stroke="#cb6f72" stroke-width="1.7"/>',
    star: '<path d="' + star + '" stroke="#fff7d9" stroke-width=".8"/>'
  };
  const strings = {
    editorial: 'M165 106 Q199 124 246 100',
    research: 'M179 83 Q207 100 237 80',
    culture: 'M192 60 Q211 72 225 56'
  };
  const smooth = t => t * t * (3 - 2 * t);
  const clamp = t => Math.max(0, Math.min(1, t));

  function decoration(step, id) {
    const [chapter, kind, , x, y, color] = step;
    if (kind === 'string') {
      return '<g><path class="thread" d="' + strings[chapter] + '" fill="none" stroke="#beb2a0" stroke-width=".85"/><g class="bulbs" fill="' + color + '"></g></g>';
    }
    return '<g transform="translate(' + x + ' ' + y + ')" fill="' + color + '"><circle cy="4" r="' + (kind === 'star' ? 16 : 8) + '" fill="url(#' + id + '-glow)"/>' + shapes[kind] + '</g>';
  }

  function closingGreeting(svg) {
    const greeting = 'Thanks for reading! Happy Holidays!';
    svg.setAttribute('aria-label', greeting + ' ' + svg.getAttribute('aria-label'));
    svg.insertAdjacentHTML('beforeend', `
      <defs><clipPath id="greeting-reveal"><rect width="0" height="155"/></clipPath></defs>
      <text x="15" y="69" fill="#fff3df" font-size="24" font-style="italic" clip-path="url(#greeting-reveal)">
        <tspan>Thanks for reading!</tspan><tspan x="15" dy="30">Happy Holidays!</tspan>
      </text>
      <path class="greeting-flight" d="M4 104 C30 83 63 126 100 108 S151 88 179 104 S213 117 230 96 Q255 63 289 33"
        fill="none" stroke="#ffedcf" stroke-width="1.6" stroke-linecap="round"/>
      <g class="greeting-comet">
        <circle r="19" fill="url(#scene-credits-glow)"/>
        <ellipse rx="23" ry="1.8" fill="url(#scene-credits-glow)"/>
        <use href="#tree-star" fill="#fffdf3"/><circle r="2.5" fill="#fff"/>
      </g>`);
    const flight = svg.querySelector('.greeting-flight');
    const comet = svg.querySelector('.greeting-comet');
    const reveal = svg.querySelector('#greeting-reveal rect');
    const length = flight.getTotalLength();
    return t => {
      const progress = smooth(clamp(t / .49));
      const distance = length * progress;
      const tip = flight.getPointAtLength(distance);
      const tail = Math.min(42, distance);
      flight.setAttribute('stroke-dasharray', tail + ' ' + (length + 1));
      flight.setAttribute('stroke-dashoffset', tail - distance);
      const opacity = Math.min(1, progress * 18, (1 - progress) * 10);
      flight.setAttribute('opacity', opacity);
      comet.setAttribute('opacity', opacity);
      comet.setAttribute('transform', `translate(${tip.x} ${tip.y})`);
      reveal.setAttribute('width', tip.x);
    };
  }

  function scene(host, index) {
    const [key, kind, description, x, y] = chapters[index];
    const id = 'scene-' + key;
    const svg = document.createElementNS(svgNS, 'svg');
    svg.classList.add('chapter-scene');
    svg.setAttribute('viewBox', '0 0 380 155');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', description);
    svg.innerHTML = `
      <defs>
        <radialGradient id="${id}-glow"><stop stop-color="#fffdeb"/><stop offset=".18" stop-color="#ffe9c2" stop-opacity=".95"/><stop offset=".44" stop-color="#ffd59e" stop-opacity=".42"/><stop offset="1" stop-color="#ffd7a3" stop-opacity="0"/></radialGradient>
      </defs>
      <g transform="translate(${key === 'credits' ? 82 : 0} 0)">
      <g fill="none" stroke="#d5c6cb" stroke-linecap="round">
        <path opacity=".2" d="M8 134q42-1 70-6t69 0m70 0q42-4 65 0t77 1"/>
        <path opacity=".4" d="M94 133q53-4 90 0t85 0"/>
        <path stroke="#e0e0e8" stroke-width="2.2" d="${ribbon}" transform="translate(145 15) scale(.565 .53)"/>
      </g>
      <path d="M202 130h12l-2 5h-8Z" fill="#aa9589"/>
      <g class="decorations">${chapters.slice(0, index + 1).map(step => decoration(step, id)).join('')}</g>
      <g transform="translate(112 130)" stroke="#bfa196" stroke-linejoin="round"><path fill="#755057" d="m0-12 21-1 1 13H0Z"/><path fill="#a77772" d="m0-12-5-4 20-1 6 4-4 4Z"/><path stroke="#ddc3a9" d="M11-9v8"/></g>
      <g class="stool" fill="none" stroke="#b9a499" stroke-width="2"><path d="M-8 0H8M-6 1l-2 13M6 1l2 13M-7 8H7"/></g>
      <g class="decorator" stroke-linecap="round" stroke-linejoin="round">
        <path d="m-4-18-1 14-5 2m12-16 4 15h4" fill="none" stroke="#d3cac3" stroke-width="3.3"/>
        <path d="m-4-37-4 21q6 4 14 0L3-34Z" fill="#738d7a" stroke="#b9c9b9" stroke-width=".9"/>
        <path d="m-4-34-4 9 5 5" fill="none" stroke="#b8c8b7" stroke-width="2.7"/>
        <path d="M-2-45q6-3 7 3l2 3-2 1q-1 5-6 2Z" fill="#e1c4ad"/>
        <path d="M-5-43q-2-9 5-9 6 0 6 7Z" fill="#a96366"/><path d="m-5-43 11-2" stroke="#e6c6bf" stroke-width="2.7"/>
        <path d="m-4-36 7-1m-6 2-5 8" stroke="#e5b9aa" stroke-width="2.5"/>
        <path class="arm" fill="none" stroke="#c1d0be" stroke-width="3.6"/><circle class="hand" r="1.9" fill="#f3d9bd"/>
      </g></g>`;
    host.appendChild(svg);
    const greeting = key === 'credits' ? closingGreeting(svg) : null;
    const layers = Array.from(svg.querySelector('.decorations').children);
    const strands = new Map();
    layers.forEach(layer => {
      const thread = layer.querySelector('.thread');
      if (!thread) return;
      const length = thread.getTotalLength();
      const bulbs = layer.querySelector('.bulbs');
      for (let i = 0; i < 7; i++) {
        const pos = thread.getPointAtLength(length * (i + 0.5) / 7);
        bulbs.insertAdjacentHTML('beforeend', `<g transform="translate(${pos.x} ${pos.y})"><circle r="8" fill="url(#${id}-glow)"/><circle r="1.65"/><circle r=".85" fill="#fffdf3"/></g>`);
      }
      strands.set(layer, { thread, length, bulbs: Array.from(bulbs.children) });
    });
    const active = layers[index], string = strands.get(active);
    const person = svg.querySelector('.decorator'), arm = person.querySelector('.arm');
    const hand = person.querySelector('.hand'), stool = svg.querySelector('.stool');
    function draw(t) {
      if (greeting) {
        greeting(t);
        t = clamp((t - .4) / .6);
      }
      const reach = smooth(clamp(t / .72));
      const release = smooth(clamp((t - .72) / .28));
      const tip = string ? string.thread.getPointAtLength(reach * string.length) : {x, y};
      const rise = Math.max(0, 85 - tip.y);
      const side = index % 2 ? -1 : 1;
      const feet = 132 - rise;
      const bodyX = tip.x - side * (19 + (1 - reach) * 11 + release * 6);
      const handX = 7 + 12 * reach * (1 - release);
      const handY = -26 + (tip.y - feet + 26) * reach * (1 - release);
      person.setAttribute('transform', `translate(${bodyX} ${feet}) scale(${side} 1)`);
      arm.setAttribute('d', `M1 -34 Q5 ${handY + 9} ${handX} ${handY}`);
      hand.setAttribute('cx', handX); hand.setAttribute('cy', handY);
      stool.setAttribute('transform', `translate(${bodyX} ${feet}) scale(1 ${rise / 13})`);
      if (string) {
        string.thread.style.strokeDasharray = string.length;
        string.thread.style.strokeDashoffset = string.length * (1 - reach);
        string.bulbs.forEach((lamp, i) => lamp.setAttribute('opacity', clamp((reach * 7 - i) * 2)));
      } else {
        const carry = t < .72;
        active.setAttribute('transform', `translate(${carry ? bodyX + side * handX : x} ${carry ? feet + handY : y})`);
      }
    }
    return {svg, draw, duration: greeting ? 3900 : 2300};
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const waiting = new Map(), playing = new Map();
  function finish(item) {
    cancelAnimationFrame(playing.get(item));
    playing.delete(item);
    item.draw(1);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const item = waiting.get(entry.target);
      if (!item) continue;
      waiting.delete(entry.target);
      observer.unobserve(entry.target);
      const start = performance.now();
      function tick(now) {
        const t = clamp((now - start) / item.duration);
        if (t === 1 || motion.matches) finish(item);
        else { item.draw(t); playing.set(item, requestAnimationFrame(tick)); }
      }
      playing.set(item, requestAnimationFrame(tick));
    }
  }, {threshold: .4});
  chapters.forEach(([key], index) => {
    const host = document.querySelector('#' + key + ' .chapter-head + .accent-rule');
    if (!host) return;
    const item = scene(host, index);
    if (motion.matches) { finish(item); return; }
    item.draw(0);
    waiting.set(item.svg, item);
    observer.observe(item.svg);
  });
  motion.addEventListener('change', () => {
    if (!motion.matches) return;
    observer.disconnect();
    waiting.forEach(finish); waiting.clear();
    playing.forEach((frame, item) => finish(item));
  });
})();
