// Boutique Lechuza, commun a toutes les pages (21/12/2026) : pays de livraison du visiteur (devine, modifiable),
// prix affiches dans sa monnaie, panier garde dans le navigateur, bouton « Panier » dans l'en-tete.
(function () {
  var T = function (s) { return (window.LECHUZA_T || {})[s] || s; };
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/boutique(\.\w+)?\.js(\?.*)?$/, '');
  var LANGUE = (document.documentElement.lang || 'fr').slice(0, 2);
  var LOCALE = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES' }[LANGUE] || 'fr-FR';
  // le service de paiement (Cloudflare Worker) ; en local, celui de « wrangler dev »
  var PAIEMENT = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? 'http://127.0.0.1:8787' : 'https://lechuza-paiement.lechuza-art.workers.dev';
  var FUSEAUX = { 'Europe/London': 'GB', 'Europe/Paris': 'FR', 'Europe/Berlin': 'DE', 'Europe/Madrid': 'ES', 'Europe/Rome': 'IT', 'Europe/Brussels': 'BE',
    'Europe/Amsterdam': 'NL', 'Europe/Zurich': 'CH', 'Europe/Lisbon': 'PT', 'Europe/Vienna': 'AT', 'Europe/Dublin': 'IE', 'Europe/Monaco': 'MC',
    'Asia/Tokyo': 'JP', 'Asia/Shanghai': 'CN', 'Asia/Hong_Kong': 'HK', 'Asia/Seoul': 'KR', 'Asia/Singapore': 'SG', 'Asia/Taipei': 'TW',
    'Pacific/Auckland': 'NZ', 'America/Sao_Paulo': 'BR', 'America/Mexico_City': 'MX', 'America/Port-au-Prince': 'HT' };
  var prix = null, catalogue = null, attente = [];

  function deviner() {
    var tz = '';
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (FUSEAUX[tz]) return FUSEAUX[tz];
      if (/^Australia\//.test(tz)) return 'AU';
      if (/^America\/(Toronto|Vancouver|Montreal|Edmonton|Winnipeg|Halifax|Regina|St_Johns)/.test(tz)) return 'CA';
      if (/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky)|^Pacific\/Honolulu/.test(tz)) return 'US';
    } catch (e) {}
    // 22/12 : un fuseau europeen ne mene jamais hors d'Europe (un navigateur francais qui declare aussi « en-US »
    // ne doit pas afficher des dollars) ; a defaut, la langue de la page decide
    var europe = /^Europe\//.test(tz || ''), horsEurope = { US: 1, CA: 1, AU: 1, NZ: 1, JP: 1, CN: 1, KR: 1, HK: 1, SG: 1, TW: 1, BR: 1, MX: 1, IN: 1 };
    var langs = navigator.languages || [navigator.language || ''];
    for (var i = 0; i < langs.length; i++) {
      var m = /-([A-Z]{2})$/i.exec(langs[i]); if (!m) continue;
      var r = m[1].toUpperCase(); if (europe && horsEurope[r]) continue; return r;
    }
    return LANGUE === 'es' ? 'ES' : LANGUE === 'en' ? (europe ? 'IE' : 'US') : 'FR';
  }
  function lire(cle, defaut) { try { var v = JSON.parse(localStorage.getItem(cle)); return v === null ? defaut : v; } catch (e) { return defaut; } }
  function ecrire(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) {} }

  var B = window.LECHUZA_B = {
    base: BASE, langue: LANGUE, paiement: PAIEMENT,
    pret: function (f) { if (prix) f(); else attente.push(f); },
    prix: function () { return prix; }, catalogue: function () { return catalogue; },
    pays: function () {
      var p = lire('lechuza-pays', null);
      if (!p || !prix || !LechuzaCalcul.zoneDe(prix, p)) { p = deviner(); if (prix && !LechuzaCalcul.zoneDe(prix, p)) p = 'FR'; }
      return p;
    },
    choisirPays: function (p) { ecrire('lechuza-pays', p); B.rafraichir(); document.dispatchEvent(new CustomEvent('lechuza-pays')); },
    zone: function () { return LechuzaCalcul.zoneDe(prix, B.pays()); },
    devise: function () { return prix.zones[B.zone()].devise; },
    format: function (mineur, devise) {
      devise = devise || B.devise(); var d = prix.decimales[devise]; d = d === undefined ? 2 : d;
      var v = mineur / Math.pow(10, d), entier = Math.round(v) === v;
      return new Intl.NumberFormat(LOCALE, { style: 'currency', currency: devise, minimumFractionDigits: entier ? 0 : d, maximumFractionDigits: d }).format(v);
    },
    // prix plein d'un article dans la zone (unites mineures), ou null s'il n'y est pas vendu
    prixDe: function (art, coul) {
      var z = B.zone(), p = LechuzaCalcul.prixListe(prix, art, z, B.pays());
      if (p === undefined) return null;
      if (coul !== undefined ? !LechuzaCalcul.couleurLivree(prix, art, coul || '-', z, B.pays()) : !B.couleursDe(art).length) return null;
      return LechuzaCalcul.mineur(prix, prix.zones[z].devise, p);
    },
    couleursDe: function (art) { var z = B.zone(); return Object.keys(prix.dispo[art] || {}).filter(function (c) { return LechuzaCalcul.couleurLivree(prix, art, c, z, B.pays()); }); },
    nomPays: function (p) { var g = prix.regions && prix.regions[p]; if (g) return g.nom[{ fr: 0, en: 1, es: 2 }[LANGUE] || 0]; try { return new Intl.DisplayNames([LANGUE], { type: 'region' }).of(p); } catch (e) { return p; } },
    panier: function () { var v = lire('lechuza-panier', []); v = Array.isArray(v) ? v.filter(function (l) { return l && l.oid && l.art; }) : []; v.forEach(function (l) { l.pour = /^p\d{1,3}$/.test(l.pour) ? l.pour : ''; }); return v; },
    // Les personnes a qui l'on offre (22/12/2026 : « envoyer un cadeau a plusieurs adresses, plus une partie perso, un seul
    // paiement ») : { id, nom, l1, l2, cp, ville, etat, tel, mot, carte }. Un article du panier porte l'id (l.pour).
    PERSONNES: 8,
    personnes: function () {
      var v; try { v = JSON.parse(sessionStorage.getItem('lechuza-personnes')); } catch (e) {}
      v = Array.isArray(v) ? v.filter(function (p) { return p && /^p\d{1,3}$/.test(p.id); }) : [];
      var servies = {}; B.panier().forEach(function (l) { if (l.pour) servies[l.pour] = 1; });
      Object.keys(servies).forEach(function (id) { if (!v.some(function (p) { return p.id === id; })) v.push({ id: id }); });
      v = v.filter(function (p) { return servies[p.id] || p.nom || p.l1; }); // une personne sans nom ni article s'oublie
      return v.sort(function (a, b) { return a.id.slice(1) - b.id.slice(1); });
    },
    garderPersonne: function (p) {
      var v = B.personnes().filter(function (x) { return x.id !== p.id; }); v.push(p);
      try { sessionStorage.setItem('lechuza-personnes', JSON.stringify(v)); } catch (e) {}
    },
    nouvellePersonne: function () { var n = 0; B.personnes().forEach(function (p) { n = Math.max(n, +p.id.slice(1)); }); return { id: 'p' + (n + 1) }; },
    nomPersonne: function (id) {
      var v = B.personnes(), k = v.findIndex(function (p) { return p.id === id; }), nom = k >= 0 && (v[k].nom || '').trim();
      return nom || T('Personne') + ' ' + ((k < 0 ? v.length : k) + 1);
    },
    enregistrer: function (lignes) { ecrire('lechuza-panier', lignes); B.compteur(); },
    ajouter: function (l) {
      var lignes = B.panier(), meme = lignes.filter(function (x) { return x.oid === l.oid && x.art === l.art && x.coul === l.coul && x.taille === l.taille && x.pour === (l.pour || ''); })[0];
      if (meme) meme.qte = Math.min(20, meme.qte + l.qte); else lignes.push(l);
      B.enregistrer(lignes);
    },
    compte: function () { return B.panier().reduce(function (s, l) { return s + l.qte; }, 0); },
    // la remise du prochain article, dite seulement si elle fait mieux que l'evenement en cours
    prochainLot: function () {
      var nb = B.compte(), ev = LechuzaCalcul.evenement(prix, B.zone()), deja = ev ? ev.remise : 0;
      var s = prix.lots.filter(function (l) { return nb < l[0] && l[1] > deja; })[0]; if (!s) return '';
      return T('Ajoutez') + ' ' + (s[0] - nb) + ' ' + (s[0] - nb > 1 ? T('articles') : T('article')) + (LANGUE === 'fr' ? ' : −' : ': −') + s[1] + ' % ' + T('sur le panier.');
    },
    compteur: function () {
      var n = B.compte();
      document.querySelectorAll('.bouton-panier b').forEach(function (b) { b.textContent = n; b.hidden = !n; });
    },
    // image d'un article : l'oeuvre (poster, textile) ou la photo d'exemple du chapeau
    image: function (l) {
      var m = { 'casquette-brodee': l.oid === 'logo' ? 'casquette-brodee-logo' : (l.coul === 'noir' ? 'casquette-brodee-noire' : 'casquette-brodee-bedouine'),
        'casquette-imprimee': l.coul === 'filet' ? 'casquette-filet' : 'casquette-imprimee', 'bob-brode': 'bob-brode', 'bob-imprime': 'bob-imprime',
        'bonnet-brode': l.oid === 'logo' ? 'bonnet-logo' : 'bonnet-brode' }[l.art];
      return BASE + (m ? 'img/vif/chapeau-' + m + '.jpg' : l.img);
    },
    // ce que ce pays a de particulier, dit sous le choix du pays, avant tout achat
    notePays: function () {
      var p = B.pays(), s = (prix.supplements || {})[p], t = [], NOMS = { textile: T('t-shirt ou sweat'), chapeau: T('casquette, bob ou bonnet'), poster: T('poster'), cadre: T('poster encadré') };
      if (lire('lechuza-pays', null) === null) { var d = deviner(); if (!LechuzaCalcul.zoneDe(prix, d)) t.push(T('Nous ne livrons pas encore ce pays :') + ' ' + B.nomPays(d) + '.'); }
      if (s) t.push(T('Destination éloignée, supplément de livraison par adresse :') + ' ' + Object.keys(NOMS).filter(function (f) { return s[f]; }).map(function (f) { return NOMS[f] + ' ' + B.format(LechuzaCalcul.mineur(prix, B.devise(), s[f])); }).join(', ') + '.');
      var iles = Object.keys(prix.regions || {}).filter(function (k) { return prix.regions[k].de === p; }).map(B.nomPays);
      if (iles.length) t.push(iles.join(', ') + ' : ' + T('à choisir à part dans la liste.'));
      if ((prix.relais || {})[p]) t.push(T('Dans ce pays, les posters sont remis en point relais.'));
      return t.join(' ');
    },
    rafraichir: function () {
      if (!prix) return;
      document.querySelectorAll('.note-pays').forEach(function (el) { el.textContent = B.notePays(); el.hidden = !el.textContent; });
      document.querySelectorAll('[data-prix]').forEach(function (el) {
        var v = B.prixDe(el.getAttribute('data-prix')), carte = el.closest('.oeuvre, .article, .regard');
        el.textContent = v === null ? T('Non livré dans ce pays') : B.format(v);
        el.classList.toggle('indispo', v === null); if (carte) carte.classList.toggle('indispo', v === null);
      });
      var Z = prix.zones[B.zone()], dev = Z.devise, mi = function (x) { return LechuzaCalcul.mineur(prix, dev, x); };
      document.querySelectorAll('[data-port]').forEach(function (el) { el.textContent = B.format(mi(Z.port)); });
      document.querySelectorAll('[data-offert]').forEach(function (el) { el.textContent = B.format(mi(Z.offert)); });
      document.querySelectorAll('[data-delai]').forEach(function (el) { el.textContent = Z.delai[0] + '–' + Z.delai[1]; });
      document.querySelectorAll('[data-nom-pays]').forEach(function (el) { el.textContent = B.nomPays(B.pays()); });
      document.querySelectorAll('select[data-pays]').forEach(function (s) { s.value = B.pays(); });
      var ev = LechuzaCalcul.evenement(prix, B.zone());
      document.querySelectorAll('[data-evenement]').forEach(function (el) {
        el.hidden = !ev; if (ev) el.textContent = ev.nom[{ fr: 0, en: 1, es: 2 }[LANGUE] || 0] + ' : −' + ev.remise + ' %';
      });
    },
    remplirPays: function (s) {
      var liste = [];
      Object.keys(prix.zones).forEach(function (z) { prix.zones[z].pays.forEach(function (p) { liste.push([B.nomPays(p), p]); }); });
      Object.keys(prix.regions || {}).forEach(function (p) { if (LechuzaCalcul.zoneDe(prix, p)) liste.push([B.nomPays(p), p]); });
      liste.sort(function (a, b) { return a[0].localeCompare(b[0], LANGUE); });
      s.innerHTML = liste.map(function (x) { return '<option value="' + x[1] + '">' + x[0] + '</option>'; }).join('');
      s.value = B.pays(); var n = document.createElement('small'); n.className = 'note-pays'; s.parentNode.insertAdjacentElement('afterend', n); s.onchange = function () { B.choisirPays(s.value); };
    },
  };

  function entete() {
    var b = document.querySelector('.bouton-boutique');
    if (!b || document.querySelector('.bouton-panier')) return;
    var a = document.createElement('a'); a.className = 'bouton-panier'; a.href = 'panier.html';
    a.setAttribute('aria-label', T('Panier'));
    a.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8zm3 0a3 3 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><b hidden>0</b>';
    b.parentNode.insertBefore(a, b.nextSibling);
    B.compteur();
  }

  function demarrer() {
    entete();
    var langueJson = LANGUE === 'fr' ? '' : LANGUE + '/';
    Promise.all([fetch(BASE + 'prix.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }),
                 fetch(BASE + langueJson + 'oeuvres.json', { cache: 'no-cache' }).then(function (r) { return r.json(); })]).then(function (d) {
      prix = d[0]; catalogue = {};
      d[1].forEach(function (o) { catalogue[o.id] = { p: o.posters, m: o.motif || '', i: o.img.replace(/^(\.\.\/)+/, ''), titre: o.titre, f: o.fond, g: o.garde, c: o.couleurs }; });
      // avant le 22/12 midi, « pour offrir » valait pour tout le panier ; c'est maintenant dit article par article (l.pour)
      if (lire('lechuza-cadeau', null) !== null) {
        if (lire('lechuza-cadeau', null) === true) B.enregistrer(B.panier().map(function (l) { if (!l.pour) l.pour = 'p1'; return l; }));
        localStorage.removeItem('lechuza-cadeau');
      }
      try {
        var seule = JSON.parse(sessionStorage.getItem('lechuza-destinataire') || 'null'), mot = sessionStorage.getItem('lechuza-mot'), carte = sessionStorage.getItem('lechuza-carte');
        if (seule || mot || carte) { seule = seule || {}; seule.id = 'p1'; seule.mot = mot || ''; seule.carte = carte === '1'; B.garderPersonne(seule); }
        ['lechuza-destinataire', 'lechuza-mot', 'lechuza-carte'].forEach(function (k) { sessionStorage.removeItem(k); });
      } catch (e) {}
      document.querySelectorAll('select[data-pays]').forEach(B.remplirPays);
      if (document.getElementById('merci')) { B.enregistrer([]); sessionStorage.removeItem('lechuza-personnes'); sessionStorage.removeItem('lechuza-destinataire'); sessionStorage.removeItem('lechuza-mot'); sessionStorage.removeItem('lechuza-carte'); }
      B.rafraichir();
      attente.splice(0).forEach(function (f) { f(); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
