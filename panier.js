// Page panier (21/12/2026) : articles, quantites, pays de livraison, remise par lot, livraison offerte au seuil,
// poster offert des 10 articles, puis paiement Stripe via le service de paiement (qui recalcule tout).
(function () {
  // page gardee en memoire par le telephone, plus ancienne que ce script : on demande la nouvelle, une fois
  if (!document.querySelector('#pn-personnes')) { if (!/[?&]n=/.test(location.search)) location.replace(location.pathname + '?n=' + Date.now()); return; }
  var T = function (s) { return (window.LECHUZA_T || {})[s] || s; };
  var B = window.LECHUZA_B, C = window.LechuzaCalcul, $ = function (s) { return document.querySelector(s); };
  var RAISONS = { zone: T("Cet article n'est pas livré dans ce pays : retirez-le ou changez de pays."), format: T("Ce format n'existe pas pour cette œuvre."),
    couleur: T("Cette couleur n'est pas livrée dans ce pays."), taille: T('Taille à choisir.'), oeuvre: T('Œuvre introuvable.'), motif: T('Ce motif ne se fait pas sur cet article.') };
  var offert = null, LIGNES = 24; // au-dela, les notes jointes au paiement ne tiennent plus
  // Pour qui est chaque article (22/12/2026) : l'acheteur, ou une personne. Une personne = une adresse, un colis, un petit mot si
  // l'on veut, le tout en un seul paiement. Ce qui est saisi ici part tel quel chez l'imprimeur et sur l'etiquette ; garde le
  // temps de la visite seulement (B.personnes). L'adresse de l'acheteur, elle, est demandee par Stripe.
  var ETATS = { US: 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY', CA: 'AB BC MB NB NL NS NT NU ON PE QC SK YT', AU: 'ACT NSW NT QLD SA TAS VIC WA' };
  function paysSeul() { return C.paysDe(B.prix(), B.pays()); }   // « Corse » -> France
  function prenom(id) { return B.nomPersonne(id); }
  function servies() { var l = B.panier(); return B.personnes().filter(function (p) { return l.some(function (x) { return x.pour === p.id; }); }); }
  function lireBloc(b) {
    var d = { id: b.getAttribute('data-id') };
    b.querySelectorAll('[data-d]').forEach(function (c) { d[c.getAttribute('data-d')] = c.value.trim(); });
    d.mot = b.querySelector('.pn-mot').value; d.carte = b.querySelector('.pn-mot-oui').checked; return d;
  }
  function calcul() {
    var mots = {}; servies().forEach(function (p) { mots[p.id] = !!p.carte; });
    var lieux = {}; servies().forEach(function (p) { lieux[p.id] = { cp: p.cp, etat: p.etat }; });
    return C.calculer(B.prix(), B.catalogue(), B.pays(), B.panier(), { offert: offert, mots: mots, lieux: lieux });
  }
  function titres(ls) {
    return ls.map(function (l) { return (l.qte > 1 ? l.qte + ' × ' : '') + (B.prix().prix[l.art] ? C.nom(B.prix(), l.art, B.langue) : l.art) + ' « ' + ((B.catalogue()[l.oid] || {}).titre || l.titre || l.oid) + ' »'; }).join(', ');
  }
  function creerBloc(p) {
    var b = $('#pn-modele').content.firstElementChild.cloneNode(true); b.setAttribute('data-id', p.id);
    b.querySelectorAll('[data-d]').forEach(function (c) { if (c.tagName === 'INPUT') c.value = p[c.getAttribute('data-d')] || ''; });
    b.querySelector('.pn-mot').value = p.mot || ''; b.querySelector('.pn-mot-oui').checked = !!p.carte;
    var change = function (e) { e.target.classList.remove('manque'); B.garderPersonne(lireBloc(b)); rendre(); };
    b.addEventListener('input', change); b.addEventListener('change', change); return b;
  }
  // un bloc par personne ; un bloc deja la n'est jamais recree, pour ne pas perdre la saisie en cours
  function rendrePersonnes(lignes, r) {
    var boite = $('#pn-personnes'), gens = servies(), pays = paysSeul(), nomPays = B.nomPays(pays);
    [].slice.call(boite.children).forEach(function (b) { if (!gens.some(function (p) { return p.id === b.getAttribute('data-id'); })) b.remove(); });
    gens.forEach(function (p, k) {
      var b = boite.querySelector('[data-id="' + p.id + '"]') || creerBloc(p), q = function (s) { return b.querySelector(s); };
      if (boite.children[k] !== b) boite.insertBefore(b, boite.children[k] || null);
      q('.pn-titre').textContent = T('Cadeau pour') + ' ' + prenom(p.id);
      q('.pn-quoi').textContent = titres(lignes.filter(function (l) { return l.pour === p.id; })) + (r.cadeau && r.cadeau.pour === p.id ? ' + ' + T('le poster offert') : '');
      var peut = !!r.motPour[p.id]; q('.pn-mot-bloc').hidden = !peut; q('.pn-mot-non').hidden = peut;
      if (r.motPrix) q('.pn-mot-tarif').textContent = '+ ' + B.format(r.motPrix);
      q('.pn-mot-saisie').hidden = !p.carte; q('.pn-mot-compte').textContent = (p.mot || '').length;
      var e = q('.pn-etat'), s = e.querySelector('select'); e.hidden = !ETATS[pays];
      if (s.getAttribute('data-pays-etats') !== pays) {
        s.innerHTML = '<option value=""></option>'; (ETATS[pays] || '').split(' ').filter(Boolean).forEach(function (x) { var o = document.createElement('option'); o.value = o.textContent = x; s.appendChild(o); });
        s.value = p.etat || ''; if (s.selectedIndex < 0) s.value = ''; s.setAttribute('data-pays-etats', pays);
      }
      q('.pn-dest-pays').textContent = T('Pays de livraison :') + ' ' + nomPays;
    });
    var miens = lignes.filter(function (l) { return !l.pour; });
    $('#pn-moi').hidden = !gens.length || !miens.length; $('#pn-moi-quoi').textContent = titres(miens);
    $('#pn-meme-pays').hidden = r.adresses.length < 2;
    $('#pn-adresses').textContent = r.adresses.length > 1 ? ' · ' + r.adresses.length + ' ' + T('adresses') : '';
  }
  function manques(id, noms) {
    var premier = null, b = $('#pn-personnes [data-id="' + id + '"]'); if (!b) return false;
    b.querySelectorAll('[data-d]').forEach(function (c) { var m = noms.indexOf(c.getAttribute('data-d')) >= 0; c.classList.toggle('manque', m); if (m && !premier) premier = c; });
    if (!premier) return false;
    var m = $('#pn-message'); m.textContent = T('Complétez le nom et l\'adresse :') + ' ' + prenom(id) + '.'; m.hidden = false; premier.focus();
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
    var r = calcul(); rendrePersonnes(lignes, r);
    var parLigne = {}; r.lignes.forEach(function (x) { parLigne[x.i] = x; });
    var erreurs = {}; r.erreurs.forEach(function (e) { erreurs[e.ligne] = e.raison; });
    liste.innerHTML = '';
    lignes.forEach(function (l, i) {
      var x = parLigne[i], d = document.createElement('div'); d.className = 'pn-ligne' + (erreurs[i] ? ' pn-erreur' : '');
      d.innerHTML = '<img alt="" src="' + (p.prix[l.art] ? B.image(l) : l.img || '') + '"><div class="pn-texte"><strong></strong><span class="pn-det"></span>' +
        (erreurs[i] ? '<em class="pn-pb"></em>' : '') + '</div><div class="pn-qte"><button type="button" aria-label="−">−</button><span></span><button type="button" aria-label="+">+</button></div>' +
        '<div class="pn-prix"></div><button type="button" class="pn-retirer">' + T('Retirer') + '</button><div class="pn-pour" role="group"></div>';
      choixPersonne(l, i, d.querySelector('.pn-pour'));
      if (/^(tee|sweat)$/.test(l.art)) d.querySelector('img').style.background = { blanc: '#f4f3ef', noir: '#1c1c1e', bleunuit: '#1f2940', sable: '#d9c8a9' }[l.coul] || '';
      if (/^cadre-/.test(l.art)) d.querySelector('img').className = 'pn-cadre pn-cadre-' + l.coul;
      d.querySelector('strong').textContent = (l.art === 'zip' ? T('Au dos :') + ' ' : '') + ((cat[l.oid] && cat[l.oid].titre) || l.titre || l.oid);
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
    if (r.eloigne) conseils.push(T('Dont supplément pour destination éloignée :') + ' ' + B.format(r.eloigne) + '.');
    if (r.adresses.length > 1) conseils.push(T('Livraison :') + ' ' + B.format(r.portPlein) + ' ' + T('par adresse. Elle est offerte seulement quand tout part à une seule adresse.'));
    else if (r.port > r.eloigne && r.sousTotal < r.offertDes) conseils.push(T('Livraison offerte dès') + ' ' + B.format(r.offertDes) + ' ' + T("d'articles : ajoutez encore") + ' ' + B.format(r.offertDes - r.sousTotal) + (B.langue === 'en' ? ' more.' : B.langue === 'es' ? ' más.' : '.'));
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
      sessionStorage.removeItem('lechuza-personnes');
      scrollTo(0, 0);
    }
    rendre();
  }
  // un article change de personne ; deux lignes devenues identiques n'en font plus qu'une
  function destiner(i, pour) {
    var ls = B.panier(), l = ls[i]; if (!l || l.pour === pour) return rendre(); l.pour = pour;
    var j = ls.findIndex(function (x, k) { return k !== i && x.oid === l.oid && x.art === l.art && x.coul === l.coul && x.taille === l.taille && x.pour === pour; });
    if (j >= 0) { ls[j].qte = Math.min(20, (+ls[j].qte || 1) + (+l.qte || 1)); ls.splice(i, 1); }
    B.enregistrer(ls); rendre();
  }
  // « 3 cadres pour 3 personnes » : la ligne se separe en exemplaires, chacun avec son choix
  function separer(i) {
    var ls = B.panier(), l = ls[i]; if (!l) return rendre(); var n = Math.min(l.qte, B.PERSONNES + 1, LIGNES - ls.length + 1); if (n < 2) return;
    l.qte -= n - 1; for (var k = 1; k < n; k++) { var x = JSON.parse(JSON.stringify(l)); x.qte = 1; ls.splice(i + k, 0, x); }
    B.enregistrer(ls); rendre();
  }
  function choixPersonne(l, i, boite) {
    var ajoute = function (texte, actif, f) { var q = document.createElement('button'); q.type = 'button'; q.textContent = texte; q.setAttribute('aria-pressed', String(actif)); q.onclick = f; boite.appendChild(q); };
    var gens = B.personnes();
    // une personne : des boutons, tout se voit ; au-dela, une liste, sinon chaque article prendrait un demi-ecran de telephone
    if (gens.length > 1) {
      var s0 = document.createElement('select'); s0.setAttribute('aria-label', T('Pour qui ?'));
      [['', T('Pour moi')]].concat(gens.map(function (p) { return [p.id, T('Pour') + ' ' + prenom(p.id)]; }), gens.length < B.PERSONNES ? [['+', T('+ Une autre personne')]] : []).forEach(function (c) { var o = document.createElement('option'); o.value = c[0]; o.textContent = c[1]; s0.appendChild(o); });
      s0.value = l.pour; s0.onchange = function () { destiner(i, s0.value === '+' ? B.nouvellePersonne().id : s0.value); }; boite.appendChild(s0);
    } else {
    ajoute(T('Pour moi'), !l.pour, function () { destiner(i, ''); });
    gens.forEach(function (p) { ajoute(T('Pour') + ' ' + prenom(p.id), l.pour === p.id, function () { destiner(i, p.id); }); });
    if (gens.length < B.PERSONNES) ajoute(gens.length ? T('+ Une autre personne') : T('Pour offrir'), false, function () { destiner(i, B.nouvellePersonne().id); });
    }
    if (l.qte > 1) { var s = document.createElement('button'); s.type = 'button'; s.className = 'pn-separer'; s.textContent = T('Envoyer à plusieurs personnes'); s.onclick = function () { separer(i); }; boite.appendChild(s); }
  }
  function changer(i, d) {
    var ls = B.panier(); if (!ls[i]) return rendre(); ls[i].qte = Math.floor(+ls[i].qte) || 1; if (ls[i].qte + d < 1) return retirer(i);
    ls[i].qte = Math.max(1, Math.min(20, ls[i].qte + d)); B.enregistrer(ls); rendre();
  }
  function payer() {
    var b = $('#pn-payer'), msg = $('#pn-message'), gens = servies(), r = calcul(), lignes = B.panier(); msg.hidden = true;
    if (lignes.length > LIGNES) { msg.textContent = T('Trop d\'articles différents pour un seul paiement : faites deux commandes.'); msg.hidden = false; return; }
    for (var k = 0; k < gens.length; k++) {
      var p = gens[k];
      if (manques(p.id, ['nom', 'l1', 'ville'].concat(ETATS[paysSeul()] ? ['etat'] : []).filter(function (c) { return !(p[c] || '').trim(); }))) return;
      if (p.carte && r.motPour[p.id] && !(p.mot || '').trim()) { msg.textContent = T('Écrivez votre mot, ou décochez la carte.') + ' (' + prenom(p.id) + ')'; msg.hidden = false; $('#pn-personnes [data-id="' + p.id + '"] .pn-mot').focus(); return; }
    }
    b.disabled = true; b.textContent = T('Ouverture du paiement…');
    var corps = { pays: B.pays(), langue: B.langue, offert: offert,
      personnes: gens.map(function (p) { return { id: p.id, nom: p.nom, l1: p.l1, l2: p.l2, cp: p.cp, ville: p.ville, etat: ETATS[paysSeul()] ? p.etat : '', tel: p.tel, mot: p.carte && r.motPour[p.id] ? p.mot : '' }; }),
      lignes: lignes.map(function (l) { return { oid: l.oid, art: l.art, coul: l.coul, taille: l.taille, qte: l.qte, pour: l.pour, titre: (B.catalogue()[l.oid] || {}).titre || l.titre }; }) };
    fetch(B.paiement + '/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j.url) { (window.LECHUZA_G = window.LECHUZA_G || []).push(['payer', 'panier']); location.href = j.url; return; }
        if (j.champs) { manques(j.personne, j.champs); b.disabled = false; b.textContent = T('Payer en toute sécurité'); return; }
        if (j.essai) { msg.textContent = 'Essai : ' + B.format(j.total, j.devise.toUpperCase()) + ' · ' + j.params.length + ' paramètres prêts pour Stripe.'; msg.hidden = false; window.LECHUZA_ESSAI = j; }
        else { msg.textContent = T('Le paiement n\'a pas pu s\'ouvrir. Réessayez, ou écrivez-nous.'); msg.hidden = false; }
        b.disabled = false; b.textContent = T('Payer en toute sécurité');
      })
      .catch(function () { msg.textContent = T('Le paiement n\'a pas pu s\'ouvrir. Réessayez, ou écrivez-nous.'); msg.hidden = false; b.disabled = false; b.textContent = T('Payer en toute sécurité'); });
  }
  B.pret(function () {
    $('#pn-payer').onclick = payer;
    document.addEventListener('lechuza-pays', rendre);
    rendre();
    // Panier change dans un autre onglet, ou page retrouvee par « retour » : on redessine ce qui est vraiment au panier.
    var redessiner = function () { B.compteur(); rendre(); };
    addEventListener('storage', function (e) { if (!e.key || e.key === 'lechuza-panier') redessiner(); });
    addEventListener('pageshow', function (e) { if (e.persisted) redessiner(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) redessiner(); });
  });
})();
