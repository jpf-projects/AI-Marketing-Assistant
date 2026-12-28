/* Navegação, feedback visual e personalização. */
(function appImplementation() {
  "use strict";
  const config = window.QUIZ_CONFIG;
  const app = document.getElementById("app");
  const TOTAL = 5, DEMO = TOTAL + 1, RESULT = TOTAL + 2;
  const state = { step: 0, answers: {}, locked: false };
  let tracked = new Set();
  const track = (name, params = {}) => window.QuizAnalytics?.track(name, params);
  function trackOnce(key,name,params) {
    if (tracked.has(key)) return;
    tracked.add(key);
    track(name,params);
  }
  const profileParams = () => ({quiz_profile:state.answers[1]});
  const escape = value => String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  // SVGs decorativos locais: nenhum pacote, fonte ou imagem externa.
  const icons = {
    arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
    left:'<path d="M19 12H5m6 6-6-6 6-6"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    chevron:'<path d="m9 18 6-6-6-6"/>',
    spark:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>',
    megaphone:'<path d="M3 11v2a2 2 0 0 0 2 2h3l3 5h3l-2-5m-4-5 11-5v14l-11-5V10Zm11-1h2v6h-2"/>',
    users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    wallet:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 9h18m-5 5h3"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    sliders:'<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="8" cy="7" r="2" fill="currentColor" stroke="none"/><circle cx="16" cy="12" r="2" fill="currentColor" stroke="none"/><circle cx="10" cy="17" r="2" fill="currentColor" stroke="none"/>',
    chart:'<path d="M4 4v16h16M8 16l4-5 4 2 4-7"/><path d="M16 6h4v4"/>',
    image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.5"/><path d="m3 16 5-4 4 3 4-5 5 5"/>',
    list:'<path d="M9 6h12M9 12h12M9 18h12M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"/>',
    message:'<path d="M20 11a8 8 0 0 1-8 8H4l2-4a8 8 0 1 1 14-4Z"/><path d="M8 11h8"/>',
    pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    play:'<path d="m9 5 11 7-11 7V5Z"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
  };
  const icon = name => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.spark}</svg>`;
  const tones = {megaphone:"amber",spark:"green",users:"blue",clock:"amber",wallet:"amber",target:"blue",sliders:"blue",chart:"green",image:"violet",list:"blue",message:"green",pin:"amber"};
  const iconTile = name => `<span class="icon-tile tone-${tones[name] || "green"}">${icon(name)}</span>`;

  function checkoutUrl() {
    const url = new URL(config.checkout);
    const query = new URLSearchParams(window.location.search);
    for (const key of ["utm_source","utm_medium","utm_campaign","utm_content","utm_term","src"]) {
      if (query.has(key)) url.searchParams.set(key, query.get(key));
    }
    if (!url.searchParams.has("src")) url.searchParams.set("src", "quiz_" + state.answers[1]);
    return url.href;
  }
  // Prepara apenas DNS/TCP/TLS do domínio. Não busca a página do checkout,
  // não antecipa pixels e não simula InitiateCheckout.
  function warmCheckoutConnection() {
    const origin = new URL(config.checkout).origin;
    const previous = document.getElementById("checkout-preconnect");
    if (previous) previous.remove();
    const link = document.createElement("link");
    link.id = "checkout-preconnect";
    link.rel = "preconnect";
    link.href = origin;
    document.head.appendChild(link);
  }
  function resetCheckoutFeedback() {
    const link = document.getElementById("checkout");
    if (!link || !link.classList.contains("is-opening")) return;
    link.classList.remove("is-opening");
    link.removeAttribute("aria-busy");
    link.innerHTML = `Quero meu acesso ${icon("arrow")}`;
  }
  function getQuestion(step) {
    if (step === 1) return config.common.q1;
    const profile = config.profiles[state.answers[1]];
    return step === 2 ? profile.q2 : step === 3 ? profile.q3 : step === 4 ? config.common.q4 : config.common.q5;
  }
  function progress(step) {
    const complete = step > TOTAL;
    const label = step === DEMO ? "Respostas concluídas" : complete ? "Seu diagnóstico" : `Pergunta ${step} de ${TOTAL}`;
    const segments = Array.from({length:TOTAL},(_,i)=>`<span class="${complete || i < step-1 ? "done" : i === step-1 ? "current" : ""}"></span>`).join("");
    return `<div class="progress">
      <div class="progress-row"><span>${complete ? icon("check") : ""}${label}</span><span>${complete ? "5 de 5" : `${step-1} concluídas`}</span></div>
      <div class="segments" role="progressbar" aria-label="Perguntas respondidas" aria-valuemin="0" aria-valuemax="${TOTAL}" aria-valuenow="${complete ? TOTAL : step-1}">${segments}</div>
    </div>`;
  }
  function nav(back = true) {
    return `<div class="foot">${back ? `<button class="back" data-action="back">${icon("left")} Voltar</button>` : ""}<span class="step-hint">Toque em uma opção para avançar</span></div>`;
  }
  function renderIntro() {
    return `<section class="screen intro">
      <div class="hero-photo">
        <img src="${config.assets.hero}" alt="Empreendedora trabalhando em seu negócio" fetchpriority="high">
        <span class="hero-chip">${icon("spark")} Inteligência artificial na prática</span>
      </div>
      <div class="hero-copy">
        <span class="kicker"><span class="tiny-dot"></span> DIAGNÓSTICO DE MARKETING</span>
        <h1 tabindex="-1">Descubra como ter <em>mais autonomia</em> nos anúncios da sua empresa.</h1>
        <p class="lead">Responda 5 perguntas e veja como a IA pode ajudar você a anunciar de acordo com sua realidade.</p>
        <div class="hero-meta"><span>${icon("clock")} Cerca de 1 min</span><span>${icon("check")} Recomendação personalizada</span></div>
        <button class="primary" data-action="start">Começar diagnóstico gratuito ${icon("arrow")}</button>
        <p class="micro">${icon("lock")} Sem cadastro. Sem compromisso.</p>
      </div>
    </section>`;
  }
  function renderChoice(option,index,step,question) {
    const value = typeof option === "string" ? index : option.key;
    const label = typeof option === "string" ? option : option.text;
    const name = typeof option === "string" ? question.icons[index] : option.icon;
    const detail = typeof option === "object" && option.detail ? `<small>${escape(option.detail)}</small>` : "";
    return `<button class="choice" data-choice="${index}" aria-pressed="${state.answers[step] === value}">
      ${iconTile(name)}<span class="choice-label">${escape(label)}${detail}</span>
      <span class="choice-arrow">${icon("chevron")}</span>
    </button>`;
  }
  function renderQuestion(step) {
    const q = getQuestion(step);
    const sections = ["","SUA REALIDADE","SEU DESAFIO","SUA ROTINA","SEU OBJETIVO","SEU ASSISTENTE"];
    return `<section class="screen question">
      ${progress(step)}
      <div class="question-body">
        <p class="kicker">${sections[step]}</p>
        <h1 tabindex="-1">${escape(q.title)}</h1>
        ${q.sub ? `<p class="lead compact">${escape(q.sub)}</p>` : ""}
        <div class="choices">${q.options.map((option,index)=>renderChoice(option,index,step,q)).join("")}</div>
        ${nav()}
      </div>
    </section>`;
  }
  function renderDemo() {
    return `<section class="screen proof">
      ${progress(DEMO)}
      <div class="proof-copy">
        <p class="kicker"><span class="tiny-dot"></span> VEJA NA PRÁTICA</p>
        <h1 tabindex="-1">Você faz o pedido.<br>O assistente ajuda a executar.</h1>
        <p class="lead">Configure seu ChatGPT para ajudar a operar o Gerenciador de Anúncios, com sua autorização.</p>
        <div class="demo-card">
          <button type="button" class="demo-playback is-paused" id="demo-playback" data-action="toggle-demo" aria-label="Reproduzir vídeo de referência">
          <video id="question-demo" autoplay loop muted playsinline disablepictureinpicture disableremoteplayback preload="metadata" poster="${config.assets.poster}" aria-label="Vídeo de referência de agentes de IA operando o Gerenciador de Anúncios">
            <source src="${config.assets.demo}" type="video/mp4">
            Seu navegador não suporta vídeo.
          </video>
          <span class="demo-play-icon" aria-hidden="true">${icon("play")}</span>
          </button>
          <div class="demo-caption"><span class="live-dot"></span> <span>Referência: outros agentes</span><span style="white-space:nowrap">· 14 s</span></div>
        </div>
        <button class="primary" data-action="result">Ver minha recomendação ${icon("arrow")}</button>
        <div class="foot"><button class="back" data-action="back">${icon("left")} Voltar</button><span class="step-hint">Seu diagnóstico está pronto</span></div>
      </div>
    </section>`;
  }
  function renderResult() {
    const key = state.answers[1], profile = config.profiles[key], offer = config.offer;
    const goal = config.nextSteps[state.answers[4]];
    return `<section class="screen result">
      <div class="result-top">
        <div class="result-badge">${icon("check")} Diagnóstico concluído</div>
        <h1 tabindex="-1">${escape(profile.title)}</h1>
        <p class="lead">${escape(profile.introByRoutine[state.answers[3]])}</p>
        <p class="recommendation"><strong>Seu próximo passo:</strong> ${escape(goal.toLocaleLowerCase("pt-BR"))}.</p>
      </div>
      <section class="offer">
        <p class="kicker">${escape(offer.name)}</p>
        <h2>Seu assistente de marketing com IA.</h2>
        <p class="offer-sub">Método e tutoriais para configurar seu ChatGPT.</p>
        <div class="purchase-price"><strong>${escape(offer.price)}</strong><span>Pagamento único</span></div>
        <a class="primary purchase-cta" id="checkout" href="${escape(checkoutUrl())}">Quero meu acesso ${icon("arrow")}</a>
      </section>
      <div class="result-bottom">
        <p class="disclosure">${escape(offer.disclosure)}</p>
        <div class="foot result-foot"><button class="back" data-action="back">${icon("left")} Voltar</button><button class="restart" data-action="restart">Refazer diagnóstico</button></div>
      </div>
    </section>`;
  }

  function render(focus = false) {
    const step = state.step;
    app.dataset.stage = step === 0 ? "intro" : step <= TOTAL ? "question" : step === DEMO ? "demo" : "result";
    app.innerHTML = step === 0 ? renderIntro() : step <= TOTAL ? renderQuestion(step) : step === DEMO ? renderDemo() : renderResult();
    if (step >= 1 && step <= TOTAL) trackOnce("step_"+step,"quiz_step_view",{quiz_step:step,...profileParams()});
    if (step === DEMO || step === RESULT) warmCheckoutConnection();
    if (step === RESULT) trackOnce("result","quiz_result_view",profileParams());
    if (focus) app.querySelector("h1")?.focus({preventScroll:true});
    window.scrollTo({top:0,left:0,behavior:"instant"});
    const clip = document.getElementById("question-demo");
    if (clip) {
      clip.muted = true;
      const playback = document.getElementById("demo-playback");
      const sync = () => {
        playback.classList.toggle("is-paused", clip.paused);
        playback.setAttribute("aria-label", clip.paused ? "Reproduzir vídeo de referência" : "Pausar vídeo de referência");
      };
      clip.addEventListener("play", sync);
      clip.addEventListener("pause", sync);
      let lastTime = 0;
      const trackProgress = () => {
        if (!Number.isFinite(clip.duration) || clip.duration <= 0) return;
        const now = clip.currentTime;
        for (const percent of [25,50,75]) {
          if (now >= clip.duration * percent / 100) trackOnce("video_"+percent,"demo_video_progress",{video_percent:percent,...profileParams()});
        }
        if (clip.ended || (now < lastTime && lastTime >= clip.duration - .55)) {
          trackOnce("video_100","demo_video_progress",{video_percent:100,...profileParams()});
        }
        lastTime = now;
      };
      clip.addEventListener("timeupdate", trackProgress);
      clip.addEventListener("ended", trackProgress);
      sync();
      clip.play().then(sync).catch(sync); // Se o autoplay falhar, o toque inicia o vídeo.
    }
    state.locked = false;
  }
  function answer(index,button) {
    const step = state.step;
    const option = getQuestion(step).options[index];
    if (option === undefined || state.locked) return;
    state.locked = true;
    const value = step === 1 ? option.key : index;
    // Ao avançar, a próxima pergunta deve exigir uma nova escolha.
    // Ao voltar, a resposta anterior continua visível para revisão.
    for (let later = step + 1; later <= TOTAL; later++) delete state.answers[later];
    state.answers[step] = value;
    track("quiz_answer",{quiz_step:step,quiz_option:index+1,...profileParams()});
    if (step === TOTAL) trackOnce("complete","quiz_complete",profileParams());
    app.querySelectorAll(".choice").forEach(choice=>choice.setAttribute("aria-pressed",String(choice===button)));
    const feedback = button.querySelector(".choice-arrow");
    if (feedback) feedback.innerHTML = icon("check");
    setTimeout(()=>{state.step++; render(true);},140);
  }
  // Link nativo: nenhuma chamada HTTP ou espera de JavaScript antes da navegação.
  // O estado apenas confirma o clique; não impede abrir em outra aba.
  window.addEventListener("pageshow", resetCheckoutFeedback);
  app.addEventListener("click",event=>{
    const link = event.target.closest("a#checkout");
    if (link && app.contains(link)) {
      trackOnce("checkout","checkout_click",profileParams());
      if (event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        link.classList.add("is-opening");
        link.setAttribute("aria-busy","true");
        link.innerHTML = 'Abrindo checkout… <span class="checkout-spinner" aria-hidden="true"></span>';
      }
      return;
    }
    const button=event.target.closest("button");
    if (!button || !app.contains(button) || state.locked) return;
    if (button.dataset.choice !== undefined && state.step>=1 && state.step<=TOTAL) {
      answer(Number(button.dataset.choice),button); return;
    }
    switch(button.dataset.action) {
      case "start": state.step=1; state.answers={}; tracked=new Set(); track("quiz_start"); break;
      case "toggle-demo": {
        const clip = document.getElementById("question-demo");
        if (clip) {
          if (clip.paused) clip.play().catch(()=>{});
          else clip.pause();
        }
        return;
      }
      case "result": state.step=RESULT; break;
      case "back": state.step=Math.max(0,state.step-1); break;
      case "restart": state.step=0;state.answers={};break;
      default:return;
    }
    render(true);
  });
  render();
})();
