// Motor simples de jogos de cartas: pilhas, renderização, arrastar/tocar e desfazer.
const SUITS = '♠♥♦♣', RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const isRed = c => c.s === 1 || c.s === 2;
function newDeck() {
  const d = [];
  for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) d.push({ s, r, up: false });
  for (let i = d.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}
class CardGame {
  constructor(cols, rules) {
    Object.assign(this, rules);
    this.board = document.getElementById('board');
    this.board.style.setProperty('--cols', cols);
    this.piles = []; this.hist = []; this.moves = 0;
    this.board.addEventListener('pointerdown', e => this.down(e));
    document.getElementById('undo').onclick = () => this.undo();
    document.querySelectorAll('.new').forEach(b => b.onclick = () => this.start());
    this.setup(); this.start(); addEventListener('resize', () => this.render()); window.onLang = () => this.render();
  }
  pile(type, x, y) {
    const el = document.createElement('div'), p = { type, el, cards: [], i: this.piles.length };
    el.className = 'pile ' + type; el.dataset.i = p.i;
    el.style.left = `calc(${x} * (var(--w) + var(--g)) + var(--g))`;
    el.style.top = y ? 'calc(var(--h) + var(--g) * 3)' : 'var(--g)';
    this.board.appendChild(el); this.piles.push(p); return p;
  }
  start() {
    this.piles.forEach(p => p.cards = []); this.hist = []; this.moves = 0;
    this.deal(newDeck()); document.getElementById('win').classList.remove('on'); this.render();
  }
  render() {
    for (const p of this.piles) {
      p.el.innerHTML = '';
      const n = p.cards.length, ch = p.el.offsetWidth * 1.4, down = p.cards.filter(c => !c.up).length;
      // espaçamento: usa a altura da tela disponível, sem passar de 30% da carta
      const avail = innerHeight - p.el.getBoundingClientRect().top - ch - 10 + scrollY;
      const step = Math.min(ch * .34, avail / Math.max(n - 1 - down * .6, 1));
      let off = 0;
      p.cards.forEach((c, k) => {
        if (p.type !== 'tab' && k < n - 2) return; // só as de cima (evita sombra acumulada)
        const e = document.createElement('div'), R = RANKS[c.r], S = SUITS[c.s];
        e.className = 'card ' + (c.up ? (isRed(c) ? 'red' : '') : 'down');
        e.innerHTML = `<span>${R}<i>${S}</i></span><b>${c.r > 10 ? `<em>${R}</em>` : ''}${S}</b>`;
        e.dataset.k = k;
        e.style.top = (p.type === 'tab' ? off - 2 : -2) + 'px';
        if (p.type === 'tab') off += c.up ? step : step * .4;
        p.el.appendChild(e);
      });
    }
    document.getElementById('moves').textContent = this.moves + L(' jogadas', ' moves');
    if (this.found().every(p => p.cards.length === 13)) document.getElementById('win').classList.add('on');
  }
  found() { return this.piles.filter(p => p.type === 'found'); }
  save() { this.hist.push(JSON.stringify(this.piles.map(p => p.cards))); if (this.hist.length > 300) this.hist.shift(); }
  undo() { const h = this.hist.pop(); if (!h) return; JSON.parse(h).forEach((c, i) => this.piles[i].cards = c); this.moves++; this.render(); }
  move(from, k, to) {
    this.save(); to.cards.push(...from.cards.splice(k)); this.moves++;
    this.afterMove && this.afterMove(); this.render();
  }
  tryMove(from, k, to) {
    if (to === from || !this.accepts(from.cards.slice(k), to, from)) return false;
    this.move(from, k, to); return true;
  }
  // toque: manda a carta para o melhor destino possível
  auto(from, k) {
    const order = [...this.found(), ...this.piles.filter(p => p.type === 'tab' && p.cards.length),
      ...this.piles.filter(p => p.type === 'tab' && !p.cards.length), ...this.piles.filter(p => p.type === 'cell')];
    return order.some(to => this.tryMove(from, k, to));
  }
  down(e) {
    const ce = e.target.closest('.card'), pe = e.target.closest('.pile');
    if (!pe) return;
    const p = this.piles[pe.dataset.i];
    if (!ce) { this.click && this.click(p, -1); return; }
    const k = +ce.dataset.k;
    if (!this.canDrag(p, k)) { this.click && this.click(p, k); return; }
    const els = [...pe.children].filter(el => +el.dataset.k >= k), x0 = e.clientX, y0 = e.clientY;
    let moved = false;
    const mv = ev => {
      const dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (!moved && Math.hypot(dx, dy) < 6) return;
      moved = true; els.forEach(el => { el.classList.add('drag'); el.style.transform = `translate(${dx}px,${dy}px)`; });
    };
    const up = ev => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
      if (!moved) { if (!(this.click && this.click(p, k))) this.auto(p, k); return; }
      const t = document.elementFromPoint(ev.clientX, ev.clientY), tp = t && t.closest('.pile');
      if (!(tp && this.tryMove(p, k, this.piles[tp.dataset.i]))) this.render();
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  }
}
// regras comuns
const seqOK = cs => cs.every((c, i) => c.up && (!i || (isRed(c) !== isRed(cs[i - 1]) && c.r === cs[i - 1].r - 1)));
const toFound = (cs, to) => { const t = to.cards.at(-1); return cs.length === 1 && (t ? t.s === cs[0].s && cs[0].r === t.r + 1 : cs[0].r === 1); };
const toTab = (cs, to) => { const t = to.cards.at(-1); return t ? t.up && isRed(t) !== isRed(cs[0]) && cs[0].r === t.r - 1 : true; };
