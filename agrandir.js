// Agrandir une oeuvre au clic (21/12/2026, sa demande : « quand on clique, le dessin doit s'agrandir »)
// et zoomer dedans (sa demande suivante : « dans la visionneuse on doit pouvoir zoomer sur le dessin »).
// Visionneuse plein ecran : l'oeuvre entiere, son titre, fleches pour passer aux autres oeuvres visibles
// de la meme section, Echap / clic a cote / bouton pour fermer, glisser du doigt sur telephone.
// Zoom : molette ou clic sur l'oeuvre (souris), pincer a deux doigts ou toucher deux fois (ecran tactile),
// boutons + et -, touches + et -. Une fois zoomee, l'oeuvre se deplace en la faisant glisser.
// Les papiers et les toiles ont une version fine (data-hd) chargee pour le zoom.
(function () {
  var CIBLES = '.oeuvre .cadre img, .grille-sculptures img, .mosaique img, .numeriques img';
  var SECTIONS = '.grille, .grille-sculptures, .mosaique, .numeriques, .boutique-textile';
  var ZMAX = 6;
  var fond, image, legende, liste = [], pos = 0, retour = null;
  var z = 1, tx = 0, ty = 0, base = null;          // zoom courant et decalage, en pixels ecran

  function visible(el) { return el.offsetParent !== null; }
  function titreDe(img) {
    var c = img.closest('.oeuvre, .grille-sculptures > a, figure');
    if (c) {
      var t = c.querySelector('h3, .cartel b, figcaption'), d = c.querySelector('.tech, .cartel span');
      return [t ? t.textContent.trim() : '', d ? d.textContent.trim() : ''];
    }
    // Instantaneite : pas de titre par oeuvre, on reprend le nom de la serie et sa technique
    if (img.closest('.mosaique')) return [img.alt || 'Instantanéité', 'Acrylique sur papier · 36 × 26 cm'];
    return [img.alt || '', ''];
  }

  // --- zoom ---
  function appliquer() {
    image.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + z + ')';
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
    image.src = img.getAttribute('data-hd') || img.currentSrc || img.src; image.alt = t[0];
    legende.innerHTML = '';
    if (t[0]) { var b = document.createElement('b'); b.textContent = t[0]; legende.appendChild(b); }
    if (t[1]) { var s = document.createElement('span'); s.textContent = t[1]; legende.appendChild(s); }
    fond.classList.toggle('seule', liste.length < 2);
  }
  function aller(d) { pos = (pos + d + liste.length) % liste.length; montrer(); }
  function fermer() {
    fond.classList.remove('ouverte'); document.documentElement.classList.remove('visionneuse-ouverte');
    remettre(); image.removeAttribute('src'); if (retour) retour.focus();
  }

  function construire() {
    fond = document.createElement('div'); fond.className = 'visionneuse'; fond.setAttribute('role', 'dialog'); fond.setAttribute('aria-modal', 'true');
    fond.innerHTML = '<button type="button" class="v-fermer" aria-label="Fermer">×</button>' +
      '<div class="v-zoom"><button type="button" class="v-moins" aria-label="Dézoomer">−</button>' +
      '<button type="button" class="v-plus" aria-label="Zoomer">+</button></div>' +
      '<button type="button" class="v-prec" aria-label="Œuvre précédente">‹</button>' +
      '<figure><img alt="" draggable="false"><figcaption></figcaption></figure>' +
      '<button type="button" class="v-suiv" aria-label="Œuvre suivante">›</button>';
    document.body.appendChild(fond);
    image = fond.querySelector('img'); legende = fond.querySelector('figcaption');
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
    image.addEventListener('mousedown', function (e) { if (e.button !== 0) return; e.preventDefault(); tire = [e.clientX - tx, e.clientY - ty]; bouge = false; });
    addEventListener('mousemove', function (e) {
      if (!tire || z === 1) return;
      var nx = e.clientX - tire[0], ny = e.clientY - tire[1];
      if (Math.abs(nx - tx) + Math.abs(ny - ty) > 2) bouge = true;
      tx = nx; ty = ny; borner(); appliquer();
    });
    addEventListener('mouseup', function () { tire = null; });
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
      } else if (z === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && liste.length > 1) {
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
