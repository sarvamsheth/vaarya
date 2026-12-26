// Shop page: filters, and a detail view that opens from the address (#handle), so every piece has a link.
const all = (await (await fetch('data/catalogue.json')).json()).map((p, i) => ({ ...p, i }));
const form = document.querySelector('.filters'), list = document.querySelector('#list'), count = document.querySelector('.count');
const box = document.querySelector('.piece'), title = document.querySelector('h1');
const GOLD = { white: 'white gold', yellow: 'yellow gold', 'two-tone': 'two-tone gold' };
const NAMES = { '': 'All jewelry', rings: 'Rings', pendants: 'Pendants', earrings: 'Earrings', men: 'For men' };
const usd = n => '$' + n.toLocaleString('en-US');
const src = (p, n) => `img/products/${String(p.i).padStart(2, '0')}-${n}.webp`;
const esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const spec = p => `${p.carat.replace('.00', '')} ct${p.black ? ', black diamonds' : ''}, ${GOLD[p.metal]}`;

const params = new URLSearchParams(location.search);
for (const k of ['in', 'metal', 'price', 'sort']) if (params.get(k)) form.elements[k].value = params.get(k);

function show() {
  const f = Object.fromEntries(new FormData(form)), [lo, hi] = (f.price || '0-1e9').split('-').map(Number);
  const got = all.filter(p => (!f.in || p.cat === f.in) && (!f.metal || p.metal === f.metal) && p.price >= lo && p.price <= hi)
    .sort((a, b) => (f.sort ? b.price - a.price : a.price - b.price));
  title.textContent = NAMES[f.in || ''];
  count.textContent = got.length ? `${got.length} ${got.length === 1 ? 'piece' : 'pieces'}` : 'Nothing matches. Try another price or gold color.';
  list.innerHTML = got.map(p => `<li><a class="card" href="#${p.handle}"><span class="shot"><img src="${src(p, 0)}" alt="${esc(p.kind)} in ${GOLD[p.metal]}" width="900" height="900" loading="lazy"><img src="${src(p, 1)}" alt="" width="900" height="900" loading="lazy"></span>
    <span class="name">${esc(p.kind)}</span><span class="price">${usd(p.price)}</span><span class="spec">${spec(p)}${p.available ? '' : ', sold out'}</span></a></li>`).join('');
  const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
  history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
}
form.addEventListener('change', show);
form.addEventListener('submit', e => e.preventDefault());

function open() {
  const p = all.find(x => x.handle === decodeURIComponent(location.hash.slice(1)));
  if (!p) { if (box.open) box.close(); return; }
  const lab = p.title.match(/GIA|AGS|IGI/)?.[0], ask = encodeURIComponent(`${p.kind}, ${p.sku}`);
  const twin = all.find(x => x !== p && x.sku.slice(0, -1) === p.sku.slice(0, -1) && x.metal !== p.metal);
  const shots = Math.min(p.photos.length, 3);
  box.innerHTML = `<div class="photos"><img class="main" src="${src(p, 0)}" alt="${esc(p.kind)} in ${GOLD[p.metal]}" width="900" height="900">
    <div class="thumbs">${Array.from({ length: shots }, (_, n) => `<button type="button" aria-label="Photo ${n + 1}" aria-pressed="${!n}"><img src="${src(p, n)}" alt="" width="900" height="900"></button>`).join('')}</div></div>
    <div class="facts"><h2 id="piece-h">${esc(p.kind)}</h2><p class="price">${usd(p.price)}</p>
    <dl><div><dt>Diamonds</dt><dd>${p.carat.replace('.00', '')} carat total, natural${p.black ? ', black' : ''}</dd></div><div><dt>Metal</dt><dd>14K ${GOLD[p.metal]}</dd></div>${lab ? `<div><dt>Certificate</dt><dd>${lab}</dd></div>` : ''}<div><dt>Model</dt><dd>${esc(p.sku)}</dd></div></dl>
    ${twin ? `<p><a class="link" href="#${twin.handle}">See it in ${GOLD[twin.metal]}</a></p>` : ''}
    ${p.available ? '' : '<p class="out">Sold out right now. Email us to ask when it will be back.</p>'}
    <p class="go"><a class="btn" href="${p.available ? `https://www.vaarya.com/products/${p.handle}` : `mailto:sales@vaarya.com?subject=${ask}`}">${p.available ? 'Buy on vaarya.com' : 'Ask about this piece'}</a>
    ${p.available ? '' : `<a class="link" href="https://www.vaarya.com/products/${p.handle}">View on vaarya.com</a>`}</p>
    <p class="body">${esc(p.body)}</p></div>
    <button type="button" class="close" aria-label="Close">Close</button>`;
  box.querySelectorAll('.thumbs button').forEach((b, n, bs) => b.addEventListener('click', () => {
    box.querySelector('.main').src = src(p, n); bs.forEach(x => x.setAttribute('aria-pressed', x === b));
  }));
  box.querySelector('.close').addEventListener('click', () => box.close());
  if (!box.open) box.showModal();
  box.scrollTop = 0;
}
box.addEventListener('click', e => { if (e.target === box) box.close(); });
box.addEventListener('close', () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); });
addEventListener('hashchange', open);
show(); open();
