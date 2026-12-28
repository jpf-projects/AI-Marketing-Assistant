/* Meta Pixel: somente após autorização de marketing. Sem respostas, perfis ou dados de compra. */
(function metaPixelImplementation() {
  "use strict";
  const id = "1047119167748068";
  const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const allowed = new Set(["quiz_start", "quiz_complete", "quiz_result_view", "checkout_click"]);
  let granted = false, initialized = false, pageSent = false;

  function initialize() {
    if (initialized) return;
    const fbq = window.fbq = function () {
      fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments);
    };
    window._fbq = fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    fbq("consent", "grant");
    fbq("set", "autoConfig", false, id);
    fbq("init", id);
    initialized = true;
    if (!isLocal) {
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(script);
    }
  }

  function setConsent(next) {
    granted = next === true;
    if (granted) {
      if (!initialized) initialize();
      else window.fbq("consent", "grant");
      if (!pageSent) {
        window.fbq("trackSingle", id, "PageView");
        pageSent = true;
      }
    } else if (initialized) {
      // Descarta eventos ainda em espera se o visitante revogar antes de carregar a biblioteca.
      if (!window.fbq.callMethod && Array.isArray(window.fbq.queue)) {
        if (window.fbq.queue.some(args => args[0] === "trackSingle" && args[2] === "PageView")) pageSent = false;
        window.fbq.queue = window.fbq.queue.filter(args => !String(args[0]).startsWith("track"));
      }
      window.fbq("consent", "revoke");
      // Remove cookies de marketing primários deste site; não interfere em cookies do checkout.
      for (const name of ["_fbp", "_fbc"]) {
        document.cookie = name + "=; Max-Age=0; Path=/; SameSite=Lax";
        document.cookie = name + "=; Max-Age=0; Path=/; Domain=" + location.hostname + "; SameSite=Lax";
      }
    }
  }

  window.QuizMeta = Object.freeze({
    setConsent,
    track(name) {
      if (!granted || !initialized || !allowed.has(name)) return;
      window.fbq("trackSingleCustom", id, name);
    }
  });
})();
