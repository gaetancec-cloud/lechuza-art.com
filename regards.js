// CE QUE LES VISITEURS REGARDENT (28/12/2026). Ses mots : « il me faut plus de statistiques, les tableaux ou visuels les
// plus regardés, la boutique, les articles ; pouvoir évoluer en comprenant la tendance des gens ».
// Des totaux par jour et par oeuvre, jamais « qui » : ni cookie, ni identifiant, rien n'est garde sur l'appareil.
//   vu       l'oeuvre est restee deux secondes a l'ecran        agrandi  elle a ete ouverte en grand, une seconde au moins
//   vitrine  l'article est reste deux secondes a l'ecran        ouvert   l'article a ete ouvert pour etre choisi
//   panier   il a ete ajoute au panier                          payer    le client est parti vers le paiement
// Une oeuvre compte une fois par page ouverte. Les autres scripts deposent dans window.LECHUZA_G, meme avant celui-ci.
(function () {
  var s = document.currentScript.dataset.service, ici = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  if (!s || (ici && !/^http:\/\/127/.test(s)) || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  var lot = [], deja = {}, attente = null;
  function partir() {
    clearTimeout(attente); attente = null; if (!lot.length) return;
    fetch(s + '/g', { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', body: JSON.stringify({ l: lot.splice(0, 80) }) }).catch(function () {});
  }
  function noter(quoi, nom) {
    var cle = quoi + ' ' + nom; if (deja[cle] && quoi !== 'panier') return; deja[cle] = 1; lot.push([quoi, nom]);
    if (quoi === 'panier' || quoi === 'payer') partir(); else if (!attente) attente = setTimeout(partir, 10000);
  }
  var enGrand = null;
  function recevoir(g) {
    if (g[0] !== 'agrandi') { noter(g[0], g[1]); return; }
    clearTimeout(enGrand); enGrand = g[1] ? setTimeout(function () { noter('agrandi', g[1]); }, 1000) : null;   // passer vite n'est pas regarder
  }
  var avant = window.LECHUZA_G || []; window.LECHUZA_G = { push: recevoir }; avant.forEach(recevoir);

  if (window.IntersectionObserver) {
    var minuteurs = new Map();
    var oeil = new IntersectionObserver(function (l) {
      l.forEach(function (e) {
        clearTimeout(minuteurs.get(e.target));
        if (e.intersectionRatio >= 0.6) minuteurs.set(e.target, setTimeout(function () { oeil.unobserve(e.target); if (!document.hidden) noter(e.target.regard[0], e.target.regard[1]); }, 2000));
      });
    }, { threshold: [0, 0.6] });
    document.querySelectorAll('.article.lien-cmd img, .oeuvre .cadre img, .grille-sculptures img, .mosaique img, .numeriques img, .bande-portraits img, .triptyque img').forEach(function (img) {
      var carte = img.closest('.oeuvre'), lien = img.closest('a.lien-cmd') || (carte && carte.querySelector('a.lien-cmd'));
      if (lien) { var q = new URL(lien.href).searchParams; img.regard = ['vitrine', (q.get('s') || 'poster') + '|' + (q.get('o') || '').replace(/-ole$/, '-impuissance').replace(/^paix$/, 'paix-gaza')]; }
      else img.regard = ['vu', img.getAttribute('src').split('/').pop().replace(/\.[a-z]+$/i, '').toLowerCase().replace(/[^a-z0-9-]/g, '-')];
      oeil.observe(img);
    });
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) partir(); });
  addEventListener('pagehide', partir);
})();
