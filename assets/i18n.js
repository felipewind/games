// Idioma: textos em PT no HTML, tradução em data-en. L(pt, en) para textos dinâmicos.
let LANG = localStorage.getItem('lang') || 'pt';
const L = (pt, en) => LANG === 'en' ? en : pt;
function applyLang() {
  document.documentElement.lang = LANG === 'en' ? 'en' : 'pt-BR';
  document.querySelectorAll('[data-en]').forEach(e => {
    if (e.dataset.pt === undefined) e.dataset.pt = e.innerHTML;
    e.innerHTML = LANG === 'en' ? e.dataset.en : e.dataset.pt;
  });
  window.onLang && window.onLang();
}
addEventListener('DOMContentLoaded', () => {
  const s = document.createElement('select');
  s.id = 'lang'; s.title = 'Idioma / Language';
  s.innerHTML = '<option value="pt">🇧🇷 PT</option><option value="en">🇺🇸 EN</option>';
  s.value = LANG;
  s.onchange = () => { LANG = s.value; localStorage.setItem('lang', LANG); applyLang(); };
  (document.querySelector('.bar') || document.body).appendChild(s);
  applyLang();
});
// PWA: register service worker (site root = parent of assets/)
(s=>{if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register(new URL("../sw.js",s).href,{updateViaCache:"none"}).catch(()=>{}))})(document.currentScript.src);
