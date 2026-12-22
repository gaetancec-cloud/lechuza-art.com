// Galerie : chaque section montre quelques oeuvres en facade, qui changent chaque lundi,
// et un bouton « Voir plus » deplie la section (21/12/2026). Avec data-pas, il deplie par paquets.
// Calcule dans le navigateur d'apres la date : rien a republier chaque semaine.
(function () {
  var T = function (s) { return (window.LECHUZA_T || {})[s] || s; };   // traduction (pages en/ et es/)
  var d = new Date();
  var jours = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  var semaine = Math.floor((jours + 3) / 7); // le 1er janvier 1970 etait un jeudi : la semaine tourne le lundi
  var blocs = document.querySelectorAll('[data-facade]');
  Array.prototype.forEach.call(blocs, function (bloc) {
    var items = Array.prototype.slice.call(bloc.children);
    var n = items.length, k = parseInt(bloc.getAttribute('data-facade'), 10);
    if (!(k > 0) || n <= k) return;
    var pas = parseInt(bloc.getAttribute('data-pas'), 10) || n - k;
    var debut = (semaine * k) % n;
    var ordre = items.slice(debut).concat(items.slice(0, debut));
    ordre.forEach(function (el, i) {
      bloc.appendChild(el);
      if (i >= k) el.classList.add('en-reserve');
    });
    bloc.classList.add('a-facade');
    var montres = k;
    var ligne = document.createElement('div'); ligne.className = 'ligne-voir-plus';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'voir-plus';
    function libelle() {
      b.textContent = montres >= n ? T('Voir moins') : T('Voir plus') + ' (' + (n - montres) + ')';
      b.setAttribute('aria-expanded', montres > k ? 'true' : 'false');
    }
    b.addEventListener('click', function () {
      if (montres >= n) {
        for (var i = k; i < n; i++) ordre[i].classList.add('en-reserve');
        montres = k;
        if (bloc.getBoundingClientRect().top < 0) bloc.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        var fin = Math.min(n, montres + pas);
        for (var j = montres; j < fin; j++) ordre[j].classList.remove('en-reserve');
        montres = fin;
      }
      libelle();
    });
    libelle();
    ligne.appendChild(b); bloc.parentNode.insertBefore(ligne, bloc.nextSibling);
  });
})();
