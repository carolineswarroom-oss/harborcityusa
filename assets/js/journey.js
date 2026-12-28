/* ONE UNIVERSE. NO SINGLE PATH. "Shuffle Your Journey".
   Static: reads the book list the build wrote into <script type="application/json" id="journey-data">.
   No server, no tracking. The page already shows the count without JavaScript.
   Total Chaos  = a uniformly random order of every counted book (no book missing, none twice).
   Guided Journey = a uniformly random interleaving that keeps each numbered series (and any
                    "read after" pair) in sequence. It is one of many valid paths, not "the" order.
   Share links encode the mode, the book count and a seed: #journey=chaos-39-k2f9a. */
(function (root) {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function randInt(rng, n) { return Math.floor(rng() * n); }

  function totalChaos(ids, rng) {           // Fisher-Yates
    const out = ids.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = randInt(rng, i + 1);
      const t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }

  function guided(chains, rng) {            // uniform interleaving of chains
    const pos = chains.map(() => 0);
    let remaining = chains.reduce((s, c) => s + c.length, 0);
    const out = [];
    while (remaining > 0) {
      let pick = randInt(rng, remaining);
      for (let i = 0; i < chains.length; i++) {
        const left = chains[i].length - pos[i];
        if (pick < left) { out.push(chains[i][pos[i]]); pos[i]++; break; }
        pick -= left;
      }
      remaining--;
    }
    return out;
  }

  function respectsChains(order, chains) {
    const at = new Map(order.map((id, i) => [id, i]));
    return chains.every(c => c.every((id, i) => i === 0 || at.get(c[i - 1]) < at.get(id)));
  }

  function newSeed() {
    if (root.crypto && root.crypto.getRandomValues) {
      const a = new Uint32Array(1); root.crypto.getRandomValues(a); return a[0];
    }
    return Math.floor(Math.random() * 4294967296);
  }

  function makeOrder(data, mode, seed) {
    const rng = mulberry32(seed);
    return mode === 'guided' ? guided(data.chains, rng) : totalChaos(data.works.map(w => w.id), rng);
  }

  function parseHash(hash) {
    const m = /journey=(chaos|guided)-(\d+)-([0-9a-z]+)/.exec(hash || '');
    return m ? { mode: m[1], n: parseInt(m[2], 10), seed: parseInt(m[3], 36) >>> 0 } : null;
  }

  const api = { mulberry32, totalChaos, guided, respectsChains, makeOrder, parseHash };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  function start() {
    const holder = document.getElementById('journey-data');
    if (!holder) return;
    const data = JSON.parse(holder.textContent);
    const byId = new Map(data.works.map(w => [w.id, w]));
    for (const box of document.querySelectorAll('[data-journey]')) {
      const out = box.querySelector('[data-journey-result]');
      const note = box.querySelector('[data-journey-note]');
      const share = box.querySelector('[data-journey-share]');
      const again = box.querySelector('[data-journey-again]');
      let mode = 'chaos', seed = 0;
      box.querySelectorAll('button').forEach(b => { b.disabled = false; b.removeAttribute('title'); });
      function render(fromShare) {
        const order = makeOrder(data, mode, seed);
        const list = document.createElement('ol');
        list.className = 'journey-list';
        for (const id of order) {
          const w = byId.get(id);
          const li = document.createElement('li');
          const a = document.createElement('a'); a.href = w.url; a.textContent = w.title;
          const s = document.createElement('small'); s.textContent = ' ' + w.author + ' \u00b7 ' + w.series;
          li.append(a, s); list.append(li);
        }
        out.replaceChildren(list);
        out.hidden = false;
        if (again) again.hidden = false;
        if (share) share.hidden = false;
        note.textContent = (mode === 'guided'
          ? 'Guided Journey: every numbered series stays in order; everything else is shuffled. One valid path among many.'
          : 'Total Chaos: all ' + order.length + ' books, each exactly once, in a fully random order.')
          + (fromShare ? ' (Opened from a shared link.)' : '');
        out.setAttribute('aria-label', (mode === 'guided' ? 'Guided Journey' : 'Total Chaos') + ' reading order, ' + order.length + ' books');
      }
      function go(m) { mode = m; seed = newSeed(); render(false); }
      box.querySelectorAll('[data-journey-mode]').forEach(b => b.addEventListener('click', () => go(b.dataset.journeyMode)));
      if (again) again.addEventListener('click', () => go(mode));
      if (share) share.addEventListener('click', () => {
        const url = location.href.split('#')[0] + '#journey=' + mode + '-' + data.works.length + '-' + seed.toString(36);
        const done = () => { note.textContent = 'Link to this exact journey copied.'; };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done, () => { history.replaceState(null, '', url); note.textContent = 'Link placed in the address bar.'; });
        } else { history.replaceState(null, '', url); note.textContent = 'Link placed in the address bar.'; }
      });
      const shared = parseHash(location.hash);
      if (shared && box.hasAttribute('data-journey-primary')) {
        if (shared.n === data.works.length) { mode = shared.mode; seed = shared.seed; render(true); }
        else { note.textContent = 'That shared journey was made when the archive held ' + shared.n + ' books. It now holds ' + data.works.length + ', so here is the count instead. Shuffle again for a new path.'; }
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})(typeof window !== 'undefined' ? window : globalThis);
