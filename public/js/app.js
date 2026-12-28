/* Lógica do quiz: navegação, perguntas, resultado e links. */
(() => {
  "use strict";

  const config = window.QUIZ_CONFIG;
  const app = document.getElementById("app");
  const TOTAL = 5;
  const state = { step: 0, answers: {} };

  const escape = value => String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  function checkoutUrl() {
    const url = new URL(config.checkout);
    const query = new URLSearchParams(window.location.search);
    for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "src"]) {
      if (query.has(key)) url.searchParams.set(key, query.get(key));
    }
    if (!url.searchParams.has("src")) {
      url.searchParams.set("src", "quiz_" + state.answers[1]);
    }
    return url.href;
  }

  function getQuestion(step) {
    if (step === 1) return config.common.q1;
    const profile = config.profiles[state.answers[1]];
    if (step === 2) return profile.q2;
    if (step === 3) return profile.q3;
    return step === 4 ? config.common.q4 : config.common.q5;
  }

  function progress(step, finished = false) {
    const percent = Math.round(step / TOTAL * 100);
    const label = finished ? "Diagnóstico concluído" : `Pergunta ${step} de ${TOTAL}`;
    return `
      <div class="progress">
        <div class="progress-row"><span>${label}</span><span>${percent}%</span></div>
        <div class="track" role="progressbar" aria-valuenow="${step}" aria-valuemin="0" aria-valuemax="${TOTAL}">
          <div class="bar" style="width:${percent}%"></div>
        </div>
      </div>`;
  }

  function renderIntro() {
    return `
      <section class="hero question">
        <div class="hero-visual">
          <img src="${config.assets.hero}" alt="Cena ilustrativa de uma empreendedora trabalhando no computador">
          <div class="hero-note">Você conhece seu negócio. A IA pode apoiar a execução.</div>
        </div>
        <div class="hero-copy">
          <p class="eyebrow">Descubra seu próximo passo</p>
          <h1>O que trava os anúncios da sua empresa?</h1>
          <p class="sub">Descubra como a inteligência artificial pode ajudar você a anunciar com mais autonomia, de acordo com a realidade do seu negócio.</p>
          <div class="pill-list">
            <span class="pill">5 perguntas</span><span class="pill">1 minuto</span>
            <span class="pill">Resultado personalizado</span>
          </div>
          <button class="primary" data-action="start">Começar diagnóstico gratuito</button>
          <p class="micro">Sem cadastro. Sem compromisso.</p>
        </div>
      </section>`;
  }

  function renderVisual(step) {
    if (step === 1) return "";
    if (step === 5) {
      return `
        <aside class="context-visual demo-card">
          <video id="question-demo" controls autoplay loop muted playsinline preload="metadata"
            poster="assets/demo-poster.webp" aria-label="Demonstração real do ChatGPT operando no Gerenciador de Anúncios">
            <source src="assets/demo.mp4" type="video/mp4">
            Seu navegador não suporta vídeo.
          </video>
          <div class="visual-copy"><strong>Veja o agente em ação</strong>
            <p>Gravação real do ChatGPT no Gerenciador de Anúncios.</p>
          </div>
        </aside>`;
    }
    const key = state.answers[1];
    const details = {
      2: { image: config.assets[key], ...config.context[key] },
      3: {
        image: config.assets[key === "agency" ? "agency" : key === "solo" ? "cost" : "begin"],
        title: "Pense na sua rotina",
        desc: "O que você faria diferente se pudesse contar com orientação?"
      },
      4: {
        image: config.assets.goal, title: "Qual é o seu próximo objetivo?",
        desc: "Marketing precisa atender a uma necessidade real da sua empresa."
      }
    }[step];
    return `
      <aside class="context-visual">
        <img src="${details.image}" alt="${escape(details.title)}">
        <div class="visual-copy">
          <strong>${escape(details.title)}</strong><p>${escape(details.desc)}</p>
        </div>
      </aside>`;
  }

  function renderChoice(option, index, step) {
    const value = typeof option === "string" ? index : option.key;
    const text = typeof option === "string" ? option : option.text;
    const selected = state.answers[step] === value;
    const indicator = step === 1
      ? `<img class="choice-thumb" src="${config.assets[option.key]}" alt="">`
      : '<span class="circle" aria-hidden="true"></span>';
    const detail = option.detail ? `<small>${escape(option.detail)}</small>` : "";
    return `
      <button class="choice" data-choice="${index}" aria-pressed="${selected}">
        ${indicator}<span class="choice-label">${escape(text)}${detail}</span>
      </button>`;
  }

  function renderQuestion(step) {
    const question = getQuestion(step);
    return `
      <section class="question">
        ${progress(step)}
        <div class="question-layout ${step === 1 ? "question-first" : ""}">
          ${renderVisual(step)}
          <div class="question-main">
            <h1>${escape(question.title)}</h1>
            <p class="sub">${escape(question.sub || "Escolha a opção que mais representa sua situação.")}</p>
            <div class="choices">
              ${question.options.map((option, index) => renderChoice(option, index, step)).join("")}
            </div>
            <div class="foot">
              <button class="back" data-action="back">Voltar</button>
              <span class="step-hint">Selecione para avançar</span>
            </div>
          </div>
        </div>
      </section>`;
  }

  function renderResult() {
    const key = state.answers[1];
    const offer = config.offer;
    const covers = offer.covers.map(cover =>
      `<img src="${cover.src}" alt="${escape(cover.alt)}" loading="lazy">`
    ).join("");
    return `
      <section class="question final-compact">
        ${progress(TOTAL, true)}
        <div class="result">
          <span class="result-label">${escape(config.profiles[key].label)}</span>
          <h1>${escape(config.headlines[key])}</h1>
          <p class="sub">${escape(config.snippets[key])}</p>
          <div class="next-step">
            <span>Seu próximo passo</span>
            <strong>${escape(config.nextSteps[state.answers[4]])}</strong>
          </div>
          <div id="oferta" class="offer">
            <div class="offer-top">
              <div class="offer-main">
                <p class="eyebrow">${escape(offer.name)}</p>
                <h2>${escape(offer.title)}</h2>
                <p>${escape(offer.description)}</p>
              </div>
              <div class="covers">${covers}</div>
            </div>
            <div class="purchase-row">
              <div><p class="price">${escape(offer.price)}</p>
                <span class="money-note">Pagamento único · Acesso ao método</span></div>
              <a class="primary" id="checkout" href="${escape(checkoutUrl())}">Quero acessar por ${escape(offer.price)}</a>
            </div>
            <span class="disclosure">${escape(offer.disclosure)}</span>
          </div>
          <div class="foot">
            <button class="back" data-action="back">Voltar</button>
            <button class="restart" data-action="restart">Refazer diagnóstico</button>
          </div>
        </div>
      </section>`;
  }

  function render() {
    app.innerHTML = state.step === 0
      ? renderIntro()
      : state.step <= TOTAL ? renderQuestion(state.step) : renderResult();

    const clip = document.getElementById("question-demo");
    if (clip) {
      clip.muted = true;
      clip.play().catch(() => {
        // Se a política do navegador bloquear autoplay, os controles ficam disponíveis.
      });
    }
    window.scrollTo(0, 0);
  }

  function answer(index) {
    const step = state.step;
    const option = getQuestion(step).options[index];
    if (option === undefined) return;
    const value = step === 1 ? option.key : index;
    if (step === 1 && state.answers[1] !== value) {
      delete state.answers[2];
      delete state.answers[3];
    }
    state.answers[step] = value;
    state.step++;
    render();
  }

  // Uma única escuta no contêiner: funciona também depois de trocar de tela.
  app.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || !app.contains(button)) return;
    if (button.dataset.choice !== undefined) {
      if (state.step >= 1 && state.step <= TOTAL) answer(Number(button.dataset.choice));
      return;
    }
    switch (button.dataset.action) {
      case "start": state.step = 1; break;
      case "back": state.step = Math.max(0, state.step - 1); break;
      case "restart": state.step = 0; state.answers = {}; break;
      default: return;
    }
    render();
  });

  render();
})();