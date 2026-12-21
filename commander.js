// Commander un tirage d'une oeuvre (21/12/2026, sa demande : « chaque dessin, tableau ou oeuvre peut mener a la
// boutique pour l'imprimer en poster de differentes tailles, ou sur un t-shirt ou un sweat ; on propose de se
// faire plaisir ou de faire un cadeau ; si le format ne colle pas, on elargit le fond, noir ou blanc »).
// La page lit oeuvres.json (catalogue) et tirages.json (prix et liens Stripe) ; l'oeuvre part au paiement dans
// client_reference_id, le relais la retrouve et fabrique le fichier d'impression.
(function () {
  var COULEURS = { blanc: '#f4f3ef', noir: '#1c1c1e', bleunuit: '#1f2940', sable: '#d9c8a9' };
  var NOMS_POSTER = { 'poster-30x40': '30 × 40 cm', 'poster-50x70': '50 × 70 cm', 'poster-70x100': '70 × 100 cm' };
  var TEE = new Path2D('M210 70C235 98 365 98 390 70L470 100L562 192L502 252L455 216L455 562L145 562L145 216L98 252L38 192L130 100Z');
  var SWEAT = new Path2D('M210 70C235 98 365 98 390 70L458 94Q522 118 548 222L588 500L522 516L468 262L466 532Q470 552 455 556Q300 570 145 556Q130 552 134 532L132 262L78 516L12 500L52 222Q78 118 142 94Z');
  var o, tarifs, img = new Image(), etat = { pour: 'moi', support: 'poster', taille: null, couleur: { tee: 'blanc', sweat: 'noir' } };
  var $ = function (s) { return document.querySelector(s); };

  function bouton(texte, actif, clic, extra) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'cmd-btn' + (actif ? ' actif' : '');
    b.innerHTML = texte + (extra ? '<small>' + extra + '</small>' : ''); b.onclick = clic; return b;
  }
  function dessiner() {
    var c = $('#apercu'), r = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight;
    c.width = W * r; c.height = H * r; var g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0);
    g.fillStyle = '#ece6dc'; g.fillRect(0, 0, W, H);
    if (!img.complete || !img.naturalWidth) return;
    var ratio = img.naturalWidth / img.naturalHeight;
    if (etat.support === 'poster') {
      var p = { 'poster-30x40': 0.75, 'poster-50x70': 5 / 7, 'poster-70x100': 0.7 }[etat.taille] || 0.75;
      var pr = ratio > 1 ? 1 / p : p, ech = { 'poster-30x40': 0.62, 'poster-50x70': 0.74, 'poster-70x100': 0.86 }[etat.taille] || 0.7;
      var ph = Math.min(H * ech, W * ech / pr), pw = ph * pr, x = (W - pw) / 2, y = (H - ph) / 2;
      g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
      g.fillStyle = o.fond === 'noir' ? '#000' : '#fff'; g.fillRect(x, y, pw, ph); g.restore();
      var m = Math.min(pw, ph) * 0.04, k = Math.min((pw - 2 * m) / img.naturalWidth, (ph - 2 * m) / img.naturalHeight);
      var iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      g.drawImage(img, x + (pw - iw) / 2, y + (ph - ih) / 2, iw, ih);
      return;
    }
    var s = Math.min(W, H) / 600; g.save(); g.translate((W - 600 * s) / 2, (H - 600 * s) / 2 + 6 * s); g.scale(s, s);
    var forme = etat.support === 'tee' ? TEE : SWEAT, coul = COULEURS[etat.couleur[etat.support]];
    g.save(); g.shadowColor = 'rgba(0,0,0,.22)'; g.shadowBlur = 18; g.shadowOffsetY = 8; g.fillStyle = coul; g.fill(forme); g.restore();
    var grad = g.createLinearGradient(0, 70, 0, 560); grad.addColorStop(0, 'rgba(255,255,255,.08)'); grad.addColorStop(1, 'rgba(0,0,0,.10)');
    g.fillStyle = grad; g.fill(forme);
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 3; g.beginPath(); g.moveTo(210, 70); g.bezierCurveTo(235, 112, 365, 112, 390, 70); g.stroke();
    if (etat.support === 'sweat') { g.beginPath(); g.moveTo(140, 530); g.lineTo(460, 530); g.stroke(); }
    var zx = 192, zy = 128, zw = 216, zh = 259, mh = zh * (1 - 700 / 5400), k2 = Math.min(zw / img.naturalWidth, mh / img.naturalHeight);
    var aw = img.naturalWidth * k2, ah = img.naturalHeight * k2;
    g.drawImage(img, zx + (zw - aw) / 2, zy + zh * 600 / 5400, aw, ah);
    g.restore();
  }
  function prixDe() { return etat.support === 'poster' ? tarifs[etat.taille].prix : tarifs[etat.support].prix; }
  function liens() {
    var t = etat.support === 'poster' ? tarifs[etat.taille] : tarifs[etat.support].couleurs[etat.couleur[etat.support]];
    var q = '?client_reference_id=' + encodeURIComponent(o.id), verbe = etat.pour === 'cadeau' ? 'Offrir' : 'Commander';
    $('#payer-europe').href = t.europe + q; $('#payer-monde').href = t.monde + q;
    $('#payer-europe').firstChild.nodeValue = verbe + ' · livraison en Europe ';
    $('#payer-monde').firstChild.nodeValue = verbe + ' · reste du monde ';
  }
  function rendre() {
    var b = $('#cmd-pour'); b.innerHTML = '';
    b.appendChild(bouton('Pour moi', etat.pour === 'moi', function () { etat.pour = 'moi'; rendre(); }));
    b.appendChild(bouton('Pour offrir', etat.pour === 'cadeau', function () { etat.pour = 'cadeau'; rendre(); }));
    $('#cmd-cadeau').hidden = etat.pour !== 'cadeau';
    var s = $('#cmd-support'); s.innerHTML = '';
    [['poster', 'Poster'], ['tee', 'T-shirt'], ['sweat', 'Sweat']].forEach(function (x) {
      s.appendChild(bouton(x[1], etat.support === x[0], function () { etat.support = x[0]; rendre(); }));
    });
    var op = $('#cmd-options'); op.innerHTML = '';
    var h = document.createElement('h3');
    if (etat.support === 'poster') {
      h.textContent = 'Format'; op.appendChild(h);
      var rang = document.createElement('div'); rang.className = 'cmd-rang';
      o.posters.forEach(function (t) {
        var k = 'poster-' + t;
        rang.appendChild(bouton(NOMS_POSTER[k], etat.taille === k, function () { etat.taille = k; rendre(); }, tarifs[k].prix + ' €'));
      });
      op.appendChild(rang);
      var n = document.createElement('p'); n.className = 'cmd-note';
      n.textContent = 'Papier mat 200 g. L\'œuvre est imprimée entière : quand ses proportions diffèrent du format, un fond ' +
        (o.fond === 'noir' ? 'noir' : 'blanc') + ' la complète.' + (o.posters.length < 3 ? ' Les plus grands formats ne sont proposés que si l\'image de l\'œuvre est assez fine pour eux.' : '');
      op.appendChild(n);
    } else {
      h.textContent = 'Couleur du vêtement'; op.appendChild(h);
      var rang2 = document.createElement('div'); rang2.className = 'cmd-rang';
      Object.keys(tarifs[etat.support].couleurs).forEach(function (c) {
        var bt = bouton('<i style="background:' + COULEURS[c] + '"></i>' + tarifs[etat.support].couleurs[c].nom, etat.couleur[etat.support] === c,
          function () { etat.couleur[etat.support] = c; rendre(); });
        rang2.appendChild(bt);
      });
      op.appendChild(rang2);
      var n2 = document.createElement('p'); n2.className = 'cmd-note';
      n2.textContent = (etat.support === 'tee' ? 'T-shirt unisexe col rond, coton.' : 'Sweat unisexe col rond, molleton.') + ' Tailles S à XXL : la taille se choisit à l\'étape du paiement.';
      op.appendChild(n2);
    }
    $('#cmd-prix').textContent = prixDe() + ' €';
    liens(); dessiner();
  }
  function demarrer() {
    var id = new URLSearchParams(location.search).get('o');
    Promise.all([fetch('oeuvres.json').then(function (r) { return r.json(); }), fetch('tirages.json').then(function (r) { return r.json(); })])
      .then(function (d) {
        o = d[0].filter(function (x) { return x.id === id; })[0]; tarifs = d[1];
        if (!o) { $('#commande').innerHTML = '<p class="cmd-absente">Cette œuvre est introuvable. <a href="index.html#oeuvres">Revenir aux œuvres</a></p>'; return; }
        document.title = 'Imprimer « ' + o.titre + ' » · Lechuza';
        $('#cmd-titre').textContent = o.titre; $('#cmd-tech').textContent = o.tech;
        etat.taille = 'poster-' + o.posters[o.posters.length > 1 ? 1 : 0];
        // lien direct vers un choix : ?o=<oeuvre>&s=tee|sweat|poster&f=50x70&c=noir&pour=cadeau
        var q = new URLSearchParams(location.search);
        if (['poster', 'tee', 'sweat'].indexOf(q.get('s')) >= 0) etat.support = q.get('s');
        if (q.get('f') && o.posters.indexOf(q.get('f')) >= 0) etat.taille = 'poster-' + q.get('f');
        if (q.get('c') && (etat.support === 'tee' || etat.support === 'sweat') && tarifs[etat.support].couleurs[q.get('c')]) etat.couleur[etat.support] = q.get('c');
        if (q.get('pour') === 'cadeau') etat.pour = 'cadeau';
        img.onload = dessiner; img.src = o.img; rendre();
        addEventListener('resize', dessiner);
      });
  }
  demarrer();
})();
