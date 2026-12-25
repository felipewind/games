// Quem Matou?: gerador de casos. Usado pela página e, em segundo plano, como Worker.
// ---------- sorteio do caso ----------
// Cada suspeito passou a noite num cômodo e cada arma estava num cômodo (tudo diferente). O crime foi no cômodo do assassino, com a arma de lá.
// Pista: { s: quem fala (-1 = achado num cômodo, sempre verdade), t: tipo, a, b, v: afirma (1) ou nega (0) }
// Tipos: P pessoa a no cômodo b · W arma a no cômodo b · K assassino é a · C crime no cômodo b · U arma do crime é a
const rnd = n => Math.random() * n | 0, perm = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const TAB = {}; // por n: máscara de bits das permutações em que o item a está no cômodo b
function table(n) {
  if (TAB[n]) return TAB[n];
  const all = [], go = p => { if (p.length === n) all.push(p); else for (let i = 0; i < n; i++) if (!p.includes(i)) go([...p, i]); }; go([]);
  const len = Math.ceil(all.length / 32), at = Array.from({ length: n * n }, () => new Int32Array(len)), full = new Int32Array(len);
  all.forEach((p, i) => { full[i >> 5] |= 1 << (i & 31); p.forEach((b, a) => at[a * n + b][i >> 5] |= 1 << (i & 31)); });
  return TAB[n] = { len, at, full, p: new Int32Array(len), w: new Int32Array(len) };
}
// Respostas (assassino, arma, cômodo) que ainda combinam com as pistas; para ao passar de max.
function answers(n, clues, max = 1e9) {
  const { len, at, full, p, w } = table(n), out = [], hit = (m, x) => { for (let i = 0; i < len; i++) if (m[i] & x[i]) return true; return false; };
  for (let k = 0; k < n; k++) { // supondo k culpado: o que ele disse é falso, o resto é verdade
    let cs = (1 << n) - 1, us = cs, ok = true; p.set(full); w.set(full);
    for (const c of clues) {
      const v = c.s === k ? !c.v : !!c.v;
      if (c.t === 'K') { if ((c.a === k) !== v) { ok = false; break; } }
      else if (c.t === 'C') cs &= v ? 1 << c.b : ~(1 << c.b);
      else if (c.t === 'U') us &= v ? 1 << c.a : ~(1 << c.a);
      else { const m = c.t === 'P' ? p : w, x = at[c.a * n + c.b]; for (let i = 0; i < len; i++) m[i] &= v ? x[i] : ~x[i]; }
    }
    if (ok) for (let c = 0; c < n; c++) if (cs >> c & 1 && hit(p, at[k * n + c]))
      for (let u = 0; u < n; u++) if (us >> u & 1 && hit(w, at[u * n + c])) { out.push([k, u, c]); if (out.length > max) return out; }
  }
  return out;
}
const subsets = (n, k) => { const o = [], go = (i, s) => { if (s.length === k) o.push(s); else for (; i <= n - k + s.length; i++) go(i + 1, [...s, i]); }; go(0, []); return o; };
// Garantia do jogo: sorteia até que QUALQUER escolha de b ações (entre n suspeitos + n cômodos) deixe uma única resposta. Nenhuma escolha de low ações basta.
function makeCase(n, b, low) {
  const sets = subsets(2 * n, b), few = subsets(2 * n, low);
  for (;;) {
    const P = perm(n), W = perm(n), k = rnd(n), room = P[k], u = W.indexOf(room);
    const clue = i => {
      if (i >= n) { const r = i - n, x = Math.random(); // achado no cômodo r
        if (r !== room && x < .25) return { s: -1, t: 'C', b: r, v: 0 };
        const [t, M] = x < .65 ? ['P', P] : ['W', W], a = Math.random() < .6 ? M.indexOf(r) : rnd(n); return { s: -1, t, a, b: r, v: +(M[a] === r) }; }
      for (;;) { const x = Math.random(), a = rnd(n), r = rnd(n), lie = i === k; // depoimento: o assassino sempre mente
        const [t, T] = x < .45 ? ['P', P[a] === r] : x < .75 ? ['W', W[a] === r] : x < .83 ? ['K', a === k] : x < .93 ? ['C', r === room] : ['U', a === u];
        if (t === 'K' && (a === i || T === lie)) continue; // só acusa outra pessoa
        if ((t === 'P' || t === 'W') && !T && Math.random() < .5) continue;
        return { s: i, t, a, b: r, v: +(T !== lie) }; }
    };
    const pair = i => { for (;;) { // cada fonte dá 2 informações que não se desmentem sozinhas
      const x = clue(i), y = clue(i); if (x.t === y.t && (x.a === y.a || x.b === y.b)) continue;
      if (i >= n || answers(n, [{ ...x, s: -1 }, { ...y, s: -1 }, { s: -1, t: 'K', a: i, v: 0 }], 0).length) return [x, y]; } };
    const cl = Array.from({ length: 2 * n }, (_, i) => pair(i)), open = s => answers(n, s.flatMap(i => cl[i]), 1).length > 1;
    let fail = sets.map(open), f = fail.filter(Boolean).length;
    for (let t = 0; t < 200 && f; t++) { const i = rnd(2 * n), old = cl[i], nf = fail.slice(); cl[i] = pair(i); let g = f;
      for (let j = 0; j < sets.length; j++) if (sets[j].includes(i)) { nf[j] = open(sets[j]); g += nf[j] - fail[j]; }
      if (g > f) cl[i] = old; else { f = g; fail = nf; } }
    if (!f && few.every(open)) return { n, b, P, W, k, u, room, cl };
  }
}
if (typeof document === 'undefined' && typeof postMessage === 'function') onmessage = e => postMessage(makeCase(...e.data));
