// Calcul du panier Lechuza (21/12/2026, sa politique commerciale validee). Le MEME fichier sert au site (affichage)
// et au service de paiement (qui recalcule tout avant Stripe). Montants en unites mineures (centimes ; yens entiers).
//   lignes : [{oid, art, coul, taille, qte}]   -> calculer(prix, catalogue, pays, lignes, {offert, date})
(function (racine) {
  var LANGUES = { fr: 0, en: 1, es: 2 };

  function zoneDe(prix, pays) {
    for (var z in prix.zones) if (prix.zones[z].pays.indexOf(pays) >= 0) return z;
    return null;
  }
  function mineur(prix, devise, v) {
    var d = prix.decimales[devise]; d = d === undefined ? 2 : d;
    return Math.round(v * Math.pow(10, d));
  }
  function evenement(prix, zone, date) {
    var j = (date || new Date()).toISOString().slice(0, 10), meilleur = null;
    (prix.evenements || []).forEach(function (e) {
      if (j >= e.du && j <= e.au && (e.zones.indexOf('*') >= 0 || e.zones.indexOf(zone) >= 0) && (!meilleur || e.remise > meilleur.remise)) meilleur = e;
    });
    return meilleur;
  }
  // une ligne est-elle vendable dans la zone ? renvoie null si oui, sinon la raison
  function probleme(prix, catalogue, zone, l) {
    var o = catalogue[l.oid];
    if (!o) return 'oeuvre';
    if (!prix.prix[l.art]) return 'article';
    if (!(l.qte >= 1 && l.qte <= 20 && Math.floor(l.qte) === l.qte)) return 'quantite';
    var chapeau = /^(casquette|bob|bonnet)/.test(l.art), poster = /^poster-/.test(l.art);
    if (poster && o.p.indexOf(l.art.slice(7)) < 0) return 'format';
    if (chapeau && ['logo', 'esquisse-bedouine'].indexOf(o.m) < 0) return 'motif';
    if (o.m && poster) return 'format';
    var coul = poster ? '-' : l.coul, d = prix.dispo[l.art][coul];
    if (!d) return 'couleur';
    if (d.indexOf(zone) < 0 || prix.prix[l.art][zone] === undefined) return 'zone';
    var t = prix.tailles[l.art];
    if (t ? t.indexOf(l.taille) < 0 : l.taille) return 'taille';
    return null;
  }

  function calculer(prix, catalogue, pays, lignes, opt) {
    opt = opt || {};
    var zone = zoneDe(prix, pays), r = { zone: zone, pays: pays, lignes: [], erreurs: [], nb: 0 };
    if (!zone) { r.erreurs.push({ ligne: -1, raison: 'pays' }); return r; }
    var Z = prix.zones[zone]; r.devise = Z.devise;
    lignes.forEach(function (l, i) {
      var p = probleme(prix, catalogue, zone, l);
      if (p) r.erreurs.push({ ligne: i, raison: p }); else r.nb += l.qte;
    });
    var lot = 0;
    prix.lots.forEach(function (x) { if (r.nb >= x[0]) lot = x[1]; });
    var ev = evenement(prix, zone, opt.date);
    r.remise = Math.max(lot, ev ? ev.remise : 0);
    r.raison = r.remise === 0 ? null : (ev && ev.remise >= lot ? { evenement: ev.nom } : { lot: r.nb });
    r.sousTotal = 0; r.avantRemise = 0;
    lignes.forEach(function (l, i) {
      if (r.erreurs.some(function (e) { return e.ligne === i; })) return;
      var plein = mineur(prix, Z.devise, prix.prix[l.art][zone]);
      var unite = Math.round(plein * (100 - r.remise) / 100);
      r.lignes.push({ i: i, oid: l.oid, art: l.art, coul: l.coul, taille: l.taille || '', qte: l.qte, plein: plein, unite: unite, total: unite * l.qte });
      r.sousTotal += unite * l.qte; r.avantRemise += plein * l.qte;
    });
    r.offertDes = mineur(prix, Z.devise, Z.offert);
    r.port = r.sousTotal >= r.offertDes ? 0 : mineur(prix, Z.devise, Z.port);
    r.portPlein = mineur(prix, Z.devise, Z.port);
    r.delai = Z.delai;
    // a partir de 10 articles : un poster 50x70 offert, d'une oeuvre qui existe dans ce format
    r.cadeau = null;
    if (r.nb >= prix.cadeau.des) {
      var choix = opt.offert && catalogue[opt.offert] && catalogue[opt.offert].p.indexOf(prix.cadeau.article.slice(7)) >= 0 ? opt.offert : null;
      if (!choix) r.lignes.some(function (l) { var o = catalogue[l.oid]; if (o.p.indexOf(prix.cadeau.article.slice(7)) >= 0) { choix = l.oid; return true; } return false; });
      r.cadeau = { art: prix.cadeau.article, oid: choix || 'madonne-citrons' };
    }
    // petit mot du cadeau : carte imprimee, seulement avec un poster (meme imprimeur) ; ni remise, ni seuil de livraison
    r.motPrix = prix.mot && prix.mot[zone] !== undefined && (r.cadeau || r.lignes.some(function (l) { return /^poster-/.test(l.art); })) ? mineur(prix, Z.devise, prix.mot[zone]) : null;
    r.mot = opt.mot && r.motPrix !== null ? r.motPrix : 0;
    r.total = r.sousTotal + r.port + r.mot;
    return r;
  }

  function nom(prix, art, langue) { return prix.noms[art][LANGUES[langue] || 0]; }
  function couleur(prix, c, langue) { return c && prix.couleurs[c] ? prix.couleurs[c][LANGUES[langue] || 0] : ''; }

  racine.LechuzaCalcul = { calculer: calculer, zoneDe: zoneDe, probleme: probleme, mineur: mineur, nom: nom, couleur: couleur, evenement: evenement };
})(typeof globalThis !== 'undefined' ? globalThis : this);
