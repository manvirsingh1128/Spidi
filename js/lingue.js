// Cambio lingua: pulsante flottante e menu su tutte le pagine.
// I testi stanno in lingue/<codice>.txt: la riga N traduce la riga N di lingue/it.txt.
(() => {
  const LINGUE = [
    ['it', 'Italiano'], ['en', 'English'], ['es', 'Español'], ['fr', 'Français'],
    ['de', 'Deutsch'], ['pt', 'Português'], ['sq', 'Shqip (Kosovo)'], ['ru', 'Русский'],
    ['zh', '中文'], ['ja', '日本語'], ['ko', '한국어'], ['ar', 'العربية']
  ];
  const AVVISO = 'Il resto di questa pagina è disponibile solo in italiano. Per informazioni chiamaci al 380 434 5469.';
  // pagine con parti non ancora tradotte: qui compare l'avviso
  const PARZIALI = /(privacy|termini)(\.html)?$/;

  const pulisci = (s) => s.replace(/\s+/g, ' ').trim();
  const righe = async (codice) => {
    const r = await fetch(`lingue/${codice}.txt`);
    if (!r.ok) throw new Error(`Lingua non trovata: ${codice}`);
    return (await r.text()).trim().split(/\r?\n/);
  };

  // Testi originali della pagina, per poter tornare all'italiano
  const nodi = [];
  const giro = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (giro.nextNode()) {
    const n = giro.currentNode;
    if (!pulisci(n.data) || n.parentElement.closest('script, style')) continue;
    nodi.push({ n, testo: n.data });
  }
  const rotanti = [...document.querySelectorAll('[data-text]')].map((e) => ({ e, testo: e.dataset.text }));

  // Pulsante e menu
  const box = document.createElement('div');
  box.className = 'lingua';
  box.innerHTML = `
    <button type="button" class="lingua-btn" aria-expanded="false" aria-controls="linguaMenu" aria-label="Cambia lingua">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9s1.3-6.4 3.8-9z"/></svg>
      <span class="lingua-codice">IT</span>
    </button>
    <div class="lingua-menu" id="linguaMenu" data-lenis-prevent hidden>
      <p class="lingua-titolo">Cambia lingua</p>
      <div class="lingua-lista">${LINGUE.map(([c, nome]) => `<button type="button" lang="${c}" data-lingua="${c}">${nome}</button>`).join('')}</div>
    </div>`;
  document.body.append(box);
  const btn = box.querySelector('.lingua-btn');
  const menu = box.querySelector('.lingua-menu');

  const avviso = document.createElement('p');
  avviso.className = 'lingua-avviso';
  avviso.hidden = true;
  if (PARZIALI.test(location.pathname)) document.querySelector('h1').closest('section').after(avviso);

  const apri = (si) => {
    menu.hidden = !si;
    btn.setAttribute('aria-expanded', si);
  };
  btn.addEventListener('click', () => apri(menu.hidden));
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) apri(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) { apri(false); btn.focus(); }
  });

  let richiesta = 0;
  const cambia = async (codice) => {
    const mia = ++richiesta;
    const tr = new Map();
    if (codice !== 'it') {
      const [it, altra] = await Promise.all([righe('it'), righe(codice)]);
      if (mia !== richiesta) return; // nel frattempo è stata scelta un'altra lingua
      it.forEach((r, i) => tr.set(r, altra[i]));
    }
    const traduci = (testo) => {
      const t = pulisci(testo);
      const fase = t.match(/^Fase (\d)$/);
      if (fase && tr.has('Fase')) return `${tr.get('Fase')} ${fase[1]}`;
      return tr.get(t);
    };
    const arabo = codice === 'ar';

    nodi.forEach(({ n, testo }) => {
      const t = traduci(testo);
      // gli spazi attorno al testo servono quando la frase continua in un link
      n.data = t ? testo.match(/^\s*/)[0] + t + testo.match(/\s*$/)[0] : testo;
      if (t && arabo) n.parentElement.dir = 'rtl'; else n.parentElement.removeAttribute('dir');
    });
    rotanti.forEach(({ e, testo }) => { e.dataset.text = traduci(testo) || testo; });

    document.documentElement.lang = codice;
    // etichette delle tabelle su telefono, scritte nel CSS
    ['Specifica', 'Vantaggio'].forEach((v) => {
      const e = tr.get(`${v}:`) || `${v}:`;
      document.documentElement.style.setProperty(`--${v.toLowerCase()}`, JSON.stringify(`${e} `));
    });
    const titolo = tr.get('Cambia lingua') || 'Cambia lingua';
    box.querySelector('.lingua-titolo').textContent = titolo;
    btn.setAttribute('aria-label', titolo);
    box.querySelector('.lingua-codice').textContent = codice.toUpperCase();
    box.querySelectorAll('[data-lingua]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lingua === codice));
    avviso.hidden = codice === 'it';
    avviso.textContent = tr.get(AVVISO) || '';
    avviso.dir = arabo ? 'rtl' : 'ltr';
  };

  menu.addEventListener('click', async (e) => {
    const scelta = e.target.closest('[data-lingua]');
    if (!scelta) return;
    const codice = scelta.dataset.lingua;
    apri(false);
    btn.focus();
    try {
      await cambia(codice);
      // la scelta resta solo su questo dispositivo
      localStorage.setItem('lingua', codice);
    } catch (err) { console.error(err); }
  });

  let salvata = 'it';
  try { salvata = localStorage.getItem('lingua') || 'it'; } catch (err) { /* memoria del browser non disponibile */ }
  cambia(LINGUE.some(([c]) => c === salvata) ? salvata : 'it').catch(console.error);
})();
