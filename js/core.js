// Shared data and helpers. Nothing here knows about a particular bank or card.
export const $ = id => document.getElementById(id);
// the app's name, and the one city its data covers today
export const APP = 'Perkistan';
export const CITY = { name: 'Lahore', at: [31.5, 74.33] };
export const ALL = '1234567';
export const DAY = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const rs = n => 'Rs\u00a0' + Math.round(n).toLocaleString('en-US');
export const when = d => d === ALL ? 'Every day' : d.length === 1 ? DAY[d] + ' only' : [...d].map(x => DAY[x]).join(', ');
export const link = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener">${text}</a>`;

const now = new Date(), pad = n => String(n).padStart(2, '0');
export const today = String(now.getDay() || 7);
const ISO = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
export const daysLeft = e => Math.round((new Date(e + 'T00:00') - new Date(ISO + 'T00:00')) / 864e5);
export const date = e => new Date(e + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// small things remembered on this phone only
export const mem = {
  get(k, or) { try { return JSON.parse(localStorage.getItem(k)) ?? or } catch { return or } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
};

const json = async u => { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); return r.json() };
export let places = [], cards = [];
export const card = id => cards.find(c => c.id === id);
export async function loadBase() {
  [places, cards] = await Promise.all([json('data/places.json'), json('data/cards.json')]);
}

// offers of one card, loaded only when that card is needed: Map of place name -> offer
const files = {}, ready = {};
export function loadOffers(id) {
  return files[id] ??= json(`data/offers/${id}.json`).then(f => {
    const m = new Map();
    for (const [name, [off, days, cap, note, end = f.end]] of Object.entries(f.offers))
      m.set(name, { card: id, off, days, cap, note, end, over: !!end && end < ISO });
    return ready[id] = m;
  }).catch(e => { delete files[id]; throw e });
}
// benefits of one card, loaded only on the Perks page
const gives = {};
export const loadPerks = async id => gives[id] ??= await json(`data/perks/${id}.json`);
export const perks = id => gives[id];
export const offers = id => ready[id] ?? new Map();

// straight-line kilometres between two [latitude, longitude] points
export const km = (a, b) => {
  const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r;
  return Math.hypot(x, y) * 6371;
};

// rupees saved on a bill; without a bill, rank by percent and then by maximum
export const saving = (o, bill) => Math.min(bill * o.off / 100, o.cap || Infinity);
export const best = bill => (a, b) => (bill ? saving(b, bill) - saving(a, bill) : 0) || b.off - a.off || (b.cap || 0) - (a.cap || 0);

// the cards this person has
export const mine = {
  ids: null,
  load() { const v = mem.get('lahore-cards', null); this.ids = v && v.filter(card) },
  save(ids) { this.ids = ids; mem.set('lahore-cards', ids) },
  // until cards are chosen, use every card
  active() { return this.ids?.length ? this.ids : cards.map(c => c.id) }
};
