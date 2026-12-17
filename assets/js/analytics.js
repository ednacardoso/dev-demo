/* =========================================================
   Google Analytics 4 + Consent Mode v2 (LGPD)
   >>> Troque GA_ID pelo ID da sua propriedade GA4 (G-XXXXXXXXXX) <<<
   Carregado de forma síncrona no <head>, antes de qualquer outro script.
   ========================================================= */
(function () {
  var GA_ID = 'G-XXXXXXXXXX';

  var GRANTED = { analytics_storage: 'granted', ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' };
  var DENIED = { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;

  var stored = null;
  try { stored = localStorage.getItem('cookie_consent'); } catch (e) {}

  // Padrão: negado até o visitante aceitar (exigência da LGPD / Consent Mode v2)
  gtag('consent', 'default', Object.assign({}, DENIED, {
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500
  }));
  if (stored === 'granted') gtag('consent', 'update', GRANTED);

  gtag('js', new Date());
  gtag('config', GA_ID);

  // Só carrega a biblioteca quando um ID real estiver configurado
  if (GA_ID && GA_ID.indexOf('XXXX') === -1) {
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }

  window.consent = {
    get: function () { return stored; },
    set: function (state) {
      stored = state;
      try { localStorage.setItem('cookie_consent', state); } catch (e) {}
      gtag('consent', 'update', state === 'granted' ? GRANTED : DENIED);
    }
  };

  document.documentElement.classList.add('js');
})();
