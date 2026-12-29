// « Le client voit une image, prend le poster, l'ajoute a son panier : rien ne l'encourage a voir le reste de la
// boutique » (22/12/2026). Juste apres l'ajout, et dans le panier : le MEME dessin en t-shirt et en sweat, les casquettes
// et bonnets, avec leur prix et la remise du prochain article. Rien n'est ajoute a sa place : chaque carte mene au choix.
(function () {
  var T = function (s) { return (window.LECHUZA_T || {})[s] || s; };
  var B = window.LECHUZA_B, C = window.LechuzaCalcul;
  var TEE = 'M210 70C235 98 365 98 390 70L470 100L562 192L502 252L455 216L455 562L145 562L145 216L98 252L38 192L130 100Z';
  var SWEAT = 'M210 70C235 98 365 98 390 70L458 94Q522 118 548 222L588 500L522 516L468 262L466 532Q470 552 455 556Q300 570 145 556Q130 552 134 532L132 262L78 516L12 500L52 222Q78 118 142 94Z';
  var PHOTOS = { 'num-mer-jolie': 'mer-jolie', 'num-strange-bird': 'strange-bird', 'num-apparition': 'apparition', anglaise: 'anglaise', bedouine: 'bedouine', africaine: 'africaine', logo: 'logo', 'esquisse-bedouine': 'esquisse-bedouine', 'esquisse-artemise': 'esquisse-artemise', 'esquisse-eh-hop': 'esquisse-eh-hop', 'esquisse-impuissance': 'esquisse-impuissance' };
  // couleur du vetement sur ces photos : le lien ouvre le meme
  var COUL = { tee: { 'num-strange-bird': 'noir', 'num-apparition': 'noir', africaine: 'noir', logo: 'noir' }, sweat: { 'num-mer-jolie': 'bleunuit', 'num-apparition': 'bleunuit', africaine: 'noir', logo: 'sable', 'esquisse-bedouine': 'noir' } };

  function visuel(art, oid, coul) {
    var o = B.catalogue()[oid];
    if (/^(poster|cadre)-/.test(art)) return '<img src="' + B.base + o.i + '" alt="" loading="lazy" class="env-poster">';
    if (art === 'zip') return '<img src="' + B.base + 'img/vif/zip-' + oid + '-' + coul.replace('noir-', '') + '.jpg" alt="" loading="lazy">';
    if (!/^(tee|sweat)$/.test(art)) return '<img src="' + B.image({ art: art, oid: oid, coul: coul }) + '" alt="" loading="lazy">';
    if (PHOTOS[oid]) return '<img src="' + B.base + 'img/vif/' + art + '-' + PHOTOS[oid] + '.jpg" alt="" loading="lazy">';
    return '<svg viewBox="0 0 600 610" aria-hidden="true"><path d="' + (art === 'tee' ? TEE : SWEAT) + '" fill="' + (coul === 'noir' ? '#1c1c1e' : '#fbfaf6') + '" stroke="rgba(0,0,0,.16)" stroke-width="3"/>' +
      '<path d="M210 70C235 112 365 112 390 70" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="3"/><image href="' + B.base + o.i + '" x="192" y="157" width="216" height="225" preserveAspectRatio="xMidYMin meet"' + (coul === 'noir' && o.f === 'noir' && !o.g ? ' style="mix-blend-mode:lighten"' : '') + '/></svg>';
  }
  B.envies = function (cible, oid) {
    var cat = B.catalogue(), panier = B.panier(), o = cat[oid], liste = [];
    if (!o) { oid = 'madonne-citrons'; o = cat[oid]; }
    var dessin = !/-(moyen|coeur)$/.test(oid) ? oid : o.m, teinte = function (a) { return o.c ? o.c[0] : (COUL[a] || {})[dessin] || (o.f === 'noir' && !PHOTOS[dessin] ? 'noir' : 'blanc'); };
    var meme = o.m ? '' : T('Le même dessin');
    liste.push(['tee', dessin, teinte('tee'), meme], ['casquette-brodee', 'esquisse-bedouine', 'pierre'], ['sweat', dessin, teinte('sweat'), meme]);
    if (((B.prix().reserve || {}).zip || []).indexOf(dessin) >= 0) liste.push(['zip', dessin, 'noir-logo', meme]);
    if (o.p.length) liste.push(['poster-' + (o.p.indexOf('50x70') >= 0 ? '50x70' : o.p[0]), oid, '', meme]);
    else liste.push(['poster-50x70', 'madonne-citrons', '']);
    liste.push(['bonnet-brode', 'logo', 'noir'], ['bob-brode', 'esquisse-bedouine', 'noir'], ['casquette-imprimee', 'esquisse-bedouine', 'filet']);
    var famille = function (a) { return a.replace(/^(poster|cadre)-.*/, 'poster'); };
    liste = liste.filter(function (x) {
      return cat[x[1]] && B.prixDe(x[0], x[2] || '-') !== null && !panier.some(function (l) { return l.oid === x[1] && famille(l.art) === famille(x[0]); });
    });
    cible.innerHTML = ''; cible.hidden = !liste.length; if (!liste.length) return;
    var h = document.createElement('p'); h.className = 'env-titre'; h.innerHTML = '<strong></strong><span></span>';
    h.firstChild.textContent = T('Lechuza, c\'est aussi à porter'); h.lastChild.textContent = B.prochainLot(); cible.appendChild(h);
    var r = document.createElement('div'); r.className = 'env-rang'; cible.appendChild(r);
    liste.forEach(function (x) {
      var a = document.createElement('a'); a.className = 'env-carte';
      a.href = 'commander.html?o=' + x[1].replace(/-impuissance$/, '-ole').replace(/^paix-gaza$/, 'paix') + '&s=' + x[0].split('-').slice(0, /^poster/.test(x[0]) ? 1 : 9).join('-') + (/^poster/.test(x[0]) ? '&f=' + x[0].split('-')[1] : '') + (x[2] ? '&c=' + x[2] : '');
      a.innerHTML = '<span class="env-img">' + visuel(x[0], x[1], x[2]) + '</span><em></em><small></small><i></i>';
      a.querySelector('em').textContent = C.nom(B.prix(), x[0], B.langue); a.querySelector('small').textContent = x[3] || cat[x[1]].titre;
      a.querySelector('i').textContent = B.format(B.prixDe(x[0], x[2] || '-')); r.appendChild(a);
    });
    var t = document.createElement('a'); t.className = 'env-tout'; t.href = 'boutique-textile.html'; t.textContent = T('Voir toute la boutique'); cible.appendChild(t);
  };
})();
