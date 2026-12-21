// Galerie : chaque section montre quelques oeuvres en facade, qui changent chaque lundi,
// et un bouton « Voir plus » deplie toute la section (21/12/2026).
// Calcule dans le navigateur d'apres la date : rien a republier chaque semaine.
(function () {
  var d = new Date();
  var jours = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  var semaine = Math.floor((jours + 3) / 7); // le 1er janvier 1970 etait un jeudi : la semaine tourne le lundi
  var blocs = document.querySelectorAll('[data-facade]');
  Array.prototype.forEach.call(blocs, function (bloc) {
    var items = Array.prototype.slice.call(bloc.children);
    var n = items.length, k = parseInt(bloc.getAttribute('data-facade'), 10);
    if (!(k > 0) || n <= k) return;
    var debut = (semaine * k) % n;
    items.slice(debut).concat(items.slice(0, debut)).forEach(function (el, i) {
      bloc.appendChild(el);
      if (i >= k) el.classList.add('en-reserve');
    });
    bloc.classList.add('a-facade');
    var ligne = document.createElement('div'); ligne.className = 'ligne-voir-plus';
    var b = document.createElement('button'); b.type = 'button'; b.className = 'voir-plus';
    var plus = 'Voir plus (' + (n - k) + ')';
    b.textContent = plus; b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', function () {
      var ouvert = bloc.classList.toggle('ouvert');
      b.textContent = ouvert ? 'Voir moins' : plus;
      b.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
      if (!ouvert && bloc.getBoundingClientRect().top < 0) bloc.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    ligne.appendChild(b); bloc.parentNode.insertBefore(ligne, bloc.nextSibling);
  });
})();
