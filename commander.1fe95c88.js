// Commander un tirage d'une oeuvre, ou le logo / l'esquisse de La Bedouine sur textile et chapeaux (21/12/2026).
// Sa demande : « chaque dessin, tableau ou oeuvre peut mener a la boutique pour l'imprimer en poster de differentes
// tailles, ou sur un t-shirt ou un sweat ; on propose de se faire plaisir ou de faire un cadeau ; si le format ne colle
// pas, on elargit le fond, noir ou blanc ». Depuis le panier (21/12 au soir) : on choisit, on ajoute au panier, on paie
// tout ensemble ; prix et disponibilite selon le pays de livraison (boutique.js, prix.json).
(function () {
  // page gardee en memoire par le telephone, plus ancienne que ce script : on demande la nouvelle, une fois
  if (!document.querySelector('#cmd-qui') && !/[?&]n=/.test(location.search)) { location.replace(location.pathname + location.search + (location.search ? '&' : '?') + 'n=' + Date.now()); return; }
  var T = function (s) { return (window.LECHUZA_T || {})[s] || s; };
  var B = window.LECHUZA_B, C = window.LechuzaCalcul;
  var TEINTES = { blanc: '#f4f3ef', noir: '#1c1c1e', bleunuit: '#1f2940', sable: '#d9c8a9', pierre: '#cfc4b0', ecru: '#ece3cf', filet: '#2a2a2a', gris: '#5b5d60', chene: '#c9a26b', 'noir-logo': '#1c1c1e', 'noir-bedouine': '#1c1c1e' };
  // le fond de l'apercu : une couleur de ses toiles, qui fait ressortir le vetement choisi (29/12/2026)
  var TOILES = { poster: '#ffcf24', noir: '#ffcf24', blanc: '#20bec4', bleunuit: '#ff96b2', sable: '#20bec4' };
  var VENDUES = { 'reve-enfant': 1 };   // vendues : plus aucun tirage (ancien lien garde par un visiteur)
  var CHAPEAUX = ['casquette-brodee', 'casquette-imprimee', 'bob-brode', 'bob-imprime', 'bonnet-brode'];
  var NOMS_POSTER = { 'poster-30x40': '30 × 40 cm', 'poster-50x70': '50 × 70 cm', 'poster-70x100': '70 × 100 cm' };
  var TEE = new Path2D('M210 70C235 98 365 98 390 70L470 100L562 192L502 252L455 216L455 562L145 562L145 216L98 252L38 192L130 100Z');
  var SWEAT = new Path2D('M210 70C235 98 365 98 390 70L458 94Q522 118 548 222L588 500L522 516L468 262L466 532Q470 552 455 556Q300 570 145 556Q130 552 134 532L132 262L78 516L12 500L52 222Q78 118 142 94Z');
  var o, tous, imgC = new Image(), imgF = new Image(), imgB = new Image(), imgH = new Image(), imgV = new Image();
  var etat = { pour: 'moi', support: 'poster', format: null, cadre: '', couleur: {}, taille: {}, qte: 1 };
  var $ = function (s) { return document.querySelector(s); };
  var chapeau = function () { return CHAPEAUX.indexOf(etat.support) >= 0; };
  // « Avec cadre » (22/12/2026) : meme tirage, poster deja installe dans un cadre en bois
  var enCadre = function (f) { return f.replace('poster-', 'cadre-'); };
  var article = function () { return etat.support === 'poster' ? (etat.cadre ? enCadre(etat.format) : etat.format) : etat.support; };

  function bouton(texte, actif, clic, extra, inactif) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'cmd-btn' + (actif ? ' actif' : '');
    b.innerHTML = texte + (extra ? '<small>' + extra + '</small>' : ''); b.onclick = clic; b.disabled = !!inactif; return b;
  }
  function titre(texte) { var h = document.createElement('h3'); h.textContent = texte; return h; }
  function rang() { var d = document.createElement('div'); d.className = 'cmd-rang'; return d; }
  function note(texte) { var n = document.createElement('p'); n.className = 'cmd-note'; n.textContent = texte; return n; }

  function vive() {
    var v = (window.LECHUZA_VIF || {})[o.id + '|' + etat.support + '|' + etat.couleur[etat.support]];
    if (v && imgV.getAttribute('src') !== B.base + 'img/vif/' + v + '.jpg') imgV.src = B.base + 'img/vif/' + v + '.jpg';
    return v;
  }
  function dessiner() {
    var c = $('#apercu'), r = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight;
    c.width = W * r; c.height = H * r; var g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0);
    g.fillStyle = TOILES[etat.support === 'poster' ? 'poster' : etat.couleur[etat.support]] || TOILES.poster; g.fillRect(0, 0, W, H);
    if (chapeau()) {                                    // photo d'exemple du fabricant
      if (!imgH.complete || !imgH.naturalWidth) return;
      var k0 = Math.max(W / imgH.naturalWidth, H / imgH.naturalHeight);
      g.drawImage(imgH, (W - imgH.naturalWidth * k0) / 2, (H - imgH.naturalHeight * k0) / 2, imgH.naturalWidth * k0, imgH.naturalHeight * k0);
      return;
    }
    var coul = etat.couleur[etat.support], fonce = etat.support !== 'poster' && (coul === 'noir' || coul === 'bleunuit');
    // meme vetement que sur la carte touchee dans la boutique : la meme photo (29/12/2026)
    if (vive()) { if (imgV.complete && imgV.naturalWidth) g.drawImage(imgV, 0, 0, W, H); return; }
    var img = o.img_blanc && etat.support === 'tee' && coul === 'noir' ? imgB : o.img_fonce && fonce ? imgF : imgC;           // le logo : creme sur tissu fonce, violet sur tissu clair
    if (!img.complete || !img.naturalWidth) return;
    var ratio = img.naturalWidth / img.naturalHeight;
    if (etat.support === 'poster') {
      var p = { 'poster-30x40': 0.75, 'poster-50x70': 5 / 7, 'poster-70x100': 0.7 }[etat.format] || 0.75;
      var pr = ratio > 1 ? 1 / p : p, ech = { 'poster-30x40': 0.62, 'poster-50x70': 0.74, 'poster-70x100': 0.86 }[etat.format] || 0.7;
      var ph = Math.min(H * ech, W * ech / pr), pw = ph * pr, x = (W - pw) / 2, y = (H - ph) / 2;
      if (etat.cadre) {                                   // cadre bois de 12 mm, a l'echelle du format
        var e = Math.max(5, pw * 12 / ({ 'poster-30x40': 300, 'poster-50x70': 500, 'poster-70x100': 700 }[etat.format] * (ratio > 1 ? 1 / p : 1)));
        var X = x - e, Y = y - e, LW = pw + 2 * e, LH = ph + 2 * e, tc = { noir: ['#262427', '#0f0e10'], blanc: ['#ffffff', '#e4dfd6'], chene: ['#d6b27c', '#b98f57'] }[etat.cadre];
        g.save(); g.shadowColor = 'rgba(0,0,0,.34)'; g.shadowBlur = 30; g.shadowOffsetY = 14; g.fillStyle = tc[0]; g.fillRect(X, Y, LW, LH); g.restore();
        [[X, Y, X + LW, Y, X + LW - e, Y + e, X + e, Y + e, 0], [X, Y, X + e, Y + e, X + e, Y + LH - e, X, Y + LH, 0], [X + LW, Y, X + LW, Y + LH, X + LW - e, Y + LH - e, X + LW - e, Y + e, 1], [X, Y + LH, X + e, Y + LH - e, X + LW - e, Y + LH - e, X + LW, Y + LH, 1]].forEach(function (q) {
          g.fillStyle = tc[q[8]]; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.lineTo(q[4], q[5]); g.lineTo(q[6], q[7]); g.closePath(); g.fill(); });
      }
      g.save(); if (!etat.cadre) { g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 24; g.shadowOffsetY = 10; }
      g.fillStyle = o.fond === 'noir' ? '#000' : '#fff'; g.fillRect(x, y, pw, ph); g.restore();
      var m = Math.min(pw, ph) * 0.04, k = Math.min((pw - 2 * m) / img.naturalWidth, (ph - 2 * m) / img.naturalHeight);
      var iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      g.drawImage(img, x + (pw - iw) / 2, y + (ph - ih) / 2, iw, ih);
      if (etat.cadre) {                                   // ombre du cadre sur le papier, leger reflet de la facade
        g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, y, pw, 2); g.fillRect(x, y, 2, ph);
        var rf = g.createLinearGradient(x, y, x + pw, y + ph); rf.addColorStop(0, 'rgba(255,255,255,.10)'); rf.addColorStop(.42, 'rgba(255,255,255,.02)'); rf.addColorStop(.43, 'rgba(255,255,255,0)');
        g.fillStyle = rf; g.fillRect(x, y, pw, ph);
      }
      return;
    }
    var s = Math.min(W, H) / 600; g.save(); g.translate((W - 600 * s) / 2, (H - 600 * s) / 2 + 6 * s); g.scale(s, s);
    var forme = etat.support === 'tee' ? TEE : SWEAT;
    g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 18; g.shadowOffsetY = 8; g.fillStyle = TEINTES[coul] || '#fff'; g.fill(forme); g.restore();
    var grad = g.createLinearGradient(0, 70, 0, 560); grad.addColorStop(0, 'rgba(255,255,255,.08)'); grad.addColorStop(1, 'rgba(0,0,0,.10)');
    g.fillStyle = grad; g.fill(forme);
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 3; g.beginPath(); g.moveTo(210, 70); g.bezierCurveTo(235, 112, 365, 112, 390, 70); g.stroke();
    if (etat.support === 'sweat') { g.beginPath(); g.moveTo(140, 530); g.lineTo(460, 530); g.stroke(); }
    var zx = 192, zy = 128, zw = 216, zh = 259, mh = zh * (1 - 700 / 5400), k2 = Math.min(zw / img.naturalWidth, mh / img.naturalHeight);
    var aw = img.naturalWidth * k2, ah = img.naturalHeight * k2;
    // tissu noir, oeuvre a fond noir : le noir est retire du fichier imprime, c'est le tissu qui le fait (28/12/2026)
    if (coul === 'noir' && o.fond === 'noir' && !o.garde && !o.zone) g.globalCompositeOperation = 'lighten';
    if (o.zone) g.drawImage(img, zx, zy, zw, zh);               // motif Lechuza : l'image est la zone d'impression entiere
    else g.drawImage(img, zx + (zw - aw) / 2, zy + zh * 600 / 5400, aw, ah);
    g.restore();
  }

  // sweat zippe : le petit devant et le grand au dos se choisissent separement (30/12/2026)
  function petit(c) {
    return { 'noir-logo': T('Le logo Lechuza'), 'noir-bedouine': T('La petite Bédouine'), 'noir-africaine': T('La petite Africaine'), 'noir-paix': T('La paix'), 'noir-eh-hop': T('Eh hop'), 'noir-artemise': T('Artémise'), 'noir-ole': T('Olé !') }[c];
  }
  function grand(id) {
    return { africaine: T('L\'Africaine'), 'esquisse-bedouine': T('La Bédouine'), 'paix-gaza': T('La paix'), 'esquisse-eh-hop': T('Eh hop'), 'esquisse-artemise': T('Artémise'), 'esquisse-impuissance': T('Olé !') }[id] || id;
  }
  function titrer() { document.title = T('Imprimer « ') + o.titre + T(' » · Lechuza'); $('#cmd-titre').textContent = o.titre; $('#cmd-tech').textContent = o.tech; }
  function changerDos(id) {
    var n = tous.filter(function (y) { return y.id === id; })[0]; if (!n) return;
    o = n; titrer(); if ($('#avis-oeuvre')) $('#avis-oeuvre').hidden = true;
    [[imgC, o.img], [imgF, o.img_fonce], [imgB, o.img_blanc]].forEach(function (x) { if (x[1]) x[0].src = x[1]; });
    history.replaceState(null, '', location.pathname + '?o=' + id.replace(/-impuissance$/, '-ole').replace(/^paix-gaza$/, 'paix') + '&s=zip&c=' + etat.couleur.zip); rendre();
  }

  function supports() {
    var p = B.prix(), liste = o.motif ? ['tee', 'sweat', 'zip'].concat(CHAPEAUX) : ['poster', 'tee', 'sweat', 'zip'];
    return liste.filter(function (s) {
      if (s === 'poster') return o.posters.some(function (f) { return B.prixDe('poster-' + f, '-') !== null; });
      if (CHAPEAUX.indexOf(s) >= 0 && o.motif !== 'logo' && o.motif !== 'esquisse-bedouine') return false;
      var res = (p.reserve || {})[s]; if (s === 'zip' && (!res || res.indexOf(o.motif || o.id) < 0)) return false;   // trois oeuvres seulement
      if (o.couleurs && s !== 'zip' && !B.couleursDe(s).some(function (c) { return o.couleurs.indexOf(c) >= 0; })) return false;
      return B.prixDe(s) !== null && p.prix[s];
    });
  }
  // « Pour offrir » : a qui ? Une personne deja nommee, ou une nouvelle ; chacune a son adresse et son petit mot (22/12/2026).
  var qui = null;
  function connue() { return B.personnes().some(function (x) { return x.id === qui.id; }); }
  function noter() { if (connue()) B.garderPersonne(qui); }
  function choisirQui(x) { qui = x; $('#cmd-nom').value = qui.nom || ''; $('#cmd-mot').value = qui.mot || ''; $('#cmd-mot-oui').checked = !!qui.carte; }
  function rendreQui() {
    var offrir = etat.pour === 'cadeau', b = $('#cmd-personnes'), liste = B.personnes();
    $('#cmd-qui').hidden = !offrir; if (!offrir) return;
    if (!qui) choisirQui(liste.length ? liste[liste.length - 1] : B.nouvellePersonne());
    b.innerHTML = ''; b.hidden = !liste.length;
    liste.forEach(function (x) { var q = bouton('', x.id === qui.id, function () { choisirQui(x); rendre(); }); q.textContent = B.nomPersonne(x.id); b.appendChild(q); });
    if (liste.length < B.PERSONNES) b.appendChild(bouton(T('+ Une autre personne'), !connue(), function () { if (connue()) choisirQui(B.nouvellePersonne()); rendre(); $('#cmd-nom').focus(); }));
  }
  // La carte avec un petit mot se propose ici, des « Pour offrir » ; le panier la reprend telle quelle.
  function rendreMot() {
    var offrir = etat.pour === 'cadeau', prix = null;
    if (offrir && etat.support === 'poster') prix = C.calculer(B.prix(), B.catalogue(), B.pays(), [{ oid: o.id, art: etat.format || 'poster-' + o.posters[0], coul: '', taille: '', qte: 1 }], {}).motPrix;
    $('#cmd-mot-bloc').hidden = !offrir || !prix; $('#cmd-mot-non').hidden = !offrir || !!prix;
    if (prix) $('#cmd-mot-tarif').textContent = '+ ' + B.format(prix);
    $('#cmd-mot-saisie').hidden = !$('#cmd-mot-oui').checked;
    $('#cmd-mot-compte').textContent = $('#cmd-mot').value.length;
  }
  function brancherMot() {
    $('#cmd-mot-oui').onchange = function () { qui.carte = this.checked; noter(); rendreMot(); };
    $('#cmd-mot').addEventListener('input', function () { qui.mot = this.value; noter(); rendreMot(); });
    $('#cmd-nom').addEventListener('input', function () { qui.nom = this.value; if (connue()) { noter(); rendreQui(); } });
  }
  function nomSupport(s) { return s === 'poster' ? T('Poster') : C.nom(B.prix(), s, B.langue); }

  function rendre() {
    var p = B.prix(), dispo = supports();
    if (dispo.indexOf(etat.support) < 0) etat.support = dispo[0];
    if (etat.support === 'zip' && o.motif && o.id !== o.motif) o = tous.filter(function (y) { return y.id === o.motif; })[0];   // au dos, le motif est toujours en grand
    if (etat.support) (window.LECHUZA_G = window.LECHUZA_G || []).push(['ouvert', etat.support + '|' + (o.motif || o.id)]);
    var b = $('#cmd-pour'); b.innerHTML = '';
    b.appendChild(bouton(T('Pour moi'), etat.pour === 'moi', function () { etat.pour = 'moi'; rendre(); }));
    b.appendChild(bouton(T('Pour offrir'), etat.pour === 'cadeau', function () { etat.pour = 'cadeau'; rendre(); }));
    $('#cmd-cadeau').hidden = etat.pour !== 'cadeau'; $('#cmd-moi').hidden = etat.pour === 'cadeau'; rendreQui();
    rendreMot();
    var s = $('#cmd-support'); s.innerHTML = '';
    dispo.forEach(function (x) { s.appendChild(bouton(nomSupport(x), etat.support === x, function () { etat.support = x; etat.qte = 1; rendre(); })); });
    var op = $('#cmd-options'); op.innerHTML = '';
    $('#cmd-ajouter').disabled = !dispo.length;
    if (!dispo.length) {                              // aucun article de cette oeuvre ne part vers ce pays
      op.appendChild(note(T('Non livré dans ce pays'))); $('#cmd-qte').innerHTML = ''; $('#cmd-prix').textContent = ''; return;
    }
    if (/^(logo|esquisse-bedouine)$/.test(o.motif) && CHAPEAUX.some(function (c) { return dispo.indexOf(c) < 0; }) && !dispo.some(function (c) { return CHAPEAUX.indexOf(c) >= 0; }))
      op.appendChild(note(T('Les casquettes et chapeaux ne sont pas livrés dans ce pays.')));
    if (o.motif && !chapeau() && etat.support !== 'zip' && tous.filter(function (y) { return y.motif === o.motif; }).length > 1) {                     // logo, esquisse : trois tailles de motif sur le textile
      op.appendChild(titre(T('Taille du motif')));
      var rt = rang();
      [['grand', T('Grand')], ['moyen', T('Moyen')], ['coeur', T('Petit, côté cœur')]].forEach(function (x) {
        rt.appendChild(bouton(x[1], o.taille_motif === x[0], function () {
          o = tous.filter(function (y) { return y.motif === o.motif && y.taille_motif === x[0]; })[0];
          imgC.src = B.base + o.img.replace(/^(\.\.\/)+/, ''); imgF.src = B.base + o.img_fonce.replace(/^(\.\.\/)+/, ''); if (o.img_blanc) imgB.src = B.base + o.img_blanc.replace(/^(\.\.\/)+/, ''); rendre();
        }));
      });
      op.appendChild(rt);
    }
    if (etat.support === 'poster') {
      var formats = o.posters.map(function (f) { return 'poster-' + f; }).filter(function (k) { return B.prixDe(k, '-') !== null; });
      if (formats.indexOf(etat.format) < 0) etat.format = formats[formats.length > 1 ? 1 : 0];
      op.appendChild(titre(T('Format')));
      var rg = rang();
      formats.forEach(function (k) { rg.appendChild(bouton(NOMS_POSTER[k], etat.format === k, function () { etat.format = k; rendre(); }, B.format(B.prixDe(k, '-')))); });
      op.appendChild(rg);
      var couls = ['noir', 'blanc', 'chene'].filter(function (c) { return B.prixDe(enCadre(etat.format), c) !== null; });
      if (couls.indexOf(etat.cadre) < 0) etat.cadre = '';
      op.appendChild(titre(T('Cadre')));
      if (couls.length) {
        var rk = rang(), nu = B.prixDe(etat.format, '-');
        rk.appendChild(bouton(T('Sans cadre'), !etat.cadre, function () { etat.cadre = ''; rendre(); }));
        couls.forEach(function (c) {
          rk.appendChild(bouton('<i style="background:' + { noir: '#1b1a1c', blanc: '#fff', chene: '#c9a26b' }[c] + '"></i>' + C.couleur(p, c, B.langue).replace(/^./, function (m) { return m.toUpperCase(); }),
            etat.cadre === c, function () { etat.cadre = c; rendre(); }, '+ ' + B.format(B.prixDe(enCadre(etat.format), c) - nu)));
        });
        op.appendChild(rk);
        op.appendChild(note(T('Cadre en bois, façade transparente en plexiglas. Le poster arrive déjà installé dans son cadre : rien à monter.')));
      } else op.appendChild(note(T("Le cadre n'est pas livré dans ce pays pour ce format.")));
      op.appendChild(note((o.fond === 'noir' ? T('Papier mat 200 g. L\'œuvre est imprimée entière : quand ses proportions diffèrent du format, un fond noir la complète.')
        : T('Papier mat 200 g. L\'œuvre est imprimée entière : quand ses proportions diffèrent du format, un fond blanc la complète.')) + (o.posters.length < 3 ? T(' Les plus grands formats ne sont proposés que si l\'image de l\'œuvre est assez fine pour eux.') : '')));
    } else {
      var couls = B.couleursDe(etat.support).filter(function (c) { return !o.couleurs || etat.support === 'zip' || o.couleurs.indexOf(c) >= 0; });
      if (couls.indexOf(etat.couleur[etat.support]) < 0) etat.couleur[etat.support] = couls[0];
      if (etat.support === 'zip') {
        op.appendChild(titre(T('Au dos, en grand')));
        var rd = rang();
        p.reserve.zip.forEach(function (id) { rd.appendChild(bouton(grand(id), o.id === id, function () { changerDos(id); })); });
        op.appendChild(rd);
      }
      op.appendChild(titre(chapeau() ? T('Couleur') : etat.support === 'zip' ? T('Devant, en petit côté cœur') : T('Couleur du vêtement')));
      var rc = rang();
      couls.forEach(function (c) {
        rc.appendChild(bouton((etat.support === 'zip' ? '' : '<i style="background:' + (TEINTES[c] || '#ccc') + '"></i>') + (etat.support === 'zip' && petit(c) || C.couleur(p, c, B.langue).replace(/^./, function (m) { return m.toUpperCase(); })),
          etat.couleur[etat.support] === c, function () { etat.couleur[etat.support] = c; majImageChapeau(); rendre(); }));
      });
      op.appendChild(rc);
      if (etat.support === 'zip') op.appendChild(note(T('Sweat noir, avec capuche et fermeture éclair. Le même dessin des deux côtés, ou deux différents : c\'est vous qui choisissez.')));
      var tailles = p.tailles[etat.support];
      if (tailles) {
        if (tailles.indexOf(etat.taille[etat.support]) < 0) etat.taille[etat.support] = tailles[tailles.length > 2 ? 1 : 1];
        op.appendChild(titre(T('Taille')));
        var rtl = rang();
        tailles.forEach(function (t) { rtl.appendChild(bouton(t, etat.taille[etat.support] === t, function () { etat.taille[etat.support] = t; rendre(); })); });
        op.appendChild(rtl);
      }
    }
    // la description de l'article choisi (outils/fiches.py, ecrites dans la page)
    var fiche = etat.support === 'poster' && etat.cadre ? 'cadre' : etat.support;
    Array.prototype.forEach.call(document.querySelectorAll('[data-fiche]'), function (f) { f.hidden = f.getAttribute('data-fiche') !== fiche; });
    majImageChapeau();
    var q = $('#cmd-qte'); q.innerHTML = '';
    q.appendChild(bouton('−', false, function () { etat.qte = Math.max(1, etat.qte - 1); rendre(); }));
    var n = document.createElement('span'); n.textContent = etat.qte; q.appendChild(n);
    q.appendChild(bouton('+', false, function () { etat.qte = Math.min(20, etat.qte + 1); rendre(); }));
    var unit = etat.support === 'poster' ? B.prixDe(article(), etat.cadre || '-') : B.prixDe(etat.support, etat.couleur[etat.support]);
    $('#cmd-prix').textContent = unit === null ? '' : B.format(unit * etat.qte);
    $('#cmd-ajouter').textContent = etat.pour === 'cadeau' ? T('Ajouter au panier, pour offrir') : T('Ajouter au panier');
    $('#cmd-apercu-note').textContent = chapeau() ? T('Photo d\'exemple du fabricant : la couleur et le motif suivent votre choix.') : etat.support === 'zip' ? T('Le dos en grand ; le devant dans la pastille.') : T('Aperçu indicatif : les proportions et le fond sont ceux du tirage.');
    dessiner();
  }
  function majImageChapeau() {
    if (!chapeau()) return;
    var src = B.image({ art: etat.support, coul: etat.couleur[etat.support], oid: o.motif });
    if (imgH.getAttribute('src') !== src) imgH.src = src;
  }
  function ajouter() {
    var l = { oid: chapeau() ? o.motif : o.id, art: article(), coul: etat.support === 'poster' ? etat.cadre : etat.couleur[etat.support],
      taille: (B.prix().tailles[etat.support] && etat.taille[etat.support]) || '', qte: etat.qte, titre: o.titre, pour: etat.pour === 'cadeau' ? qui.id : '',
      img: etat.support === 'zip' ? 'img/vif/zip-' + o.id + '-' + etat.couleur.zip.replace('noir-', '') + '.jpg' : (o.img_blanc && etat.support === 'tee' && etat.couleur.tee === 'noir' ? o.img_blanc : etat.support !== 'poster' && o.img_fonce && /^(noir|bleunuit)$/.test(etat.couleur[etat.support]) ? o.img_fonce : o.img).replace(/^(\.\.\/)+/, '') };
    if (l.pour) B.garderPersonne(qui);
    B.ajouter(l);
    (window.LECHUZA_G = window.LECHUZA_G || []).push(['panier', etat.support + '|' + (o.motif || o.id)]);
    if (l.pour) { B.garderPersonne(qui); rendreQui(); }
    var a = $('#cmd-ajoute'); a.hidden = false;
    a.querySelector('span').textContent = etat.qte + ' × ' + (etat.cadre && etat.support === 'poster' ? T('Poster encadré') : nomSupport(etat.support)) + T(' ajouté au panier.');
    if (B.envies) B.envies($('#cmd-envies'), o.id);
    a.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function demarrer() {
    var id = (new URLSearchParams(location.search).get('o') || '').replace(/-ole$/, '-impuissance').replace(/^paix$/, 'paix-gaza');   // « Olé ! » : le lien porte le nouveau nom
    fetch('oeuvres.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      tous = d; o = d.filter(function (x) { return x.id === id; })[0];
      if (!o) { $('#commande').innerHTML = '<p class="cmd-absente">' + (VENDUES[id] ? T('Original vendu') + '.' : T('Cette œuvre est introuvable.')) + ' <a href="index.html#oeuvres">' + T('Revenir aux œuvres') + '</a></p>'; return; }
      titrer();
      // lien direct vers un choix : ?o=<oeuvre>&s=tee|sweat|poster|casquette-brodee...&f=50x70&c=noir&pour=cadeau
      var q = new URLSearchParams(location.search);
      etat.support = o.posters.length ? 'poster' : 'tee';
      if (q.get('s')) etat.support = q.get('s');
      if (q.get('f') && o.posters.indexOf(q.get('f')) >= 0) etat.format = 'poster-' + q.get('f');
      if (q.get('cadre')) etat.cadre = q.get('cadre');
      if (q.get('c')) etat.couleur[etat.support] = q.get('c');
      if (q.get('pour') === 'cadeau') etat.pour = 'cadeau';
      imgC.onload = imgF.onload = imgB.onload = imgV.onload = imgH.onload = dessiner;
      imgC.src = o.img; if (o.img_fonce) imgF.src = o.img_fonce; if (o.img_blanc) imgB.src = o.img_blanc;
      $('#cmd-ajouter').onclick = ajouter;
      B.pret(function () { brancherMot(); rendre(); document.addEventListener('lechuza-pays', rendre); });
      addEventListener('resize', dessiner);
    });
  }
  demarrer();
})();
