// Renoncer a un achat en ligne (22/12/2026) : articles L221-21 et D221-5 du code de la consommation. Deux temps imposes par le
// texte : la declaration, puis « confirmer la retractation ». Le service de paiement l'enregistre avec la date et l'heure ; le
// relais envoie l'accuse de reception par e-mail et previent Gaetan. Aucune condition n'est verifiee ici : rien ne doit bloquer.
(function () {
  var T = function (s) { return (window.LECHUZA_T || {})[s] || s; };
  var B = window.LECHUZA_B, $ = function (s) { return document.querySelector(s); }, envoi = null;
  var CHAMPS = ['nom', 'mail', 'commande', 'articles'];
  var val = function (c) { return $('#rt-' + c).value.trim(); };
  function voir(quoi) { ['saisie', 'relire', 'fait'].forEach(function (x) { $('#rt-' + x).hidden = x !== quoi; }); $('#rt-' + quoi).scrollIntoView({ block: 'center' }); }
  function resume(d) {
    return [[T('Nom et prénom'), d.nom], [T('E-mail'), d.mail], [T('Commande'), d.commande || T('Celle passée avec cette adresse e-mail')], [T('Articles'), d.articles || T('Toute la commande')]];
  }
  function lister(ou, lignes) {
    ou.textContent = '';
    lignes.forEach(function (l) { var d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = l[0]; b.textContent = l[1]; d.append(a, b); ou.append(d); });
  }
  $('#rt-saisie').addEventListener('submit', function (e) {
    e.preventDefault();
    var faux = [val('nom').length < 2 && 'nom', !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('mail')) && 'mail'].filter(Boolean);
    ['nom', 'mail'].forEach(function (c) { $('#rt-' + c).classList.toggle('manque', faux.indexOf(c) >= 0); });
    $('#rt-manque').hidden = !faux.length;
    if (faux.length) { $('#rt-' + faux[0]).focus(); return; }
    envoi = { langue: B.langue, site: $('#rt-site').value }; CHAMPS.forEach(function (c) { envoi[c] = val(c); });
    lister($('#rt-resume'), resume(envoi)); $('#rt-erreur').hidden = true; voir('relire');
  });
  $('#rt-modifier').onclick = function () { voir('saisie'); };
  $('#rt-confirmer').onclick = function () {
    var b = this; b.disabled = true; b.textContent = T('Envoi en cours…'); $('#rt-erreur').hidden = true;
    var fin = function () { b.disabled = false; b.textContent = T('Confirmer la rétractation'); };
    fetch(B.paiement + '/retractation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(envoi) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        fin(); if (!j.id) throw new Error(j.erreur);
        var lignes = [[T('Numéro'), j.id], [T('Envoyée le'), j.heure]].concat(resume(j.declaration));
        lister($('#rt-recu'), lignes); voir('fait');
        $('#rt-copie').onclick = function () {
          var texte = T('Rétractation') + ' · Lechuza\r\n\r\n' + lignes.map(function (l) { return l[0] + ' : ' + l[1]; }).join('\r\n') + '\r\n\r\n' + $('#rt-suite').innerText;
          var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + texte], { type: 'text/plain;charset=utf-8' })); a.download = j.id + '.txt'; document.body.append(a); a.click(); a.remove();
        };
      })
      .catch(function () { fin(); $('#rt-erreur').hidden = false; });
  };
})();
