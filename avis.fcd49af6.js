// Avis des acheteurs (22/12/2026). avis.json ne contient que de vrais avis : chacun vient d'une invitation envoyee apres une
// commande payee et expediee (outils/avis.py). Tant qu'il est vide, rien ne s'affiche nulle part. Regles : L111-7-2 et D111-10
// du code de la consommation (controle, dates, ordre, contrepartie, delai) ; tous les avis se publient, bons ou mauvais.
(function () {
  var T = function (s) { return (window.LECHUZA_T || {})[s] || s; };
  var B = window.LECHUZA_B, $ = function (s) { return document.querySelector(s); }, LOC = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES' }[B.langue] || 'fr-FR';
  function el(nom, classe, texte) { var e = document.createElement(nom); if (classe) e.className = classe; if (texte !== undefined) e.textContent = texte; return e; }
  function jour(d) { return new Intl.DateTimeFormat(LOC, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date(d + 'T12:00:00Z')); }
  function etoiles(n) {
    var e = el('span', 'etoiles'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', String(n).replace('.', B.langue === 'en' ? '.' : ',') + ' ' + T('sur 5'));
    for (var i = 1; i <= 5; i++) { var x = el('i', '', '★'); x.style.setProperty('--plein', Math.max(0, Math.min(1, n - i + 1)) * 100 + '%'); x.setAttribute('aria-hidden', 'true'); e.append(x); }
    return e;
  }
  function cite(t) { return B.langue === 'en' ? '“' + t + '”' : '« ' + t + ' »'; }
  function moyenne(l) { return Math.round(l.reduce(function (s, a) { return s + a.note; }, 0) / l.length * 10) / 10; }
  function resume(l) {
    var p = el('span', 'avis-resume'), m = moyenne(l);
    p.append(etoiles(m), el('span', '', new Intl.NumberFormat(LOC).format(m) + ' ' + T('sur 5') + ' · ' + l.length + ' ' + (l.length > 1 ? T('avis d\'acheteurs') : T('avis d\'acheteur')))); return p;
  }
  function un(a, cat) {
    var d = el('article', 'avis'), o = cat[a.oid], t = el('p', 'avis-tete');
    t.append(etoiles(a.note), el('strong', '', a.prenom + (a.pays ? ', ' + B.nomPays(a.pays) : ''))); d.append(t);
    if (a.texte) { var q = el('p', 'avis-texte', cite(a.texte)); if (a.langue) q.lang = a.langue; d.append(q); }
    var quoi = B.prix().prix[a.art] ? LechuzaCalcul.nom(B.prix(), a.art, B.langue) : '';
    d.append(el('p', 'avis-pied', [quoi + (o ? ' ' + cite(o.titre) : ''), T('Acheté le') + ' ' + jour(a.achat), T('avis publié le') + ' ' + jour(a.date)].filter(Boolean).join(' · ')));
    return d;
  }
  function liste(ou, l) {
    ou.textContent = ''; l.forEach(function (a) { ou.append(un(a, B.catalogue())); });
    var p = el('p', 'avis-regle', T('Avis d\'acheteurs vérifiés, du plus récent au plus ancien.') + ' '), a = el('a', '', T('Comment ces avis sont recueillis')); a.href = 'avis.html#regles'; p.append(a); ou.append(p);
  }
  // Google lit ces donnees sur la page de l'oeuvre ; elles reprennent exactement ce qui est affiche
  function pourGoogle(l, titre, img) {
    var s = el('script'); s.type = 'application/ld+json';
    s.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: titre + ' · Lechuza', image: img, brand: { '@type': 'Brand', name: 'Lechuza' },
      aggregateRating: { '@type': 'AggregateRating', ratingValue: moyenne(l), reviewCount: l.length, bestRating: 5, worstRating: 1 },
      review: l.slice(0, 10).map(function (a) { return { '@type': 'Review', author: { '@type': 'Person', name: a.prenom }, datePublished: a.date, reviewBody: a.texte || undefined, reviewRating: { '@type': 'Rating', ratingValue: a.note, bestRating: 5, worstRating: 1 } }; }) });
    document.head.append(s);
  }

  function montrer(tous) {
    var ici = (new URLSearchParams(location.search).get('o') || '').replace(/-ole$/, '-impuissance').replace(/^paix$/, 'paix-gaza');
    var tete = $('#avis-tete'), bas = $('#avis-boutique'), une = $('#avis-oeuvre'), page = $('#avis-tous');
    if (page) { $('#avis-aucun').hidden = tous.length > 0; if (tous.length) { $('#avis-note').append(resume(tous)); liste(page, tous); } }
    if (!tous.length) return;
    if (tete) { var a = el('a'); a.href = 'avis.html'; a.append(resume(tous)); tete.append(a); tete.hidden = false; }
    if (bas) { liste($('#avis-derniers'), tous.slice(0, 3)); bas.hidden = false; }
    document.querySelectorAll('a.lien-cmd').forEach(function (l) {      // sous chaque article de la boutique, les avis de cette oeuvre
      var o = (new URL(l.href).searchParams.get('o') || '').replace(/-ole$/, '-impuissance').replace(/^paix$/, 'paix-gaza'), v = tous.filter(function (x) { return x.oid === o; }), h = l.closest('.oeuvre').querySelector('h3');
      if (v.length && h) { var n = el('div', 'avis-carte'); n.append(etoiles(moyenne(v)), el('span', '', '(' + v.length + ')')); h.insertAdjacentElement('afterend', n); }
    });
    if (une && ici) {
      var v = tous.filter(function (x) { return x.oid === ici; }), o = B.catalogue()[ici]; if (!v.length || !o) return;
      une.querySelector('h3').after(resume(v)); liste(une.querySelector('.avis-liste'), v); une.hidden = false;
      pourGoogle(v, o.titre, new URL(B.base + o.i, location.href).href);
    }
  }

  // --- la page de l'acheteur invite : avis.html?c=<code recu par courriel>
  function saisir(code) {
    var boite = $('#avis-saisie'), msg = $('#avis-message'), notes = [];
    var dire = function (t) { msg.textContent = t; msg.hidden = false; };
    $('#avis-lecture').hidden = true; $('#avis-donner').hidden = false;
    fetch(B.paiement + '/avis?c=' + encodeURIComponent(code)).then(function (r) { return r.json(); }).then(function (j) {
      if (j.fait) { $('#avis-merci').hidden = false; return; }
      if (!j.articles) { $('#avis-perime').hidden = false; return; }
      $('#avis-prenom').value = j.prenom || '';
      j.articles.forEach(function (a, i) {
        var o = B.catalogue()[a.oid] || {}, f = el('fieldset', 'avis-article'), g = el('div', 'avis-choix'); notes[i] = 0;
        f.append(el('legend', '', LechuzaCalcul.nom(B.prix(), a.art, B.langue) + (o.titre ? ' ' + cite(o.titre) : '')));
        var mots = [T('Très déçu'), T('Déçu'), T('Correct'), T('Content'), T('Ravi')], dit = el('span', 'avis-mot', T('Touchez une étoile'));
        for (var k = 1; k <= 5; k++) (function (k) {
          var b = el('button', '', '★'); b.type = 'button'; b.setAttribute('aria-label', k + ' ' + T('sur 5') + ' : ' + mots[k - 1]); b.setAttribute('aria-pressed', 'false');
          b.onclick = function () { notes[i] = k; dit.textContent = mots[k - 1]; msg.hidden = true; g.querySelectorAll('button').forEach(function (x, n) { x.classList.toggle('plein', n < k); x.setAttribute('aria-pressed', String(n === k - 1)); }); };
          g.append(b);
        })(k);
        g.append(dit); f.append(g);
        var l = el('label', '', T('Ce que vous en pensez (facultatif)')), t = el('textarea'); t.rows = 3; t.maxLength = 1000; l.append(t); f.append(l);
        $('#avis-articles').append(f);
      });
      boite.hidden = false;
      boite.addEventListener('submit', function (e) {
        e.preventDefault(); var b = $('#avis-envoyer'), prenom = $('#avis-prenom').value.trim(); msg.hidden = true;
        if (!notes.some(Boolean)) return dire(T('Touchez les étoiles pour donner une note.'));
        if (!prenom) { $('#avis-prenom').focus(); return dire(T('Il manque votre prénom.')); }
        b.disabled = true; var textes = boite.querySelectorAll('textarea');
        fetch(B.paiement + '/avis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ c: code, prenom: prenom, langue: B.langue, notes: notes.map(function (n, i) { return { i: i, note: n, texte: textes[i].value }; }).filter(function (x) { return x.note; }) }) })
          .then(function (r) { return r.json(); }).then(function (r) { if (!r.ok) throw new Error(r.erreur); boite.hidden = true; $('#avis-merci').hidden = false; $('#avis-donner').scrollIntoView(); })
          .catch(function () { b.disabled = false; dire(T('L\'envoi n\'a pas marché. Réessayez, ou écrivez-nous.')); });
      });
    }).catch(function () { $('#avis-perime').hidden = false; });
  }

  B.pret(function () {
    var c = $('#avis-donner') && new URLSearchParams(location.search).get('c');
    if (c) return saisir(c);
    fetch(B.base + 'avis.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (l) {
      montrer(l.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }));
    }).catch(function () {});
  });
})();
