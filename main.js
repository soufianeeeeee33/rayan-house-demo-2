/* Rayan House : menu mobile, animation d'ouverture, calendrier et formulaire de réservation */
(function () {
  'use strict';
  var root = document.documentElement;
  var DATA = window.RAYAN || { chambres: [], reservations: [], envoi: {}, devise: 'MAD' };

  /* ======================================================
     Animation d'ouverture : démarre quand la photo du hero est prête
     ====================================================== */
  var heroImg = document.querySelector('.hero__media img');
  var started = false;
  function start() {
    if (started) return;
    started = true;
    requestAnimationFrame(function () {
      root.classList.add('is-ready');
      setTimeout(function () { root.classList.add('intro-done'); }, 1600);
    });
  }
  if (!heroImg || heroImg.complete) start();
  else {
    heroImg.addEventListener('load', start, { once: true });
    heroImg.addEventListener('error', start, { once: true });
    setTimeout(start, 2500); // filet de sécurité sur connexion lente
  }

  /* ======================================================
     Menu plein écran
     ====================================================== */
  var toggle = document.querySelector('.menu-toggle');
  var menu = document.getElementById('menu');
  if (toggle && menu) {
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Fermer' : 'Menu';
      menu.hidden = !open;
      document.body.classList.toggle('menu-ouvert', open);
      if (open) {
        var first = menu.querySelector('a');
        if (first) first.focus();
      }
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 960 && !menu.hidden) setOpen(false);
    });
  }

  /* ======================================================
     Outils dates et prix
     ====================================================== */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function nightsBetween(a, b) { return Math.round((b - a) / 86400000); }
  var fmtLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  var fmtMois = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
  function money(n) {
    return new Intl.NumberFormat('fr-FR').format(n) + ' ' + (DATA.devise || 'MAD');
  }
  function chambre(id) {
    for (var i = 0; i < DATA.chambres.length; i++) if (String(DATA.chambres[i].id) === String(id)) return DATA.chambres[i];
    return null;
  }

  /* Prix dans la liste des chambres */
  document.querySelectorAll('[data-prix]').forEach(function (el) {
    var c = chambre(el.getAttribute('data-prix'));
    if (c && typeof c.prix === 'number') el.textContent = money(c.prix);
  });

  /* Nuits déjà prises, par chambre */
  var pris = {};
  DATA.chambres.forEach(function (c) { pris[c.id] = {}; });
  (DATA.reservations || []).forEach(function (r) {
    if (!pris[r.chambre]) pris[r.chambre] = {};
    for (var d = parse(r.du); d < parse(r.au); d = addDays(d, 1)) pris[r.chambre][iso(d)] = true;
  });
  function nuitPrise(dateIso, idChambre) {
    if (idChambre) return !!(pris[idChambre] && pris[idChambre][dateIso]);
    // « Peu importe » : complet seulement si toutes les chambres sont prises
    var ids = Object.keys(pris);
    if (!ids.length) return false;
    return ids.every(function (id) { return pris[id][dateIso]; });
  }

  /* ======================================================
     Calendrier
     ====================================================== */
  var cal = document.getElementById('calendrier');
  var form = document.getElementById('resa');
  if (!cal || !form) return;

  var selChambre = document.getElementById('f-chambre');
  var inArrivee = document.getElementById('f-arrivee');
  var inDepart = document.getElementById('f-depart');
  var resume = document.getElementById('resume-dates');
  var totalBox = document.getElementById('resa-total');
  var statut = document.getElementById('resa-statut');

  var today = new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  var premierMois = new Date(today.getFullYear(), today.getMonth(), 1);
  var dernierMois = new Date(today.getFullYear(), today.getMonth() + 18, 1);
  var vue = new Date(premierMois);
  var debut = null, fin = null;
  var focusDate = new Date(today);
  var JOURS = [['L', 'lundi'], ['M', 'mardi'], ['M', 'mercredi'], ['J', 'jeudi'], ['V', 'vendredi'], ['S', 'samedi'], ['D', 'dimanche']];
  var mq = window.matchMedia('(min-width: 768px)');

  function plageLibre(a, b) { // nuits de a à b-1
    var c = selChambre.value;
    for (var d = new Date(a); d < b; d = addDays(d, 1)) if (nuitPrise(iso(d), c)) return false;
    return true;
  }

  function etat(d) {
    var s = iso(d), c = selChambre.value;
    var passe = d < today;
    var prise = nuitPrise(s, c);
    var possible;
    if (passe) possible = false;
    else if (debut && !fin && d > debut) possible = plageLibre(debut, d); // choix du départ
    else possible = !prise;                                              // choix de l'arrivée
    return { passe: passe, prise: prise, possible: possible };
  }

  function render(garderFocus) {
    var n = mq.matches ? 2 : 1;
    var html = '<div class="cal__nav">' +
      '<button type="button" data-nav="-1"' + (vue <= premierMois ? ' disabled' : '') + '>Mois précédent</button>' +
      '<button type="button" data-nav="1"' + (vue >= dernierMois ? ' disabled' : '') + '>Mois suivant</button>' +
      '</div><div class="cal__mois-wrap">';

    for (var m = 0; m < 2; m++) {
      var mois = new Date(vue.getFullYear(), vue.getMonth() + m, 1);
      var idTitre = 'cal-mois-' + m;
      html += '<div class="cal__mois"' + (m >= n ? ' aria-hidden="true"' : '') + '>' +
        '<p class="cal__nom" id="' + idTitre + '">' + fmtMois.format(mois) + '</p>' +
        '<table role="grid" aria-labelledby="' + idTitre + '"><thead><tr>';
      JOURS.forEach(function (j) { html += '<th scope="col"><abbr title="' + j[1] + '">' + j[0] + '</abbr></th>'; });
      html += '</tr></thead><tbody><tr>';
      var decal = (mois.getDay() + 6) % 7; // lundi = 0
      for (var i = 0; i < decal; i++) html += '<td></td>';
      var nbJours = new Date(mois.getFullYear(), mois.getMonth() + 1, 0).getDate();
      for (var j = 1; j <= nbJours; j++) {
        var d = new Date(mois.getFullYear(), mois.getMonth(), j);
        var s = iso(d), e = etat(d);
        var cls = ['cal__jour'];
        var info = '';
        if (e.prise && !e.passe) { cls.push('is-pris'); info = ', complet'; }
        if (iso(today) === s) cls.push('is-aujourdhui');
        if (debut && s === iso(debut)) { cls.push('is-debut'); info += ', arrivée'; }
        if (fin && s === iso(fin)) { cls.push('is-fin'); info += ', départ'; }
        if (debut && fin && d > debut && d < fin) cls.push('is-dedans');
        var focusable = m < n && s === iso(focusDate);
        html += '<td><button type="button" class="' + cls.join(' ') + '" data-date="' + s + '"' +
          ' tabindex="' + (focusable ? '0' : '-1') + '"' +
          (e.possible ? '' : ' aria-disabled="true"') +
          ((debut && s === iso(debut)) || (fin && s === iso(fin)) ? ' aria-pressed="true"' : '') +
          ' aria-label="' + fmtLong.format(d) + info + (e.possible ? '' : ', indisponible') + '">' + j + '</button></td>';
        if ((decal + j) % 7 === 0 && j < nbJours) html += '</tr><tr>';
      }
      html += '</tr></tbody></table></div>';
    }
    html += '</div>';
    cal.innerHTML = html;

    if (garderFocus) {
      var b = cal.querySelector('[data-date="' + iso(focusDate) + '"]');
      if (b) b.focus();
    }
  }

  function moisVisibles() { return mq.matches ? 2 : 1; }
  function dansVue(d) {
    var a = vue, b = new Date(vue.getFullYear(), vue.getMonth() + moisVisibles(), 1);
    return d >= a && d < b;
  }
  function allerA(d) {
    if (d < today) d = new Date(today);
    focusDate = d;
    if (!dansVue(d)) {
      var cible = new Date(d.getFullYear(), d.getMonth(), 1);
      if (d >= vue) cible = new Date(d.getFullYear(), d.getMonth() - moisVisibles() + 1, 1);
      if (cible < premierMois) cible = new Date(premierMois);
      vue = cible;
    }
    render(true);
  }

  function choisir(d) {
    if (!debut || fin) { debut = d; fin = null; }
    else if (d <= debut) { debut = d; }
    else { fin = d; }
    focusDate = d;
    majChamps();
    render(true);
  }

  function majChamps() {
    inArrivee.value = debut ? iso(debut) : '';
    inDepart.value = fin ? iso(fin) : '';
    if (!debut) resume.textContent = 'Aucune date choisie.';
    else if (!fin) resume.textContent = 'Arrivée le ' + fmtLong.format(debut) + '. Choisissez maintenant le jour de départ.';
    else {
      var n = nightsBetween(debut, fin);
      resume.textContent = 'Du ' + fmtLong.format(debut) + ' au ' + fmtLong.format(fin) + ', ' + n + (n > 1 ? ' nuits.' : ' nuit.');
      document.getElementById('err-dates').hidden = true;
    }
    majTotal();
  }

  function majTotal() {
    if (!debut || !fin) { totalBox.innerHTML = ''; return; }
    var n = nightsBetween(debut, fin);
    var c = chambre(selChambre.value);
    var lignes = '';
    if (!c) {
      lignes = '<dt>Prix</dt><dd>selon la chambre attribuée</dd>';
    } else if (typeof c.prix !== 'number') {
      lignes = '<dt>Prix par nuit</dt><dd>[À COMPLÉTER]</dd>';
    } else {
      lignes = '<dt>' + n + (n > 1 ? ' nuits' : ' nuit') + ' × ' + money(c.prix) + '</dt><dd>' + money(n * c.prix) + '</dd>';
    }
    lignes += '<dt>Taxe de séjour, en plus</dt><dd>env. 1,01 à 1,02 € / pers. / nuit</dd>';
    totalBox.innerHTML = '<dl>' + lignes + '</dl>';
  }

  cal.addEventListener('click', function (e) {
    var nav = e.target.closest('[data-nav]');
    if (nav) {
      var pas = +nav.getAttribute('data-nav');
      vue = new Date(vue.getFullYear(), vue.getMonth() + pas, 1);
      if (vue < premierMois) vue = new Date(premierMois);
      focusDate = new Date(Math.max(vue, today));
      render(false);
      return;
    }
    var b = e.target.closest('.cal__jour');
    if (!b || b.getAttribute('aria-disabled') === 'true') return;
    choisir(parse(b.getAttribute('data-date')));
  });

  cal.addEventListener('keydown', function (e) {
    var b = e.target.closest('.cal__jour');
    if (!b) return;
    var d = parse(b.getAttribute('data-date'));
    var map = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (map[e.key] !== undefined) { e.preventDefault(); allerA(addDays(d, map[e.key])); }
    else if (e.key === 'Home') { e.preventDefault(); allerA(addDays(d, -((d.getDay() + 6) % 7))); }
    else if (e.key === 'End') { e.preventDefault(); allerA(addDays(d, 6 - ((d.getDay() + 6) % 7))); }
    else if (e.key === 'PageUp') { e.preventDefault(); allerA(new Date(d.getFullYear(), d.getMonth() - 1, d.getDate())); }
    else if (e.key === 'PageDown') { e.preventDefault(); allerA(new Date(d.getFullYear(), d.getMonth() + 1, d.getDate())); }
  });

  selChambre.addEventListener('change', function () {
    // Si les dates choisies ne sont plus libres pour cette chambre, on recommence
    if (debut && (nuitPrise(iso(debut), selChambre.value) || (fin && !plageLibre(debut, fin)))) {
      debut = fin = null;
      majChamps();
      resume.textContent = 'Ces dates ne sont pas libres pour cette chambre. Choisissez d\'autres dates.';
    }
    majTotal();
    render(false);
  });

  if (mq.addEventListener) mq.addEventListener('change', function () { render(false); });
  render(false);

  /* Boutons « Choisir » de la liste des chambres */
  document.querySelectorAll('[data-chambre]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      selChambre.value = btn.getAttribute('data-chambre');
      selChambre.dispatchEvent(new Event('change'));
      document.getElementById('reserver').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      selChambre.focus({ preventScroll: true });
    });
  });

  /* ======================================================
     Validation et envoi
     ====================================================== */
  function marquer(champ, idErreur, ok) {
    var err = document.getElementById(idErreur);
    if (champ) {
      champ.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (ok) champ.removeAttribute('aria-describedby'); else champ.setAttribute('aria-describedby', idErreur);
    }
    err.hidden = ok;
    return ok;
  }

  ['f-nom', 'f-tel', 'f-email'].forEach(function (id) {
    document.getElementById(id).addEventListener('input', function () {
      if (this.getAttribute('aria-invalid') === 'true') {
        this.setAttribute('aria-invalid', 'false');
        document.getElementById('err-' + id.slice(2)).hidden = true;
      }
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    statut.textContent = '';
    var nom = document.getElementById('f-nom');
    var tel = document.getElementById('f-tel');
    var mail = document.getElementById('f-email');
    var accord = document.getElementById('f-accord');

    var okDates = marquer(null, 'err-dates', !!(debut && fin));
    var okNom = marquer(nom, 'err-nom', nom.value.trim().length > 1);
    var okTel = marquer(tel, 'err-tel', tel.value.replace(/\D/g, '').length >= 6);
    var okMail = marquer(mail, 'err-email', !mail.value.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim()));
    var okAccord = marquer(accord, 'err-accord', accord.checked);

    if (!(okDates && okNom && okTel && okMail && okAccord)) {
      if (!okDates) { var b = cal.querySelector('[tabindex="0"]'); if (b) b.focus(); }
      else if (!okNom) nom.focus();
      else if (!okTel) tel.focus();
      else if (!okMail) mail.focus();
      else accord.focus();
      return;
    }

    var c = chambre(selChambre.value);
    var demande = {
      chambre: c ? c.nom : 'Peu importe',
      arrivee: iso(debut),
      depart: iso(fin),
      nuits: nightsBetween(debut, fin),
      personnes: document.getElementById('f-personnes').value,
      nom: nom.value.trim(),
      telephone: tel.value.trim(),
      email: mail.value.trim(),
      heure_arrivee: document.getElementById('f-heure').value,
      message: document.getElementById('f-message').value.trim()
    };

    var envoi = DATA.envoi || {};
    var bouton = form.querySelector('.resa__envoi');

    if (envoi.endpoint) {
      bouton.disabled = true;
      bouton.textContent = 'Envoi…';
      fetch(envoi.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(demande)
      }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        statut.textContent = 'Merci ' + demande.nom + ', votre demande est envoyée. Nous vous recontactons pour confirmer la réservation.';
        form.reset(); debut = fin = null; majChamps(); render(false);
      }).catch(function () {
        statut.textContent = 'L\'envoi n\'a pas abouti. Vérifiez votre connexion et réessayez.';
      }).then(function () {
        bouton.disabled = false;
        bouton.textContent = 'Envoyer ma demande';
      });
      return;
    }

    if (envoi.whatsapp) {
      var texte = 'Bonjour, je souhaite réserver à Rayan House.\n' +
        'Chambre : ' + demande.chambre + '\n' +
        'Arrivée : ' + fmtLong.format(debut) + '\n' +
        'Départ : ' + fmtLong.format(fin) + ' (' + demande.nuits + ' nuit' + (demande.nuits > 1 ? 's' : '') + ')\n' +
        'Personnes : ' + demande.personnes + '\n' +
        'Nom : ' + demande.nom + '\nTéléphone : ' + demande.telephone +
        (demande.email ? '\nE-mail : ' + demande.email : '') +
        (demande.heure_arrivee ? '\nArrivée prévue : ' + demande.heure_arrivee : '') +
        (demande.message ? '\n\n' + demande.message : '');
      window.open('https://wa.me/' + envoi.whatsapp + '?text=' + encodeURIComponent(texte), '_blank', 'noopener');
      statut.textContent = 'WhatsApp s\'ouvre avec votre demande. Il ne reste qu\'à l\'envoyer.';
      return;
    }

    statut.textContent = 'Votre demande est prête, mais l\'envoi n\'est pas encore activé sur ce site. [À COMPLÉTER : réglage d\'envoi dans data.js]';
  });
})();
