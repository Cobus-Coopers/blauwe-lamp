// De schil om het spel: randkleuren, tips bij het installeren, en updates.
(() => {
  const $ = id => document.getElementById(id), kader = $('spel');
  const onthoud = {
    lees(k) { try { return localStorage.getItem(k); } catch (e) { return '1'; } },
    zet(k) { try { localStorage.setItem(k, '1'); } catch (e) {} }
  };
  const alsApp = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

  // --- Randen krijgen de kleur van het spel ---
  const verf = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const bytes = kleur => {
    verf.clearRect(0, 0, 1, 1); verf.fillStyle = kleur; verf.fillRect(0, 0, 1, 1);
    return [...verf.getImageData(0, 0, 1, 1).data];
  };
  const css = b => `rgb(${b.map(Math.round).join(',')})`;
  const inSpel = () => kader.contentDocument && kader.contentWindow.location.hash.length > 1;
  const kleurOp = y => {
    const w = kader.contentWindow, d = kader.contentDocument;
    if (inSpel()) for (const el of d.elementsFromPoint(w.innerWidth / 2, y)) {
      const s = w.getComputedStyle(el), tinten = /gradient/.test(s.backgroundImage) && s.backgroundImage.match(/rgba?\([^)]*\)/g);
      // Bij een verloop telt de kleur aan de kant van de rand
      for (const k of tinten ? [tinten.at(y < 9 ? 0 : -1), s.backgroundColor] : [s.backgroundColor]) {
        const b = bytes(k);
        if (b[3] > 250) return b.slice(0, 3);
      }
    }
    return bytes(w.getComputedStyle(d.documentElement).getPropertyValue('--wall').trim() || '#f1b63c').slice(0, 3);
  };
  const kleurRanden = () => {
    const w = kader.contentWindow, d = kader.contentDocument;
    if (!d || !d.body || !w.innerWidth || d.querySelector('dialog[open]')) return;
    const b = kleurOp(1), o = kleurOp(w.innerHeight - 2);
    document.documentElement.style.background = css(b);
    $('onder').style.background = css(o);
    // De klok en de batterij zijn wit, dus de bovenrand moet donker genoeg zijn
    const licht = 0.299 * b[0] + 0.587 * b[1] + 0.114 * b[2];
    $('boven').style.background = licht > 110 ? '#6a3a22' : css(b);
  };
  const straks = () => { setTimeout(kleurRanden, 60); setTimeout(kleurRanden, 500); };

  // --- Updates: nooit midden in een spel verversen ---
  let nieuw = false;
  const ververs = () => {
    if (!nieuw || inSpel() || (kader.contentDocument && kader.contentDocument.querySelector('dialog[open]'))) return;
    nieuw = false;
    location.reload();
  };

  const klaarzetten = () => {
    const w = kader.contentWindow, d = kader.contentDocument;
    if (!d || !d.head || d.getElementById('vast-app')) return;
    const stijl = d.createElement('style');
    stijl.id = 'vast-app';
    stijl.textContent = 'html{-webkit-text-size-adjust:100%}body{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}input,textarea{-webkit-user-select:text;user-select:text}input,select,textarea{font-size:max(16px,1em)!important}';
    d.head.append(stijl);
    for (const g of ['click', 'change']) d.addEventListener(g, straks, true);
    for (const g of ['hashchange', 'resize']) w.addEventListener(g, straks);
    w.addEventListener('hashchange', () => setTimeout(ververs, 300));
    d.addEventListener('close', () => setTimeout(ververs, 300), true);
    // Na het typen schuift iOS het scherm soms niet netjes terug
    d.addEventListener('focusout', () => setTimeout(() => scrollTo(0, 0), 100));
    straks();
  };
  kader.addEventListener('load', klaarzetten);
  if (kader.contentDocument && kader.contentDocument.readyState === 'complete' && kader.contentWindow.location.href !== 'about:blank') klaarzetten();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', straks);

  // --- Korte tips, elk één keer ---
  const tip = (sleutel, tekst) => {
    if (onthoud.lees(sleutel)) return;
    $('tip').firstElementChild.textContent = tekst;
    $('tip').hidden = false;
    $('tip').lastElementChild.onclick = () => { $('tip').hidden = true; onthoud.zet(sleutel); };
  };
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!alsApp && apple) tip('schil-tip-installeren', 'Zet Spellenkast op je beginscherm: tik op Deel en kies Zet op beginscherm.');
  if (alsApp && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  if (!isSecureContext) tip('schil-tip-https', 'Open dit adres met https:// ervoor. Anders werkt Spellenkast niet zonder internet.');
  if (!('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  const hadAl = !!sw.controller;
  sw.addEventListener('controllerchange', () => { if (hadAl) { nieuw = true; ververs(); } });
  sw.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const kijk = () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); };
    document.addEventListener('visibilitychange', kijk);
    addEventListener('online', kijk);
  }).catch(e => console.error('Offline bewaren lukt niet:', e));
  sw.ready.then(() => { if (alsApp) tip('schil-tip-offline', 'Klaar! Spellenkast staat nu op dit apparaat en werkt ook zonder internet.'); });
})();
