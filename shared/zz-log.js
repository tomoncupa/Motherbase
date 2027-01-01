(() => { try {
  const T = window.top, L = T.__lz = T.__lz || [], K = 'smoke-lazyA', n0 = performance.now();
  const id = window.__who = (T.__who_n = (T.__who_n || 0) + 1);
  const who = () => id + ':' + (location.pathname.split('/').slice(-2).join('/') || 'blank');
  const st = v => { try { const r = typeof v === 'string' ? JSON.parse(v) : v; return (r.deleted ? 'DELETED' : 'alive') + ' ' + r.updated_at.slice(17, 23) } catch (e) { return String(v) } };
  const log = (what, v) => L.push(Math.round(T.performance.now() * 10) / 10 + ' ' + who() + ' ' + what + ' ' + st(v));
  const SP = Storage.prototype, s0 = SP.setItem, g0 = SP.getItem, r0 = SP.removeItem;
  SP.setItem = function (k, v) { if (String(k).indexOf(K) > 0) log('LSset', v); return s0.call(this, k, v) };
  SP.getItem = function (k) { const v = g0.call(this, k); if (String(k).indexOf(K) > 0) log('LSget', v); return v };
  SP.removeItem = function (k) { if (String(k).indexOf(K) > 0) log('LSdel', g0.call(this, k)); return r0.call(this, k) };
  const p0 = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (v, k) { if (v && v.key && String(v.key).indexOf(K) === 0) { log('IDBput', v); this.transaction.addEventListener('complete', () => log('IDBdone', v)) } return p0.apply(this, arguments) };
  const B = window.BroadcastChannel;
  window.BroadcastChannel = function (n) { const c = new B(n); c.addEventListener('message', e => { const m = e.data; (m && m.rows || []).forEach(r => { if (r && r.key && String(r.key).indexOf(K) === 0) log('heard', r) }) }); return c };
  window.BroadcastChannel.prototype = B.prototype;
} catch (e) {} })();
