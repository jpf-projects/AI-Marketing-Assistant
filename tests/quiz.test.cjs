"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const publicDir = path.join(__dirname, "..", "public");
const dataCode = fs.readFileSync(path.join(publicDir, "js", "quiz-data.js"), "utf8");
const appCode = fs.readFileSync(path.join(publicDir, "js", "app.js"), "utf8");

function boot(search = "") {
  let handler;
  const events=[];
  let playCalls = 0;
  let preconnect = null;
  let pageShow;
  const link = { innerHTML: "", busy: false, opening: false,
    classList: {add() {link.opening=true;}, remove() {link.opening=false;}, contains() {return link.opening;}},
    setAttribute(name,value) {if(name==="aria-busy") link.busy=value==="true";},
    removeAttribute(name) {if(name==="aria-busy") link.busy=false;}
  };
  const app = {
    innerHTML: "", dataset: {},
    addEventListener(event, callback) { assert.equal(event, "click"); handler = callback; },
    contains() { return true; },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
  const mediaEvents = {};
  const playback = { paused:true, label:"", classList:{toggle(name,value){playback.paused=value;}}, setAttribute(name,value){if(name==="aria-label") playback.label=value;} };
  const clip = { muted:false, paused:true, addEventListener(name,fn){mediaEvents[name]=fn;}, play() { playCalls++; this.paused=false; mediaEvents.play?.(); return Promise.resolve(); }, pause(){this.paused=true;mediaEvents.pause?.();} };
  const context = vm.createContext({
    window: { QuizAnalytics:{track(name,params){events.push({name,params});}}, location: { search }, scrollTo() {}, addEventListener(event,fn){if(event==="pageshow") pageShow=fn;} },
    document: {
      createElement(tag){assert.equal(tag,"link");return {remove(){preconnect=null;}};},
      head:{appendChild(node){preconnect=node;}},
      getElementById(id) {
        if (id === "app") return app;
        if (id === "checkout-preconnect") return preconnect;
        if (id === "checkout" && app.innerHTML.includes('id="checkout"')) return link;
        if (id === "demo-playback" && app.innerHTML.includes('id="demo-playback"')) return playback;
        if (id === "question-demo" && app.innerHTML.includes('id="question-demo"')) return clip;
        return null;
      }
    },
    setTimeout(fn) { fn(); },
    URL, URLSearchParams
  });
  vm.runInContext(dataCode, context);
  vm.runInContext(appCode, context);
  const button = dataset => handler({ target: { closest(selector) { return selector==="button" ? { dataset, querySelector() {return null;} } : null; } } });
  return {
    app, clip, playback, events, emitMedia:(name)=>mediaEvents[name]?.(), toggleDemo:()=>button({action:"toggle-demo"}), link, getPreconnect:()=>preconnect, clickCheckout:()=>handler({button:0,target:{closest(selector){return selector==="a#checkout"?link:null;}}}), restorePage:()=>pageShow(), getPlayCalls: () => playCalls, config: context.window.QUIZ_CONFIG,
    start: () => button({action:"start"}),
    choose: choice => button({choice:String(choice)}),
    result: () => button({action:"result"}),
    back: () => button({action:"back"}),
    restart: () => button({action:"restart"})
  };
}

for (const [index, key] of ["solo", "begin", "agency"].entries()) {
  test("fluxo " + key + ": 5 perguntas, vídeo separado, personalização, preço e UTM", () => {
    const quiz = boot("?utm_source=meta&utm_campaign=teste");
    assert.match(quiz.app.innerHTML, /Começar diagnóstico gratuito/);
    quiz.start();
    quiz.choose(index);
    assert.ok(quiz.app.innerHTML.includes(quiz.config.profiles[key].q2.title));
    quiz.choose(1); quiz.choose(0); quiz.choose(1);
    assert.match(quiz.app.innerHTML, /Pergunta 5 de 5/);
    assert.doesNotMatch(quiz.app.innerHTML, /<video/);
    quiz.choose(2);
    assert.match(quiz.app.innerHTML, /autoplay loop muted playsinline/);
    assert.doesNotMatch(quiz.app.innerHTML, /<video[^>]*\bcontrols\b/);
    assert.equal(quiz.clip.muted, true);
    assert.equal(quiz.getPlayCalls(), 1);
    quiz.result();
    assert.ok(quiz.app.innerHTML.includes(quiz.config.profiles[key].title));
    assert.ok(quiz.app.innerHTML.includes(quiz.config.profiles[key].introByRoutine[0]));
    assert.ok(quiz.app.innerHTML.includes(quiz.config.nextSteps[1].toLocaleLowerCase("pt-BR")));
    assert.match(quiz.app.innerHTML, /R\$ 29,90/);
    assert.ok(quiz.app.innerHTML.includes("quiz_" + key));
    assert.match(quiz.app.innerHTML, /utm_source=meta/);
    assert.doesNotMatch(quiz.app.innerHTML, /<video/);
    assert.doesNotMatch(quiz.app.innerHTML, /O que você vai receber|Capa_Manual/);
    quiz.back(); assert.match(quiz.app.innerHTML, /question-demo/);
    quiz.back(); assert.match(quiz.app.innerHTML, /Pergunta 5 de 5/);
    quiz.choose(1); quiz.result(); quiz.restart();
    assert.match(quiz.app.innerHTML, /Começar diagnóstico gratuito/);
  });
}
test("mudança de perfil volta à ramificação correta", () => {
  const quiz=boot(); quiz.start(); quiz.choose(0); quiz.choose(0); quiz.back(); quiz.back(); quiz.choose(2);
  assert.ok(quiz.app.innerHTML.includes(quiz.config.profiles.agency.q2.title));
});
test("UTM existente e src preservados", () => {
  const quiz=boot("?utm_source=ig&src=ad01"); quiz.start(); quiz.choose(0); quiz.choose(0); quiz.choose(0); quiz.choose(0); quiz.choose(0); quiz.result();
  assert.match(quiz.app.innerHTML, /src=ad01/);
  assert.doesNotMatch(quiz.app.innerHTML, /src=quiz_solo/);
});
test("todas as mídias referenciadas existem", () => {
  const files=fs.readdirSync(path.join(publicDir,"assets"));
  for (const filename of ["demo-agentes.mp4","demo-agentes-poster.webp","demo.mp4","demo-poster.webp","logo-transparente.svg","hero.webp",
    "Capa_Manual_do_Comprador.png","Capa_Prompt_Inicial.png","Capa_Base_de_Conhecimento.png","Capa_Fluxo_de_Etapas.png"]) {
    assert.ok(files.includes(filename),filename);
  }
});

test("checkout aquece somente a origem e mantém clique nativo", () => {
  const quiz=boot("?utm_source=meta"); quiz.start(); quiz.choose(0); quiz.choose(0); quiz.choose(0); quiz.choose(0);
  assert.equal(quiz.getPreconnect(),null);
  quiz.choose(0);
  assert.equal(quiz.getPreconnect().rel,"preconnect");
  assert.equal(quiz.getPreconnect().href,"https://pay.cakto.com.br");
  quiz.result();
  assert.match(quiz.app.innerHTML,/href="https:\/\/pay\.cakto\.com\.br\/zhncjga_1527403/);
  quiz.clickCheckout();
  assert.equal(quiz.link.busy,true);
  assert.match(quiz.link.innerHTML,/Abrindo checkout/);
  quiz.restorePage();
  assert.equal(quiz.link.busy,false);
  assert.match(quiz.link.innerHTML,/Quero meu acesso/);
});
test("nenhuma opção vem selecionada ao avançar ou reiniciar", () => {
  const quiz=boot();
  quiz.start();
  assert.doesNotMatch(quiz.app.innerHTML,/aria-pressed="true"/);
  quiz.choose(1);
  assert.doesNotMatch(quiz.app.innerHTML,/aria-pressed="true"/);
  quiz.choose(0);
  assert.doesNotMatch(quiz.app.innerHTML,/aria-pressed="true"/);
  quiz.back();
  assert.equal((quiz.app.innerHTML.match(/aria-pressed="true"/g)||[]).length,1);
  quiz.choose(2);
  assert.doesNotMatch(quiz.app.innerHTML,/aria-pressed="true"/);
  quiz.choose(1); quiz.choose(0); quiz.back(); quiz.back(); quiz.choose(1);
  assert.doesNotMatch(quiz.app.innerHTML,/aria-pressed="true"/);
  quiz.back(); quiz.back(); quiz.back(); quiz.back(); quiz.start();
  assert.doesNotMatch(quiz.app.innerHTML,/aria-pressed="true"/);
});
test("passar o cursor não imita uma resposta selecionada", () => {
  const css=fs.readFileSync(path.join(publicDir,"css","styles.css"),"utf8");
  assert.doesNotMatch(css,/\.choice:hover/);
  assert.match(css,/\.choice\[aria-pressed="true"\]/);
});

test("vídeo sem barra nativa: toque pausa e retoma", () => {
  const quiz=boot(); quiz.start(); for(let i=0;i<5;i++)quiz.choose(0);
  assert.match(quiz.app.innerHTML,/data-action="toggle-demo"/);
  assert.equal(quiz.clip.paused,false);
  assert.equal(quiz.playback.label,"Pausar vídeo de referência");
  quiz.toggleDemo();
  assert.equal(quiz.clip.paused,true);
  assert.equal(quiz.playback.paused,true);
  quiz.toggleDemo();
  assert.equal(quiz.clip.paused,false);
  assert.equal(quiz.playback.paused,false);
});

test("funil envia eventos de navegação sem duplicar conclusão, vídeo ou checkout", () => {
  const q=boot(); q.start(); for(let i=0;i<5;i++)q.choose(0);
  assert.equal(q.events.filter(x=>x.name==="quiz_start").length,1);
  assert.equal(q.events.filter(x=>x.name==="quiz_step_view").length,5);
  assert.equal(q.events.filter(x=>x.name==="quiz_answer").length,5);
  assert.equal(q.events.filter(x=>x.name==="quiz_complete").length,1);
  q.clip.duration=14; q.clip.currentTime=3.5; q.emitMedia("timeupdate");
  q.clip.currentTime=7; q.emitMedia("timeupdate");
  q.clip.currentTime=10.5; q.emitMedia("timeupdate");
  q.clip.currentTime=13.8; q.emitMedia("timeupdate");
  q.clip.currentTime=0.1; q.emitMedia("timeupdate");
  q.clip.currentTime=8; q.emitMedia("timeupdate");
  assert.deepEqual(q.events.filter(x=>x.name==="demo_video_progress").map(x=>x.params.video_percent),[25,50,75,100]);
  q.result(); q.clickCheckout(); q.clickCheckout();
  assert.equal(q.events.filter(x=>x.name==="quiz_result_view").length,1);
  assert.equal(q.events.filter(x=>x.name==="checkout_click").length,1);
  assert.ok(q.events.every(x=>!["purchase","begin_checkout"].includes(x.name)));
});
