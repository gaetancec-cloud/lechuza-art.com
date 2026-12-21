// Agrandir une oeuvre au clic (21/12/2026, sa demande : « quand on clique, le dessin doit s'agrandir »)
// et zoomer dedans (sa demande suivante : « dans la visionneuse on doit pouvoir zoomer sur le dessin »).
// Visionneuse plein ecran : l'oeuvre entiere, son titre, fleches pour passer aux autres oeuvres visibles
// de la meme section, Echap / clic a cote / bouton pour fermer, glisser du doigt sur telephone.
// Zoom : molette ou clic sur l'oeuvre (souris), pincer a deux doigts ou toucher deux fois (ecran tactile),
// boutons + et -, touches + et -. Une fois zoomee, l'oeuvre se deplace en la faisant glisser.
// Les papiers et les toiles ont une version fine (data-hd) chargee pour le zoom.
(function () {
  var T = function (s) { return (window.LECHUZA_T || {})[s] || s; };   // traduction (pages en/ et es/)
  var CIBLES = '.oeuvre .cadre img, .grille-sculptures img, .mosaique img, .numeriques img, .bande-portraits img, .triptyque img';
  var SECTIONS = '.grille, .grille-sculptures, .mosaique, .numeriques, .boutique-textile, .bande-portraits, .triptyque';
  var ZMAX = 6;
  var fond, image, legende, liste = [], pos = 0, retour = null;
  var z = 1, tx = 0, ty = 0, base = null;          // zoom courant et decalage, en pixels ecran
  // Angles de vue d'une sculpture (data-vues) : glisser horizontalement fait tourner, « Tourner » anime.
  var vues = null, angle = 0, depart = 0, bandeau, tourneur = null, bTourner, prech = [];

  function visible(el) { return el.offsetParent !== null; }
  // sur la grille, chaque sculpture annonce ses angles de vue
  Array.prototype.forEach.call(document.querySelectorAll('.grille-sculptures img[data-vues]'), function (img) {
    var n = img.getAttribute('data-vues').split('|').length, c = img.parentNode.querySelector('.cartel');
    if (c && n > 1) { var e = document.createElement('em'); e.className = 'nb-vues'; e.textContent = '↻ ' + n + T(' vues'); c.appendChild(e); }
  });
  function titreDe(img) {
    var c = img.closest('.oeuvre, .grille-sculptures > a, figure');
    if (c) {
      var t = c.querySelector('h3, .cartel b, figcaption'), d = c.querySelector('.tech, .cartel span, figcaption small');
      var tt = t ? (t.firstChild && t.firstChild.nodeType === 3 && d && t.contains(d) ? t.firstChild.nodeValue : t.textContent) : '';
      return [tt.trim(), d ? d.textContent.trim() : ''];
    }
    // Instantaneite : pas de titre par oeuvre, on reprend le nom de la serie et sa technique
    if (img.closest('.mosaique')) return [img.alt || T('Instantanéité'), T('Acrylique sur papier · 36 × 26 cm')];
    if (img.closest('.triptyque')) return [img.alt, T('Toile · 50 × 50 cm · 2025')];
    return [img.alt || '', ''];
  }

  // --- zoom ---
  // dessin numerique : ses pixels nets quand il est agrandi au-dela de sa taille d'origine (lisse quand il est reduit)
  function nettete() { image.classList.toggle('pixels', /hd-num-/.test(image.src) && image.getBoundingClientRect().width > image.naturalWidth); }
  function appliquer() {
    image.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + z + ')';
    nettete();
    fond.classList.toggle('zoomee', z > 1.001);
  }
  function borner() {
    if (z <= 1.001) { z = 1; tx = 0; ty = 0; return; }
    var w = base.width * z, h = base.height * z, W = innerWidth, H = innerHeight;
    // l'oeuvre agrandie ne quitte pas l'ecran : on peut aller jusqu'a ses bords, pas au-dela
    var gx = base.left, gy = base.top;
    var minX = w > W ? W - w - gx : (W - w) / 2 - gx, maxX = w > W ? -gx : (W - w) / 2 - gx;
    var minY = h > H ? H - h - gy : (H - h) / 2 - gy, maxY = h > H ? -gy : (H - h) / 2 - gy;
    tx = Math.min(maxX, Math.max(minX, tx)); ty = Math.min(maxY, Math.max(minY, ty));
  }
  function zoomer(nz, px, py) {           // zoom vers nz autour du point ecran (px, py)
    nz = Math.min(ZMAX, Math.max(1, nz));
    if (px === undefined) { px = innerWidth / 2; py = innerHeight / 2; }
    var rx = px - base.left, ry = py - base.top;
    tx = rx - (rx - tx) * (nz / z); ty = ry - (ry - ty) * (nz / z); z = nz;
    borner(); appliquer();
  }
  function remettre() { z = 1; tx = 0; ty = 0; image.style.transform = ''; fond.classList.remove('zoomee'); }
  function mesurer() { var t = image.style.transform; image.style.transform = ''; base = image.getBoundingClientRect(); image.style.transform = t; }

  function montrer() {
    var img = liste[pos], t = titreDe(img);
    remettre();
    arreterTour();
    vues = img.getAttribute('data-vues') ? img.getAttribute('data-vues').split('|') : null;
    bandeau.innerHTML = '';
    if (vues) {
      angle = depart = parseInt(img.getAttribute('data-vue-depart'), 10) || 0;   // toujours l'angle de presentation en arrivant
      var pv = img.getAttribute('data-vignettes').split('|');
      prech = vues.map(function (u) { var i = new Image(); i.src = u; return i; });   // angles precharges : rotation fluide
      pv.forEach(function (u, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'v-angle'; b.setAttribute('aria-label', T('Angle ') + (i + 1));
        b.innerHTML = '<img alt="" src="' + u + '">'; b.onclick = function () { arreterTour(); voirAngle(i); };
        bandeau.appendChild(b);
      });
      image.src = vues[angle];
    } else image.src = img.getAttribute('data-hd') || img.currentSrc || img.src;
    image.onload = nettete;
    image.alt = t[0];
    fond.classList.toggle('a-vues', !!vues); marquerAngle();
    legende.innerHTML = '';
    if (t[0]) { var b = document.createElement('b'); b.textContent = t[0]; legende.appendChild(b); }
    if (t[1]) { var s = document.createElement('span'); s.textContent = t[1]; legende.appendChild(s); }
    // chaque oeuvre mene a ses tirages : poster, t-shirt, sweat (sa demande du 21/12/2026)
    if (!img.closest('.boutique-textile')) {
      var id = img.getAttribute('src').split('/').pop().replace(/\.[a-z]+$/i, '').toLowerCase().replace(/[^a-z0-9-]/g, '-');
      // 22/12 : une oeuvre retiree de la vente (photo a refaire) n'est pas dans le catalogue : pas de bouton
      var cat = window.LECHUZA_B && window.LECHUZA_B.catalogue && window.LECHUZA_B.catalogue();
      if (cat && Object.keys(cat).length && !cat[id]) { fond.classList.toggle('seule', liste.length < 2); return; }
      var l = document.createElement('a'); l.className = 'v-tirage'; l.href = 'commander.html?o=' + encodeURIComponent(id);
      l.textContent = T('Imprimer cette œuvre · poster, t-shirt, sweat'); legende.appendChild(l);
    }
    fond.classList.toggle('seule', liste.length < 2);
  }
  function marquerAngle() { Array.prototype.forEach.call(bandeau.children, function (b, i) { b.classList.toggle('actif', i === angle); }); }
  function voirAngle(i) { if (!vues) return; angle = (i + vues.length) % vues.length; remettre(); image.src = vues[angle]; marquerAngle(); }
  function arreterTour() { if (tourneur) { clearInterval(tourneur); tourneur = null; } if (bTourner) bTourner.classList.remove('en-cours'); }
  function tourner() {
    if (tourneur) { arreterTour(); return; }
    // un tour complet qui se termine sur l'angle de presentation (sa demande du 21/12)
    var restant = vues.length + (depart - angle + vues.length) % vues.length - 1;   // tour entier, puis jusqu'a l'angle de presentation
    bTourner.classList.add('en-cours'); voirAngle(angle + 1);
    if (restant <= 0) { arreterTour(); return; }
    tourneur = setInterval(function () { voirAngle(angle + 1); if (--restant <= 0) arreterTour(); }, 1100);
  }
  function aller(d) { pos = (pos + d + liste.length) % liste.length; montrer(); }
  function fermer() {
    fond.classList.remove('ouverte'); document.documentElement.classList.remove('visionneuse-ouverte');
    arreterTour(); remettre(); image.removeAttribute('src'); if (retour) retour.focus();
  }

  function construire() {
    fond = document.createElement('div'); fond.className = 'visionneuse'; fond.setAttribute('role', 'dialog'); fond.setAttribute('aria-modal', 'true');
    fond.innerHTML = '<button type="button" class="v-fermer" aria-label="' + T('Fermer') + '">×</button>' +
      '<div class="v-zoom"><button type="button" class="v-moins" aria-label="' + T('Dézoomer') + '">−</button>' +
      '<button type="button" class="v-plus" aria-label="' + T('Zoomer') + '">+</button></div>' +
      '<button type="button" class="v-prec" aria-label="' + T('Œuvre précédente') + '">‹</button>' +
      '<figure><img alt="" draggable="false"><figcaption></figcaption></figure>' +
      '<button type="button" class="v-suiv" aria-label="' + T('Œuvre suivante') + '">›</button>' +
      '<div class="v-vues"><button type="button" class="v-tourner">↻ ' + T('Tourner') + '</button><div class="v-angles"></div>' +
      '<span class="v-aide">' + T('Glissez sur la sculpture pour tourner autour') + '</span></div>';
    document.body.appendChild(fond);
    image = fond.querySelector('figure img'); legende = fond.querySelector('figcaption');
    bandeau = fond.querySelector('.v-angles'); bTourner = fond.querySelector('.v-tourner'); bTourner.onclick = tourner;
    image.addEventListener('load', mesurer);
    addEventListener('resize', function () { if (fond.classList.contains('ouverte')) { remettre(); mesurer(); } });
    fond.querySelector('.v-fermer').onclick = fermer;
    fond.querySelector('.v-prec').onclick = function () { aller(-1); };
    fond.querySelector('.v-suiv').onclick = function () { aller(1); };
    fond.querySelector('.v-plus').onclick = function () { mesurer(); zoomer(z * 1.6); };
    fond.querySelector('.v-moins').onclick = function () { mesurer(); zoomer(z / 1.6); };
    fond.addEventListener('click', function (e) { if ((e.target === fond || e.target.tagName === 'FIGURE') && z === 1) fermer(); });

    // souris : molette = zoom ; clic sur l'oeuvre = zoom x2,5 / retour ; glisser = deplacer
    fond.addEventListener('wheel', function (e) {
      e.preventDefault(); if (!base) mesurer();
      zoomer(z * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
    }, { passive: false });
    var tire = null, bouge = false;
    var rot = null;
    image.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return; e.preventDefault(); tire = [e.clientX - tx, e.clientY - ty]; bouge = false;
      rot = (vues && z === 1) ? [e.clientX, angle] : null;
    });
    addEventListener('mousemove', function (e) {
      if (rot) {                                // sculpture non zoomee : glisser = tourner, un angle tous les 70 px
        var pas = Math.round((rot[0] - e.clientX) / 70);
        if (pas) { bouge = true; arreterTour(); }
        if (rot[1] + pas !== angle && pas) voirAngle(rot[1] + pas);
        return;
      }
      if (!tire || z === 1) return;
      var nx = e.clientX - tire[0], ny = e.clientY - tire[1];
      if (Math.abs(nx - tx) + Math.abs(ny - ty) > 2) bouge = true;
      tx = nx; ty = ny; borner(); appliquer();
    });
    addEventListener('mouseup', function () { tire = null; rot = null; });
    image.addEventListener('click', function (e) {
      if (e.pointerType === 'touch' || bouge) { bouge = false; return; }
      mesurer(); if (z > 1) { remettre(); } else zoomer(2.5, e.clientX, e.clientY);
    });

    // doigts : pincer = zoom, glisser = deplacer (zoomee) ou changer d'oeuvre (non zoomee), double toucher = zoom
    var t0 = null, d0 = 0, z0 = 1, m0 = null, dernier = 0;
    function dist(a, b) { return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
    fond.addEventListener('touchstart', function (e) {
      if (e.target.closest('button')) return;
      mesurer();
      if (e.touches.length === 2) {
        d0 = dist(e.touches[0], e.touches[1]); z0 = z; t0 = null;
        m0 = [(e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2, tx, ty];
      } else if (e.touches.length === 1) {
        t0 = [e.touches[0].clientX, e.touches[0].clientY, tx, ty, Date.now()];
      }
    }, { passive: true });
    fond.addEventListener('touchmove', function (e) {
      if (e.touches.length === 2 && d0) {
        e.preventDefault();
        var mx = (e.touches[0].clientX + e.touches[1].clientX) / 2, my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        z = z0; tx = m0[2] + (mx - m0[0]); ty = m0[3] + (my - m0[1]);
        zoomer(z0 * dist(e.touches[0], e.touches[1]) / d0, mx, my);
      } else if (e.touches.length === 1 && t0 && z === 1 && vues) {
        e.preventDefault(); arreterTour();
        var pas = Math.round((t0[0] - e.touches[0].clientX) / 55);
        if (t0[5] === undefined) t0[5] = angle;
        if (pas && t0[5] + pas !== angle) voirAngle(t0[5] + pas);
      } else if (e.touches.length === 1 && t0 && z > 1) {
        e.preventDefault();
        tx = t0[2] + e.touches[0].clientX - t0[0]; ty = t0[3] + e.touches[0].clientY - t0[1]; borner(); appliquer();
      }
    }, { passive: false });
    fond.addEventListener('touchend', function (e) {
      if (e.touches.length) return;
      if (d0) { d0 = 0; return; }
      if (!t0) return;
      var x = e.changedTouches[0].clientX, y = e.changedTouches[0].clientY, dx = x - t0[0], dy = y - t0[1];
      var court = Date.now() - t0[4] < 300 && Math.abs(dx) < 10 && Math.abs(dy) < 10;
      if (court && e.target === image) {
        var maintenant = Date.now();
        if (maintenant - dernier < 320) { dernier = 0; if (z > 1) remettre(); else zoomer(2.5, x, y); }
        else dernier = maintenant;
      } else if (z === 1 && !vues && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && liste.length > 1) {
        aller(dx < 0 ? 1 : -1);
      }
      t0 = null;
    });

    document.addEventListener('keydown', function (e) {
      if (!fond.classList.contains('ouverte')) return;
      if (e.key === 'Escape') { if (z > 1) remettre(); else fermer(); }
      else if (e.key === 'ArrowLeft' && z === 1) aller(-1); else if (e.key === 'ArrowRight' && z === 1) aller(1);
      else if (e.key === '+' || e.key === '=') { mesurer(); zoomer(z * 1.6); }
      else if (e.key === '-') { mesurer(); zoomer(z / 1.6); }
    });
  }

  document.addEventListener('click', function (e) {
    if (fond && fond.contains(e.target)) return;
    var img = e.target.closest && e.target.closest(CIBLES);
    if (!img) {
      var cadre = e.target.closest && e.target.closest('.oeuvre .cadre, .grille-sculptures > a');
      img = cadre ? cadre.querySelector('img') : null;
    }
    if (!img) return;
    e.preventDefault();
    if (!fond) construire();
    var section = img.closest(SECTIONS);
    liste = section ? Array.prototype.filter.call(section.querySelectorAll('img'), visible) : [img];
    pos = Math.max(0, liste.indexOf(img)); retour = img.closest('a') || null;
    montrer(); fond.classList.add('ouverte'); document.documentElement.classList.add('visionneuse-ouverte');
    fond.querySelector('.v-fermer').focus();
  });
})();

// Ecrire a l'artiste (22/12/2026, sa remarque : « écrire à l'artiste ne fonctionne pas »).
// Un lien mailto n'ouvre rien sur un ordinateur sans logiciel de messagerie (Gmail lu dans le navigateur) :
// chaque lien e-mail du site ouvre un petit choix — Gmail, Outlook, l'application de messagerie, copier l'adresse.
(function () {
  var T = function (s) { return (window.LECHUZA_T || {})[s] || s; };
  var boite = null;
  function fermer() { if (boite) { boite.remove(); boite = null; } }
  function ouvrir(href) {
    fermer();
    var u = href.replace(/^mailto:/i, ''), q = u.indexOf('?');
    var adresse = decodeURIComponent(q < 0 ? u : u.slice(0, q));
    var objet = ''; if (q >= 0) { var m = /(?:^|&)subject=([^&]*)/i.exec(u.slice(q + 1)); if (m) objet = decodeURIComponent(m[1].replace(/\+/g, ' ')); }
    var e = encodeURIComponent;
    var gmail = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + e(adresse) + (objet ? '&su=' + e(objet) : '');
    var outlook = 'https://outlook.live.com/mail/0/deeplink/compose?to=' + e(adresse) + (objet ? '&subject=' + e(objet) : '');
    boite = document.createElement('div');
    boite.className = 'ecrire-fond';
    boite.innerHTML = '<div class="ecrire" role="dialog" aria-modal="true" aria-label="' + T('Écrire à l\'artiste') + '">' +
      '<button type="button" class="ecrire-fermer" aria-label="' + T('Fermer') + '">×</button>' +
      '<h3>' + T('Écrire à l\'artiste') + '</h3>' +
      '<p class="ecrire-adresse"></p>' +
      '<a class="bouton plein" target="_blank" rel="noopener" href="' + gmail + '">' + T('Écrire avec Gmail') + '</a>' +
      '<a class="bouton" target="_blank" rel="noopener" href="' + outlook + '">' + T('Écrire avec Outlook') + '</a>' +
      '<a class="bouton" href="' + href.replace(/"/g, '&quot;') + '" data-direct="1">' + T('Ouvrir ma messagerie') + '</a>' +
      '<button type="button" class="bouton ecrire-copier">' + T('Copier l\'adresse') + '</button>' +
      '</div>';
    boite.querySelector('.ecrire-adresse').textContent = adresse;
    document.body.appendChild(boite);
    boite.addEventListener('click', function (ev) {
      if (ev.target === boite || ev.target.closest('.ecrire-fermer')) { fermer(); return; }
      var c = ev.target.closest('.ecrire-copier');
      if (c) {
        var ok = function () { c.textContent = T('Adresse copiée'); };
        if (navigator.clipboard) navigator.clipboard.writeText(adresse).then(ok, function () {}); 
        else { var t = document.createElement('textarea'); t.value = adresse; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); ok(); } catch (x) {} t.remove(); }
      } else if (ev.target.closest('a')) setTimeout(fermer, 300);
    });
    boite.querySelector('.bouton.plein').focus();
  }
  document.addEventListener('click', function (ev) {
    if (ev.defaultPrevented || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    var a = ev.target.closest && ev.target.closest('a[href^="mailto:"]');
    if (!a || a.hasAttribute('data-direct')) return;
    ev.preventDefault(); ouvrir(a.getAttribute('href'));
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') fermer(); });
})();
