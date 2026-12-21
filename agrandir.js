// Agrandir une oeuvre au clic (21/12/2026, sa demande : « quand on clique, le dessin doit s'agrandir »).
// Visionneuse plein ecran : l'oeuvre entiere, son titre, fleches pour passer aux autres oeuvres visibles
// de la meme section, Echap / clic a cote / bouton pour fermer, glisser du doigt sur telephone.
(function () {
  var CIBLES = '.oeuvre .cadre img, .grille-sculptures img, .mosaique img, .numeriques img';
  var SECTIONS = '.grille, .grille-sculptures, .mosaique, .numeriques';
  var fond, image, legende, liste = [], pos = 0, retour = null;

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
  function montrer() {
    var img = liste[pos], t = titreDe(img);
    image.src = img.currentSrc || img.src; image.alt = t[0];
    legende.innerHTML = '';
    if (t[0]) { var b = document.createElement('b'); b.textContent = t[0]; legende.appendChild(b); }
    if (t[1]) { var s = document.createElement('span'); s.textContent = t[1]; legende.appendChild(s); }
    fond.classList.toggle('seule', liste.length < 2);
  }
  function aller(d) { pos = (pos + d + liste.length) % liste.length; montrer(); }
  function fermer() {
    fond.classList.remove('ouverte'); document.documentElement.classList.remove('visionneuse-ouverte');
    image.removeAttribute('src'); if (retour) retour.focus();
  }
  function construire() {
    fond = document.createElement('div'); fond.className = 'visionneuse'; fond.setAttribute('role', 'dialog'); fond.setAttribute('aria-modal', 'true');
    fond.innerHTML = '<button type="button" class="v-fermer" aria-label="Fermer">×</button>' +
      '<button type="button" class="v-prec" aria-label="Œuvre précédente">‹</button>' +
      '<figure><img alt=""><figcaption></figcaption></figure>' +
      '<button type="button" class="v-suiv" aria-label="Œuvre suivante">›</button>';
    document.body.appendChild(fond);
    image = fond.querySelector('img'); legende = fond.querySelector('figcaption');
    fond.querySelector('.v-fermer').onclick = fermer;
    fond.querySelector('.v-prec').onclick = function () { aller(-1); };
    fond.querySelector('.v-suiv').onclick = function () { aller(1); };
    fond.addEventListener('click', function (e) { if (e.target === fond || e.target.tagName === 'FIGURE') fermer(); });
    var x0 = null;
    fond.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    fond.addEventListener('touchend', function (e) {
      if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50 && liste.length > 1) aller(dx < 0 ? 1 : -1);
    });
    document.addEventListener('keydown', function (e) {
      if (!fond.classList.contains('ouverte')) return;
      if (e.key === 'Escape') fermer(); else if (e.key === 'ArrowLeft') aller(-1); else if (e.key === 'ArrowRight') aller(1);
    });
  }
  document.addEventListener('click', function (e) {
    var img = e.target.closest && e.target.closest(CIBLES.split(', ').map(function (s) { return s; }).join(', '));
    if (!img || img.tagName !== 'IMG') {
      var cadre = e.target.closest && e.target.closest('.oeuvre .cadre, .grille-sculptures > a');
      img = cadre ? cadre.querySelector('img') : null;
    }
    if (!img) return;
    e.preventDefault();
    if (!fond) construire();
    var section = img.closest(SECTIONS);
    liste = Array.prototype.filter.call(section.querySelectorAll('img'), visible);
    pos = Math.max(0, liste.indexOf(img)); retour = img.closest('a') || null;
    montrer(); fond.classList.add('ouverte'); document.documentElement.classList.add('visionneuse-ouverte');
    fond.querySelector('.v-fermer').focus();
  });
})();
