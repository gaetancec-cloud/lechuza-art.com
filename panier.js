// Page panier (21/12/2026) : articles, quantites, pays de livraison, remise par lot, livraison offerte au seuil,
// poster offert des 10 articles, puis paiement Stripe via le service de paiement (qui recalcule tout).
(function () {
  var T = function (s) { return (window.LECHUZA_T || {})[s] || s; };
  var B = window.LECHUZA_B, C = window.LechuzaCalcul, $ = function (s) { return document.querySelector(s); };
  var RAISONS = { zone: T("Cet article n'est pas livré dans ce pays : retirez-le ou changez de pays."), format: T("Ce format n'existe pas pour cette œuvre."),
    couleur: T("Cette couleur n'est pas livrée dans ce pays."), taille: T('Taille à choisir.'), oeuvre: T('Œuvre introuvable.'), motif: T('Ce motif ne se fait pas sur cet article.') };
  var offert = null;
  // « Pour offrir » (22/12/2026) : le nom et l'adresse de la personne, saisis ici, partent tels quels chez l'imprimeur et
  // sur l'etiquette du transporteur. Gardes le temps de la visite seulement (sessionStorage).
  var ETATS = { US: 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY', CA: 'AB BC MB NB NL NS NT NU ON PE QC SK YT', AU: 'ACT NSW NT QLD SA TAS VIC WA' };
  var CLE_DEST = 'lechuza-destinataire';
  function champs() { return [].slice.call(document.querySelectorAll('#pn-dest [data-d]')); }
  function lireDest() { var d = {}; champs().forEach(function (c) { d[c.getAttribute('data-d')] = c.value.trim(); }); if (!ETATS[B.pays()]) d.etat = ''; return d; }
  function rendreDest() {
    var oui = $('#pn-cadeau').checked, pays = B.pays(), e = $('#pn-etat'), s = e.querySelector('select');
    $('#pn-dest').hidden = !oui; e.hidden = !ETATS[pays];
    if (s.getAttribute('data-pays-etats') !== pays) {
      var garde = s.value || (JSON.parse(sessionStorage.getItem(CLE_DEST) || '{}').etat || ''); s.innerHTML = '<option value=""></option>';
      (ETATS[pays] || '').split(' ').filter(Boolean).forEach(function (x) { var o = document.createElement('option'); o.value = o.textContent = x; s.appendChild(o); });
      s.value = garde; if (s.selectedIndex < 0) s.value = ''; s.setAttribute('data-pays-etats', pays);
    }
    var sel = document.querySelector('.pn-pays select'), nom = sel && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : pays;
    document.querySelector('.pn-dest-pays').textContent = T('Pays de livraison :') + ' ' + nom;
  }
  // Le petit mot (22/12/2026) : propose seulement si un poster est au panier (la carte part avec lui).
  var CLE_MOT = 'lechuza-mot', CLE_CARTE = 'lechuza-carte';
  function lireMot() { return $('#pn-cadeau').checked && $('#pn-mot-oui').checked && !$('#pn-mot-bloc').hidden ? $('#pn-mot').value.trim() : ''; }
  function calcul() {
    var o = { offert: offert }, r = C.calculer(B.prix(), B.catalogue(), B.pays(), B.panier(), o);
    // 22/12/2026, « il ne me propose jamais la carte » : elle etait sous les cinq cases d'adresse. Elle passe au-dessus,
    // des que « pour offrir » est coche ; sans poster au panier, on dit pourquoi elle n'y est pas.
    var offrir = $('#pn-cadeau').checked, sans = r.motPrix === null || r.motPrix === undefined;
    $('#pn-mot-bloc').hidden = !offrir || sans; var non = $('#pn-mot-non'); if (non) non.hidden = !offrir || !sans; // absent d'une page gardee en memoire
    if (r.motPrix) $('#pn-mot-tarif').textContent = '+ ' + B.format(r.motPrix);
    $('#pn-mot-saisie').hidden = !$('#pn-mot-oui').checked;
    $('#pn-mot-compte').textContent = $('#pn-mot').value.length;
    o.mot = $('#pn-cadeau').checked && $('#pn-mot-oui').checked && !$('#pn-mot-bloc').hidden;
    return o.mot ? C.calculer(B.prix(), B.catalogue(), B.pays(), B.panier(), o) : r;
  }
  function manques(noms) {
    champs().forEach(function (c) { c.classList.toggle('manque', noms.indexOf(c.getAttribute('data-d')) >= 0); });
    if (!noms.length) return false;
    var m = $('#pn-message'); m.textContent = T('Complétez le nom et l\'adresse de la personne qui reçoit le cadeau.'); m.hidden = false;
    var c = document.querySelector('#pn-dest .manque'); if (c) c.focus();
    return true;
  }

  function details(l) {
    var p = B.prix(); if (!p.prix[l.art]) return ''; // article qui n'est plus vendu : il doit pouvoir se retirer
    return [C.nom(p, l.art, B.langue), C.couleur(p, l.coul, B.langue), l.taille].filter(Boolean).join(' · ');
  }
  function rendre() {
    var lignes = B.panier(), p = B.prix(), cat = B.catalogue(), liste = $('#panier-lignes');
    $('#panier-vide').hidden = lignes.length > 0; $('#panier-plein').hidden = !lignes.length;
    if (!lignes.length) { liste.innerHTML = ''; return; }
    var r = calcul();
    var parLigne = {}; r.lignes.forEach(function (x) { parLigne[x.i] = x; });
    var erreurs = {}; r.erreurs.forEach(function (e) { erreurs[e.ligne] = e.raison; });
    liste.innerHTML = '';
    lignes.forEach(function (l, i) {
      var x = parLigne[i], d = document.createElement('div'); d.className = 'pn-ligne' + (erreurs[i] ? ' pn-erreur' : '');
      d.innerHTML = '<img alt="" src="' + (p.prix[l.art] ? B.image(l) : l.img || '') + '"><div class="pn-texte"><strong></strong><span class="pn-det"></span>' +
        (erreurs[i] ? '<em class="pn-pb"></em>' : '') + '</div><div class="pn-qte"><button type="button" aria-label="−">−</button><span></span><button type="button" aria-label="+">+</button></div>' +
        '<div class="pn-prix"></div><button type="button" class="pn-retirer">' + T('Retirer') + '</button>';
      if (/^(tee|sweat)$/.test(l.art)) d.querySelector('img').style.background = { blanc: '#f4f3ef', noir: '#1c1c1e', bleunuit: '#1f2940', sable: '#d9c8a9' }[l.coul] || '';
      if (/^cadre-/.test(l.art)) d.querySelector('img').className = 'pn-cadre pn-cadre-' + l.coul;
      d.querySelector('strong').textContent = (cat[l.oid] && cat[l.oid].titre) || l.titre || l.oid;
      d.querySelector('.pn-det').textContent = details(l);
      if (erreurs[i]) d.querySelector('.pn-pb').textContent = RAISONS[erreurs[i]] || erreurs[i];
      d.querySelector('.pn-qte span').textContent = l.qte;
      var bt = d.querySelectorAll('.pn-qte button');
      bt[0].onclick = function () { changer(i, -1); }; bt[1].onclick = function () { changer(i, +1); };
      d.querySelector('.pn-retirer').onclick = function () { retirer(i); };
      if (x) d.querySelector('.pn-prix').innerHTML = (x.unite < x.plein ? '<s>' + B.format(x.plein * x.qte) + '</s> ' : '') + B.format(x.total);
      liste.appendChild(d);
    });
    var env = $('#pn-envies'); if (env && B.envies) B.envies(env, lignes[lignes.length - 1].oid);
    // poster offert
    var bloc = $('#panier-offert');
    bloc.hidden = !r.cadeau;
    if (r.cadeau) {
      var s = $('#offert-choix'), choix = [];
      r.lignes.forEach(function (x) { if (cat[x.oid].p.indexOf('50x70') >= 0 && choix.indexOf(x.oid) < 0) choix.push(x.oid); });
      ['madonne-citrons', 'colombe-chat', 'gingers'].forEach(function (o) { if (cat[o] && choix.indexOf(o) < 0) choix.push(o); });
      s.innerHTML = choix.map(function (o) { return '<option value="' + o + '">' + (cat[o].titre || o).replace(/</g, '&lt;') + '</option>'; }).join('');
      s.value = r.cadeau.oid; s.onchange = function () { offert = s.value; rendre(); };
    }
    var nb = r.nb, lot = p.lots.filter(function (l) { return nb >= l[0]; }).pop();
    $('#pn-avant').textContent = B.format(r.avantRemise);
    $('#pn-remise-ligne').hidden = !r.remise;
    if (r.remise) {
      $('#pn-remise-nom').textContent = r.raison.evenement ? r.raison.evenement[{ fr: 0, en: 1, es: 2 }[B.langue] || 0] + ' −' + r.remise + ' %'
        : T('Remise') + ' ' + lot[0] + ' ' + T('articles et plus') + ' −' + r.remise + ' %';
      $('#pn-remise').textContent = '−' + B.format(r.avantRemise - r.sousTotal);
    }
    $('#pn-hors-cadre').hidden = !r.remiseHorsCadre;
    $('#pn-mot-ligne').hidden = !r.mot; $('#pn-mot-prix').textContent = r.mot ? B.format(r.mot) : '';
    $('#pn-port').textContent = r.port ? B.format(r.port) : T('offerte');
    $('#pn-total').textContent = B.format(r.total);
    var conseils = [];
    if (r.port && r.sousTotal < r.offertDes) conseils.push(T('Livraison offerte dès') + ' ' + B.format(r.offertDes) + ' ' + T("d'articles : ajoutez encore") + ' ' + B.format(r.offertDes - r.sousTotal) + (B.langue === 'en' ? ' more.' : B.langue === 'es' ? ' más.' : '.'));
    var suivant = p.lots.filter(function (l) { return nb < l[0]; })[0];
    var tu = suivant && B.prochainLot && !B.prochainLot(); // l'evenement en cours fait deja mieux que le lot
    if (suivant && !tu) conseils.push(T('Ajoutez') + ' ' + (suivant[0] - nb) + ' ' + (suivant[0] - nb > 1 ? T('articles') : T('article')) + (B.langue === 'fr' ? ' : −' : ': −') + suivant[1] + ' % ' + T('sur le panier.'));
    else if (!suivant && nb < p.cadeau.des) conseils.push(T('Dès') + ' ' + p.cadeau.des + ' ' + T('articles, un poster 50 × 70 cm offert.'));
    $('#pn-conseil').textContent = conseils.join(' '); $('#pn-conseil').hidden = !conseils.length;
    $('#pn-payer').disabled = r.erreurs.length > 0;
    $('#pn-bloque').hidden = !r.erreurs.length;
  }
  // 22/12/2026, « j'appuie sur retirer, impossible » : l'article partait, mais le panier vide restait dessine.
  function retirer(i) {
    var ls = B.panier(); if (!ls[i]) return rendre(); ls.splice(i, 1); B.enregistrer(ls);
    if (!ls.length) { // panier vide : le prochain achat repart de zero, cadeau compris
      localStorage.removeItem('lechuza-cadeau'); [CLE_DEST, CLE_MOT, CLE_CARTE].forEach(function (k) { sessionStorage.removeItem(k); });
      scrollTo(0, 0);
    }
    rendre();
  }
  function changer(i, d) {
    var ls = B.panier(); if (!ls[i]) return rendre(); ls[i].qte = Math.floor(+ls[i].qte) || 1; if (ls[i].qte + d < 1) return retirer(i);
    ls[i].qte = Math.max(1, Math.min(20, ls[i].qte + d)); B.enregistrer(ls); rendre();
  }
  function payer() {
    var b = $('#pn-payer'), msg = $('#pn-message'), cadeau = $('#pn-cadeau').checked, dest = cadeau ? lireDest() : undefined;
    if (cadeau && manques(['nom', 'l1', 'ville'].concat(ETATS[B.pays()] ? ['etat'] : []).filter(function (k) { return !dest[k]; }))) return;
    if (cadeau && $('#pn-mot-oui').checked && !$('#pn-mot-bloc').hidden && !lireMot()) { msg.textContent = T('Écrivez votre mot, ou décochez la carte.'); msg.hidden = false; $('#pn-mot').focus(); return; }
    b.disabled = true; msg.hidden = true; b.textContent = T('Ouverture du paiement…');
    var corps = { pays: B.pays(), langue: B.langue, cadeau: cadeau, destinataire: dest, mot: lireMot() || undefined, offert: offert,
      lignes: B.panier().map(function (l) { return { oid: l.oid, art: l.art, coul: l.coul, taille: l.taille, qte: l.qte, titre: (B.catalogue()[l.oid] || {}).titre || l.titre }; }) };
    fetch(B.paiement + '/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j.url) { location.href = j.url; return; }
        if (j.champs) { manques(j.champs); b.disabled = false; b.textContent = T('Payer en toute sécurité'); return; }
        if (j.essai) { msg.textContent = 'Essai : ' + B.format(j.total, j.devise.toUpperCase()) + ' · ' + j.params.length + ' paramètres prêts pour Stripe.'; msg.hidden = false; window.LECHUZA_ESSAI = j; }
        else { msg.textContent = T('Le paiement n\'a pas pu s\'ouvrir. Réessayez, ou écrivez-nous.'); msg.hidden = false; }
        b.disabled = false; b.textContent = T('Payer en toute sécurité');
      })
      .catch(function () { msg.textContent = T('Le paiement n\'a pas pu s\'ouvrir. Réessayez, ou écrivez-nous.'); msg.hidden = false; b.disabled = false; b.textContent = T('Payer en toute sécurité'); });
  }
  B.pret(function () {
    $('#pn-payer').onclick = payer;
    $('#pn-cadeau').checked = !!JSON.parse(localStorage.getItem('lechuza-cadeau') || 'false');
    $('#pn-cadeau').onchange = function () { localStorage.setItem('lechuza-cadeau', JSON.stringify(this.checked)); rendreDest(); rendre(); };
    $('#pn-mot').value = sessionStorage.getItem(CLE_MOT) || '';
    $('#pn-mot-oui').checked = sessionStorage.getItem(CLE_CARTE) === '1';
    $('#pn-mot-oui').onchange = function () { sessionStorage.setItem(CLE_CARTE, this.checked ? '1' : ''); rendre(); };
    $('#pn-mot').addEventListener('input', function () { sessionStorage.setItem(CLE_MOT, this.value); rendre(); });
    var garde = JSON.parse(sessionStorage.getItem(CLE_DEST) || '{}');
    champs().forEach(function (c) {
      if (c.tagName === 'INPUT') c.value = garde[c.getAttribute('data-d')] || '';
      c.addEventListener('input', function () { c.classList.remove('manque'); sessionStorage.setItem(CLE_DEST, JSON.stringify(lireDest())); });
    });
    document.addEventListener('lechuza-pays', function () { rendre(); rendreDest(); });
    rendreDest();
    rendre();
    // Panier change dans un autre onglet, ou page retrouvee par « retour » : on redessine ce qui est vraiment au panier.
    var redessiner = function () { B.compteur(); rendre(); };
    addEventListener('storage', function (e) { if (!e.key || e.key === 'lechuza-panier') redessiner(); });
    addEventListener('pageshow', function (e) { if (e.persisted) redessiner(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) redessiner(); });
  });
})();
