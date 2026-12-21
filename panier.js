// Page panier (21/12/2026) : articles, quantites, pays de livraison, remise par lot, livraison offerte au seuil,
// poster offert des 10 articles, puis paiement Stripe via le service de paiement (qui recalcule tout).
(function () {
  var T = function (s) { return (window.LECHUZA_T || {})[s] || s; };
  var B = window.LECHUZA_B, C = window.LechuzaCalcul, $ = function (s) { return document.querySelector(s); };
  var RAISONS = { zone: T("Cet article n'est pas livré dans ce pays : retirez-le ou changez de pays."), format: T("Ce format n'existe pas pour cette œuvre."),
    couleur: T("Cette couleur n'est pas livrée dans ce pays."), taille: T('Taille à choisir.'), oeuvre: T('Œuvre introuvable.'), motif: T('Ce motif ne se fait pas sur cet article.') };
  var offert = null;

  function details(l) {
    var p = B.prix();
    return [C.nom(p, l.art, B.langue), C.couleur(p, l.coul, B.langue), l.taille].filter(Boolean).join(' · ');
  }
  function rendre() {
    var lignes = B.panier(), p = B.prix(), cat = B.catalogue(), liste = $('#panier-lignes');
    $('#panier-vide').hidden = lignes.length > 0; $('#panier-plein').hidden = !lignes.length;
    if (!lignes.length) return;
    var r = C.calculer(p, cat, B.pays(), lignes, { offert: offert });
    var parLigne = {}; r.lignes.forEach(function (x) { parLigne[x.i] = x; });
    var erreurs = {}; r.erreurs.forEach(function (e) { erreurs[e.ligne] = e.raison; });
    liste.innerHTML = '';
    lignes.forEach(function (l, i) {
      var x = parLigne[i], d = document.createElement('div'); d.className = 'pn-ligne' + (erreurs[i] ? ' pn-erreur' : '');
      d.innerHTML = '<img alt="" src="' + B.image(l) + '"><div class="pn-texte"><strong></strong><span class="pn-det"></span>' +
        (erreurs[i] ? '<em class="pn-pb"></em>' : '') + '</div><div class="pn-qte"><button type="button" aria-label="−">−</button><span></span><button type="button" aria-label="+">+</button></div>' +
        '<div class="pn-prix"></div><button type="button" class="pn-retirer" aria-label="' + T('Retirer') + '">×</button>';
      if (/^(tee|sweat)$/.test(l.art)) d.querySelector('img').style.background = { blanc: '#f4f3ef', noir: '#1c1c1e', bleunuit: '#1f2940', sable: '#d9c8a9' }[l.coul] || '';
      d.querySelector('strong').textContent = (cat[l.oid] && cat[l.oid].titre) || l.titre || l.oid;
      d.querySelector('.pn-det').textContent = details(l);
      if (erreurs[i]) d.querySelector('.pn-pb').textContent = RAISONS[erreurs[i]] || erreurs[i];
      d.querySelector('.pn-qte span').textContent = l.qte;
      var bt = d.querySelectorAll('.pn-qte button');
      bt[0].onclick = function () { changer(i, -1); }; bt[1].onclick = function () { changer(i, +1); };
      d.querySelector('.pn-retirer').onclick = function () { var ls = B.panier(); ls.splice(i, 1); B.enregistrer(ls); rendre(); };
      if (x) d.querySelector('.pn-prix').innerHTML = (x.unite < x.plein ? '<s>' + B.format(x.plein * x.qte) + '</s> ' : '') + B.format(x.total);
      liste.appendChild(d);
    });
    // poster offert
    var bloc = $('#panier-offert');
    bloc.hidden = !r.cadeau;
    if (r.cadeau) {
      var s = $('#offert-choix'), choix = [];
      r.lignes.forEach(function (x) { if (cat[x.oid].p.indexOf('50x70') >= 0 && choix.indexOf(x.oid) < 0) choix.push(x.oid); });
      ['hiver-cote-azur', 'colombe-chat', 'num-mer-jolie'].forEach(function (o) { if (cat[o] && choix.indexOf(o) < 0) choix.push(o); });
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
    $('#pn-port').textContent = r.port ? B.format(r.port) : T('offerte');
    $('#pn-total').textContent = B.format(r.total);
    var conseils = [];
    if (r.port && r.sousTotal < r.offertDes) conseils.push(T('Plus que') + ' ' + B.format(r.offertDes - r.sousTotal) + ' ' + T('pour la livraison offerte.'));
    var suivant = p.lots.filter(function (l) { return nb < l[0]; })[0];
    if (suivant) conseils.push(T('Ajoutez') + ' ' + (suivant[0] - nb) + ' ' + T(suivant[0] - nb > 1 ? 'articles' : 'article') + ' : −' + suivant[1] + ' % ' + T('sur tout le panier.'));
    else if (nb < p.cadeau.des) conseils.push(T('Dès') + ' ' + p.cadeau.des + ' ' + T('articles, un poster 50 × 70 cm offert.'));
    $('#pn-conseil').textContent = conseils.join(' '); $('#pn-conseil').hidden = !conseils.length;
    $('#pn-payer').disabled = r.erreurs.length > 0;
    $('#pn-bloque').hidden = !r.erreurs.length;
  }
  function changer(i, d) {
    var ls = B.panier(); ls[i].qte = Math.max(1, Math.min(20, ls[i].qte + d)); B.enregistrer(ls); rendre();
  }
  function payer() {
    var b = $('#pn-payer'), msg = $('#pn-message');
    b.disabled = true; msg.hidden = true; b.textContent = T('Ouverture du paiement…');
    var corps = { pays: B.pays(), langue: B.langue, cadeau: $('#pn-cadeau').checked, offert: offert,
      lignes: B.panier().map(function (l) { return { oid: l.oid, art: l.art, coul: l.coul, taille: l.taille, qte: l.qte, titre: (B.catalogue()[l.oid] || {}).titre || l.titre }; }) };
    fetch(B.paiement + '/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j.url) { location.href = j.url; return; }
        if (j.essai) { msg.textContent = 'Essai : ' + B.format(j.total, j.devise.toUpperCase()) + ' · ' + j.params.length + ' paramètres prêts pour Stripe.'; msg.hidden = false; window.LECHUZA_ESSAI = j; }
        else { msg.textContent = T('Le paiement n\'a pas pu s\'ouvrir. Réessayez, ou écrivez-nous.'); msg.hidden = false; }
        b.disabled = false; b.textContent = T('Payer en toute sécurité');
      })
      .catch(function () { msg.textContent = T('Le paiement n\'a pas pu s\'ouvrir. Réessayez, ou écrivez-nous.'); msg.hidden = false; b.disabled = false; b.textContent = T('Payer en toute sécurité'); });
  }
  B.pret(function () {
    $('#pn-payer').onclick = payer;
    $('#pn-cadeau').checked = !!JSON.parse(localStorage.getItem('lechuza-cadeau') || 'false');
    $('#pn-cadeau').onchange = function () { localStorage.setItem('lechuza-cadeau', JSON.stringify(this.checked)); };
    document.addEventListener('lechuza-pays', rendre);
    rendre();
  });
})();
