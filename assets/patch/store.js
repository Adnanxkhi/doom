import { clean } from './flower.js';
/* Where visitors' flowers are kept. On doom.cool that is a small database;
   in Claude's preview it is the preview's own; with neither, this browser. */
const KEY = 'doom-garden';
const row = (id, v) => v && { id: String(id), f: clean(v.f), x: Math.min(1, Math.max(0, +v.x || 0)), d: Math.min(1, Math.max(0, +v.d || 0)), at: +new Date(v.at || v.created_at || Date.now()) || Date.now() };
const local = {
  shared: false, read: () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } },
  async list() { return this.read().map(v => row(v.id, v)); },
  async plant(v) { const id = 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), all = this.read(); all.push({ id, ...v, at: Date.now() }); try { localStorage.setItem(KEY, JSON.stringify(all.slice(-60))); } catch (e) {} return row(id, { ...v, at: Date.now() }); },
};
const preview = db => ({
  shared: true, c: db.collection('flowers'),
  async list() { const s = await this.c.get(); return s.docs.map(q => row(q.id, q.data())); },
  async plant(v) { const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), o = { f: v.f, x: v.x, d: v.d, at: Date.now() }; await db.doc('flowers/' + id).set(o); return row(id, o); },
});
const remote = (url, key) => {
  const call = async (path, o = {}) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(url + '/rest/v1/' + path, { ...o, signal: c.signal, headers: { apikey: key, 'Content-Type': 'application/json' } }); const j = await r.json().catch(() => null); if (!r.ok) throw Object.assign(new Error(j?.message || 'Garden closed'), { busy: /too many/i.test(j?.message || '') }); return j; } finally { clearTimeout(t); } };
  return { shared: true, async list() { return (await call('flowers?select=id,f,x,d,created_at&order=created_at.desc&limit=600')).map(v => row(v.id, v)); }, async plant(v) { const j = await call('rpc/plant', { method: 'POST', body: JSON.stringify({ f: v.f, x: v.x, d: v.d }) }); return row(j.id, { ...v, at: j.created_at }); } };
};
export async function open(cfg) {
  if (cfg.url && cfg.key && !window.claude?.use) return remote(cfg.url, cfg.key);
  if (window.claude?.use) { const db = await Promise.race([window.claude.use('db'), new Promise(r => setTimeout(r, 8000, null))]).catch(() => null); if (db) return preview(db); }
  return local;
}
