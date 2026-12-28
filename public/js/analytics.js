/* Preferências de privacidade e GA4: análise e marketing são escolhas distintas. */
(function analyticsImplementation() {
  "use strict";
  const id = "G-DJ7JWWP88E";
  const key = "ama_analytics_consent_v1";
  const marketingKey = "ama_marketing_consent_v1";
  const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const banner = document.getElementById("analytics-consent");
  const preferences = document.getElementById("analytics-preferences");
  const analyticsOnly = document.getElementById("analytics-accept");
  let choice = "", marketingChoice = "", initialized = false, pageSent = false;
  try { choice = localStorage.getItem(key) || ""; marketingChoice = localStorage.getItem(marketingKey) || ""; } catch {}
  // A recusa antiga continua sendo respeitada. Um aceite apenas de análise nunca autoriza Meta.
  if (choice === "denied" && !marketingChoice) marketingChoice = "denied";
  const validProfiles = new Set(["solo", "begin", "agency"]);
  const events = {
    quiz_start: [], quiz_step_view: ["quiz_step", "quiz_profile"],
    quiz_answer: ["quiz_step", "quiz_option", "quiz_profile"],
    quiz_complete: ["quiz_profile"], demo_video_progress: ["video_percent", "quiz_profile"],
    quiz_result_view: ["quiz_profile"], checkout_click: ["quiz_profile"]
  };
  function safeLocation() {
    const url = new URL(location.href);
    const clean = new URL(url.origin + url.pathname);
    for (const name of ["utm_source","utm_medium","utm_campaign","utm_content","utm_term","src","gclid","fbclid"]) {
      const value = url.searchParams.get(name);
      if (value && value.length <= 180 && !value.includes("@")) clean.searchParams.set(name,value);
    }
    return clean.href;
  }
  function initialize() {
    window["ga-disable-" + id] = false;
    if (!initialized) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag(){ window.dataLayer.push(arguments); };
      window.gtag("consent", "default", {analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
      window.gtag("consent", "update", {analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
      window.gtag("js", new Date());
      window.gtag("set", "linker", {domains:["ai-marketing-assistant-eight-drab.vercel.app","pay.cakto.com.br"],accept_incoming:true});
      window.gtag("config", id, {send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:safeLocation()});
      if (!isLocal) {
        const script = document.createElement("script");
        script.async = true;
        script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
        document.head.appendChild(script);
      }
      initialized = true;
    } else {
      window.gtag("consent", "update", {analytics_storage:"granted"});
    }
    if (!pageSent) {
      window.gtag("event", "page_view", {send_to:id,page_location:safeLocation(),page_title:document.title});
      pageSent = true;
    }
  }
  function setChoice(next, marketing) {
    choice = next;
    marketingChoice = marketing;
    try { localStorage.setItem(key,next); localStorage.setItem(marketingKey,marketing); } catch {}
    window.QuizMeta?.setConsent(marketing === "granted");
    if (next === "granted") initialize();
    else if (initialized) {
      window.gtag("consent","update",{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
      window["ga-disable-" + id] = true;
    }
    banner.hidden = true;
    analyticsOnly.hidden = true;
    preferences.hidden = false;
  }
  window.QuizAnalytics = Object.freeze({
    track(name, values = {}) {
      window.QuizMeta?.track(name);
      if (choice !== "granted" || !initialized || !Object.hasOwn(events,name)) return;
      const params = {send_to:id};
      for (const field of events[name]) {
        const value = values[field];
        if (field === "quiz_profile" && validProfiles.has(value)) params[field] = value;
        else if (field === "quiz_step" && Number.isInteger(value) && value >= 1 && value <= 5) params[field] = String(value);
        else if (field === "quiz_option" && Number.isInteger(value) && value >= 1 && value <= 4) params[field] = String(value);
        else if (field === "video_percent" && [25,50,75,100].includes(value)) params[field] = String(value);
      }
      window.gtag("event", name, params);
    }
  });
  if (choice === "granted") initialize();
  if (marketingChoice === "granted") window.QuizMeta?.setConsent(true);
  preferences.hidden = false;
  if (!(["granted","denied"].includes(choice) && ["granted","denied"].includes(marketingChoice))) banner.hidden = false;
  analyticsOnly.addEventListener("click",()=>setChoice("granted","denied"));
  document.getElementById("marketing-accept").addEventListener("click",()=>setChoice("granted","granted"));
  document.getElementById("analytics-reject").addEventListener("click",()=>setChoice("denied","denied"));
  preferences.addEventListener("click",()=>{
    const show = banner.hidden || analyticsOnly.hidden;
    analyticsOnly.hidden = !show;
    banner.hidden = !show;
  });
})();
