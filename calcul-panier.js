// Calcul du panier Lechuza (21/12/2026, sa politique commerciale validee). Le MEME fichier sert au site (affichage)
// et au service de paiement (qui recalcule tout avant Stripe). Montants en unites mineures (centimes ; yens entiers).
//   lignes : [{oid, art, coul, taille, qte}]   -> calculer(prix, catalogue, pays, lignes, {offert, date})
(function (racine) {
  var LANGUES = { fr: 0, en: 1, es: 2 };

  // zones a part (Corse, Canaries, Hawai...) : « FR-20 » se vend comme la France, avec un supplement de livraison
  function paysDe(prix, p) { return prix.regions && prix.regions[p] ? prix.regions[p].de : p; }
  function regionDe(prix, pays, cp, etat) {
    for (var k in prix.regions || {}) { var x = prix.regions[k]; if (x.de === pays && (x.cp ? new RegExp(x.cp).test(String(cp || '').trim()) : x.etat === etat)) return k; }
    return pays;
  }
  function famille(art) { return /^cadre/.test(art) ? 'cadre' : /^poster/.test(art) ? 'poster' : /^(tee|sweat|zip)$/.test(art) ? 'textile' : 'chapeau'; }
  function zoneDe(prix, pays) {
    pays = paysDe(prix, pays);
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
  // prix de liste d'un article dans un pays : celui du pays s'il en a un (cadres), sinon celui de la zone ; undefined = pas livre
  // absent : cle « article » ou « article:couleur » -> pays ou l'imprimeur n'a aucune livraison
  function absent(prix, cle, pays) { return !!(prix.absent && prix.absent[cle] && prix.absent[cle].indexOf(pays) >= 0); }
  function couleurLivree(prix, art, coul, zone, pays) {
    var d = (prix.dispo[art] || {})[coul]; pays = paysDe(prix, pays);
    return !!d && d.indexOf(zone) >= 0 && !absent(prix, art + ':' + coul, pays);
  }
  function prixListe(prix, art, zone, pays) {
    pays = paysDe(prix, pays);
    if (absent(prix, art, pays)) return undefined;
    var p = prix.parPays && prix.parPays[art] && prix.parPays[art][pays];
    return p !== undefined && p !== null ? p : (prix.prix[art] || {})[zone];
  }
  // une ligne est-elle vendable dans la zone ? renvoie null si oui, sinon la raison
  function probleme(prix, catalogue, zone, l, pays) {
    var o = catalogue[l.oid];
    if (!o) return 'oeuvre';
    if (!prix.prix[l.art]) return 'article';
    if (!(l.qte >= 1 && l.qte <= 20 && Math.floor(l.qte) === l.qte)) return 'quantite';
    var chapeau = /^(casquette|bob|bonnet)/.test(l.art), cadre = /^cadre-/.test(l.art), poster = cadre || /^poster-/.test(l.art);
    if (poster && o.p.indexOf(l.art.split('-')[1]) < 0) return 'format';
    if (chapeau && ['logo', 'esquisse-bedouine'].indexOf(o.m) < 0) return 'motif';
    if (o.m && poster) return 'format';
    var res = (prix.reserve || {})[l.art];                  // article propose avec quelques oeuvres seulement (sweat zippe)
    if (res && res.indexOf(l.oid) < 0) return 'motif';
    var coul = poster && !cadre ? '-' : l.coul, d = prix.dispo[l.art][coul];
    if (!d) return 'couleur';
    if (o.c && !res && o.c.indexOf(coul) < 0) return 'couleur';      // graphisme fait pour les tissus sombres
    if (d.indexOf(zone) < 0 || prixListe(prix, l.art, zone, pays) === undefined) return 'zone';
    if (!couleurLivree(prix, l.art, coul, zone, pays)) return 'couleur';
    var t = prix.tailles[l.art];
    if (t ? t.indexOf(l.taille) < 0 : l.taille) return 'taille';
    return null;
  }

  function calculer(prix, catalogue, pays, lignes, opt) {
    // opt.lieux = { p1: { cp, etat } } : l'adresse des personnes, pour savoir si elle est dans une zone a part
    opt = opt || {}; var ici = pays; pays = paysDe(prix, pays);
    var zone = zoneDe(prix, pays), r = { zone: zone, pays: pays, ici: ici, lignes: [], erreurs: [], nb: 0 };
    if (!zone) { r.erreurs.push({ ligne: -1, raison: 'pays' }); return r; }
    var Z = prix.zones[zone]; r.devise = Z.devise;
    lignes.forEach(function (l, i) {
      var p = probleme(prix, catalogue, zone, l, pays);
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
      var plein = mineur(prix, Z.devise, prixListe(prix, l.art, zone, pays));
      // cadre : la remise porte sur le poster, le cadre reste a son prix (sa politique : au moins 5 EUR gardes par piece)
      var unite = /^cadre-/.test(l.art) ? plein - Math.round(mineur(prix, Z.devise, prix.prix[l.art.replace('cadre-', 'poster-')][zone]) * r.remise / 100) : Math.round(plein * (100 - r.remise) / 100);
      r.lignes.push({ i: i, oid: l.oid, art: l.art, coul: l.coul, taille: l.taille || '', qte: l.qte, pour: l.pour || '', plein: plein, unite: unite, total: unite * l.qte });
      r.sousTotal += unite * l.qte; r.avantRemise += plein * l.qte;
    });
    r.remiseHorsCadre = r.remise > 0 && r.lignes.some(function (l) { return /^cadre-/.test(l.art); });
    r.offertDes = mineur(prix, Z.devise, Z.offert);
    r.portPlein = mineur(prix, Z.devise, Z.port);
    r.delai = Z.delai;
    // a partir de 10 articles : un poster 50x70 offert, d'une oeuvre qui existe dans ce format
    r.cadeau = null;
    if (r.nb >= prix.cadeau.des && prixListe(prix, prix.cadeau.article, zone, pays) !== undefined) {
      var choix = opt.offert && catalogue[opt.offert] && catalogue[opt.offert].p.indexOf(prix.cadeau.article.slice(7)) >= 0 ? opt.offert : null;
      if (!choix) r.lignes.some(function (l) { var o = catalogue[l.oid]; if (o.p.indexOf(prix.cadeau.article.slice(7)) >= 0) { choix = l.oid; return true; } return false; });
      r.cadeau = { art: prix.cadeau.article, oid: choix || 'madonne-citrons' };
    }
    // chaque article va a quelqu'un (l.pour : '' = l'acheteur, 'p1', 'p2'... = une personne) : une adresse chacun
    r.adresses = []; r.lignes.forEach(function (l) { if (r.adresses.indexOf(l.pour) < 0) r.adresses.push(l.pour); });
    // sa regle (22/12/2026) : la livraison offerte ne vaut que vers UNE adresse ; a plusieurs, chaque adresse paie la sienne.
    // Les rabais, eux, se comptent toujours sur tout le panier.
    r.port = r.adresses.length > 1 ? r.portPlein * r.adresses.length : r.sousTotal >= r.offertDes ? 0 : r.portPlein;
    if (r.cadeau) r.cadeau.pour = r.adresses.indexOf('') >= 0 ? '' : r.adresses[0];
    // destination eloignee : ce que l'envoi coute en plus, une fois par adresse et par famille d'articles ; jamais offert
    r.eloigne = 0; r.lieux = {};
    r.adresses.forEach(function (q) {
      var a = (opt.lieux || {})[q] || {}, lieu = q ? regionDe(prix, pays, a.cp, a.etat) : ici, s = (prix.supplements || {})[lieu], vues = {};
      r.lieux[q] = lieu; if (!s) return;
      r.lignes.forEach(function (l) { if (l.pour === q) vues[famille(l.art)] = 1; });
      if (r.cadeau && r.cadeau.pour === q) vues.poster = 1;
      Object.keys(vues).forEach(function (f) { r.eloigne += mineur(prix, Z.devise, s[f] || 0); });
    });
    r.port += r.eloigne;
    // petit mot du cadeau : une carte imprimee par personne, seulement avec un poster pour elle (meme imprimeur) ; ni remise,
    // ni seuil de livraison. opt.mots = { p1: true, p2: true }
    r.motPrix = null; r.mot = 0; r.motPour = {}; r.cartes = 0;
    if (prix.mot && prix.mot[zone] !== undefined) {
      r.lignes.forEach(function (l) { if (/^(poster|cadre)-/.test(l.art)) r.motPour[l.pour] = true; });
      if (r.cadeau) r.motPour[r.cadeau.pour] = true;
      if (Object.keys(r.motPour).length) r.motPrix = mineur(prix, Z.devise, prix.mot[zone]);
      Object.keys(opt.mots || {}).forEach(function (q) { if (opt.mots[q] && r.motPour[q]) r.cartes++; });
      r.mot = r.cartes * (r.motPrix || 0);
    }
    r.total = r.sousTotal + r.port + r.mot;
    return r;
  }

  function nom(prix, art, langue) { return prix.noms[art][LANGUES[langue] || 0]; }
  function couleur(prix, c, langue) { return c && prix.couleurs[c] ? prix.couleurs[c][LANGUES[langue] || 0] : ''; }

  racine.LechuzaCalcul = { calculer: calculer, zoneDe: zoneDe, paysDe: paysDe, regionDe: regionDe, famille: famille, probleme: probleme, prixListe: prixListe, couleurLivree: couleurLivree, mineur: mineur, nom: nom, couleur: couleur, evenement: evenement };
})(typeof globalThis !== 'undefined' ? globalThis : this);
