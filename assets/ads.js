/* ===========================================================
   CalculaNómina.es — consentimiento y publicidad
   -----------------------------------------------------------
   Este archivo hace tres cosas, en este orden:

   1. Declara el Modo de consentimiento de Google (Consent Mode
      v2) con todo DENEGADO por defecto. Es lo que exige la
      política de consentimiento de usuarios de la UE de Google
      y el artículo 22.2 de la LSSI-CE: no se pueden instalar
      cookies publicitarias antes de obtener el consentimiento.

   2. Muestra el banner de consentimiento si el visitante aún
      no ha elegido, y guarda su decisión en localStorage.

   3. Solo cuando hay consentimiento, carga adsbygoogle.js e
      inicializa las unidades de anuncio de la página.

   -----------------------------------------------------------
   SI ACTIVAS EL CMP DE GOOGLE (AdSense → Privacidad y mensajes)
   pon CN_CONSENT_MODE = 'google-cmp' más abajo. Ese CMP está
   certificado para el TCF europeo y sustituye a este banner;
   dejar los dos activos mostraría dos avisos al visitante.
   =========================================================== */

(function () {
  'use strict';

  /* ---------------- Configuración ---------------- */

  // 'builtin'    → banner propio de este archivo (por defecto).
  // 'google-cmp' → delega en Privacidad y mensajes de AdSense.
  var CN_CONSENT_MODE = 'builtin';

  var CLIENT = 'ca-pub-6845567164292830';

  // IDs de bloque de anuncio creados en AdSense → Anuncios → Por
  // unidad de anuncio. Deja la cadena vacía mientras no exista el
  // bloque: la unidad no se renderiza y no se envía ninguna
  // petición inválida a Google.
  var SLOTS = {
    'articulo-1': '',
    'articulo-2': '',
    'resultado':  ''
  };

  var STORAGE_KEY = 'cn-consent-v1';
  var loaded = false;

  /* ---------------- Consent Mode v2 ---------------- */

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  function readChoice() {
    try { return window.localStorage.getItem(STORAGE_KEY); }
    catch (e) { return null; }   // navegación privada, cookies bloqueadas
  }
  function writeChoice(value) {
    try { window.localStorage.setItem(STORAGE_KEY, value); } catch (e) {}
  }

  var choice = readChoice();

  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    wait_for_update: 500
  });

  if (choice === 'granted') {
    gtag('consent', 'update', {
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'granted'
    });
  }

  /* ---------------- Carga de AdSense ---------------- */

  function loadAdSense() {
    if (loaded) return;
    loaded = true;

    var s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' +
            encodeURIComponent(CLIENT);
    s.onload = initUnits;
    // Un bloqueador de anuncios impide la carga: no es un error de
    // la página, simplemente no habrá anuncios. Ocultamos los huecos.
    s.onerror = collapseEmptyUnits;
    document.head.appendChild(s);
  }

  function initUnits() {
    var units = document.querySelectorAll('.ad-unit ins.adsbygoogle');
    for (var i = 0; i < units.length; i++) {
      var ins = units[i];
      var name = ins.getAttribute('data-cn-slot');
      var slot = SLOTS[name];

      if (!slot) {
        // Sin ID de bloque configurado: se oculta el hueco en vez de
        // dejar un espacio en blanco en medio del contenido.
        collapse(ins);
        continue;
      }

      ins.setAttribute('data-ad-client', CLIENT);
      ins.setAttribute('data-ad-slot', slot);
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch (e) {
        collapse(ins);
      }
    }
  }

  function collapse(ins) {
    var box = ins.closest ? ins.closest('.ad-unit') : null;
    if (box) box.setAttribute('data-cn-ad-empty', 'true');
  }

  function collapseEmptyUnits() {
    var units = document.querySelectorAll('.ad-unit ins.adsbygoogle');
    for (var i = 0; i < units.length; i++) collapse(units[i]);
  }

  /* ---------------- Banner ---------------- */

  function buildBanner() {
    var el = document.createElement('div');
    el.className = 'cn-consent';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('aria-label', 'Aviso de cookies');
    el.innerHTML =
      '<div class="cn-consent__inner">' +
        '<div class="cn-consent__text">' +
          'Usamos cookies propias para recordar tus preferencias y cookies de ' +
          'terceros de <strong>Google AdSense</strong> para mostrar publicidad. ' +
          'La calculadora funciona igual si las rechazas: los datos que ' +
          'introduces nunca salen de tu navegador. ' +
          '<a href="/cookies.html">Política de cookies</a>.' +
        '</div>' +
        '<div class="cn-consent__actions">' +
          '<button type="button" data-cn="reject">Rechazar</button>' +
          '<button type="button" data-cn="accept" class="is-primary">Aceptar</button>' +
        '</div>' +
      '</div>';

    el.querySelector('[data-cn="accept"]').addEventListener('click', function () {
      writeChoice('granted');
      gtag('consent', 'update', {
        ad_storage: 'granted',
        ad_user_data: 'granted',
        ad_personalization: 'granted',
        analytics_storage: 'granted'
      });
      el.remove();
      loadAdSense();
    });

    el.querySelector('[data-cn="reject"]').addEventListener('click', function () {
      writeChoice('denied');
      el.remove();
      collapseEmptyUnits();
    });

    return el;
  }

  function showBanner() {
    if (document.querySelector('.cn-consent')) return;
    document.body.appendChild(buildBanner());
  }

  // Enlace «Configurar cookies» del pie de página.
  window.cnOpenConsent = function () {
    writeChoice('');
    showBanner();
  };

  /* ---------------- Arranque ---------------- */

  function start() {
    if (CN_CONSENT_MODE === 'google-cmp') {
      // El CMP de Google se encarga del aviso y de bloquear las
      // cookies hasta que haya consentimiento.
      loadAdSense();
      return;
    }
    if (choice === 'granted') { loadAdSense(); return; }
    if (choice === 'denied')  { collapseEmptyUnits(); return; }
    showBanner();
    collapseEmptyUnits();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
