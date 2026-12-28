"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const code=fs.readFileSync(path.join(__dirname,"..","public","js","analytics.js"),"utf8");
const metaCode=fs.readFileSync(path.join(__dirname,"..","public","js","meta-pixel.js"),"utf8");
function boot(saved="",host="localhost",marketing=""){
 const elements={}, scripts=[],values={ama_analytics_consent_v1:saved,ama_marketing_consent_v1:marketing};
 for(const id of ["analytics-consent","analytics-preferences","analytics-accept","analytics-reject","marketing-accept"])elements[id]={hidden:true, addEventListener(name,fn){this.click=fn;}};
 const window={};
 const context=vm.createContext({window,location:{hostname:host,href:"https://"+host+"/?utm_source=meta&email=private@example.com"},URL,document:{title:"Quiz",getElementById:id=>elements[id],createElement:()=>({}),head:{appendChild:n=>scripts.push(n)}},localStorage:{getItem:k=>values[k],setItem:(k,v)=>values[k]=v}});
 vm.runInContext(metaCode,context); vm.runInContext(code,context);
 const entries=()=>Array.from(window.dataLayer||[], args=>Array.from(args));
 const pixelEntries=()=>Array.from(window.fbq?.queue||[],args=>Array.from(args));
 return {window,elements,scripts,entries,pixelEntries,values};
}
test("consentimento negado não carrega tag nem envia eventos",()=>{
 const b=boot("","ai-marketing-assistant-eight-drab.vercel.app");
 b.window.QuizAnalytics.track("quiz_start");
 assert.equal(b.scripts.length,0); assert.equal(b.entries().length,0);
 b.elements["analytics-reject"].click();
 b.window.QuizAnalytics.track("quiz_start");
 assert.equal(b.entries().length,0);
 assert.equal(b.elements["analytics-consent"].hidden,true);
});
test("consentimento autorizado envia uma page_view, filtra parâmetros e permite revogação",()=>{
 const b=boot("","ai-marketing-assistant-eight-drab.vercel.app");
 b.elements["analytics-accept"].click();
 assert.equal(b.scripts.length,1);
 assert.match(b.scripts[0].src,/G-DJ7JWWP88E$/);
 b.window.QuizAnalytics.track("quiz_answer",{quiz_step:2,quiz_option:3,quiz_profile:"begin",email:"private@example.com"});
 b.window.QuizAnalytics.track("purchase",{});
 assert.equal(b.entries().filter(a=>a[0]==="event"&&a[1]==="page_view").length,1);
 const event=b.entries().find(a=>a[1]==="quiz_answer");
 assert.equal(event[2].quiz_step,"2");assert.equal(event[2].quiz_option,"3");assert.equal(event[2].quiz_profile,"begin");
 assert.equal(event[2].email,undefined);assert.ok(!JSON.stringify(b.entries()).includes("private@example.com"));
 assert.ok(!b.entries().some(a=>a[1]==="purchase"));
 b.elements["analytics-reject"].click();
 const n=b.entries().length;
 b.window.QuizAnalytics.track("quiz_start");
 assert.equal(b.entries().length,n);assert.equal(b.window["ga-disable-G-DJ7JWWP88E"],true);
});
test("localhost usa fila local sem enviar requisição a Google",()=>{
 const b=boot("granted");assert.equal(b.scripts.length,0);
 b.window.QuizAnalytics.track("quiz_start");
 assert.ok(b.entries().some(a=>a[1]==="quiz_start"));
});

test("aceite antigo de análise não autoriza o pixel e respeita recusa antiga",()=>{
 const old=boot("granted","ai-marketing-assistant-eight-drab.vercel.app");
 assert.equal(old.scripts.length,1);
 assert.equal(old.elements["analytics-consent"].hidden,false);
 assert.equal(old.window.fbq,undefined);
 old.window.QuizAnalytics.track("quiz_complete");
 assert.equal(old.pixelEntries().length,0);
 const denied=boot("denied","ai-marketing-assistant-eight-drab.vercel.app");
 assert.equal(denied.scripts.length,0);
 assert.equal(denied.elements["analytics-consent"].hidden,true);
});

test("somente análise não carrega o pixel nem registra marketing",()=>{
 const b=boot("","ai-marketing-assistant-eight-drab.vercel.app");
 b.elements["analytics-accept"].click();
 b.window.QuizAnalytics.track("quiz_start");
 assert.equal(b.scripts.length,1);
 assert.equal(b.window.fbq,undefined);
 assert.equal(b.values.ama_marketing_consent_v1,"denied");
});

test("aceite explícito carrega pixel exato e envia somente eventos permitidos sem parâmetros",()=>{
 const b=boot("","ai-marketing-assistant-eight-drab.vercel.app");
 b.elements["marketing-accept"].click();
 assert.equal(b.scripts.length,2);
 assert.ok(b.scripts.some(s=>s.src==="https://connect.facebook.net/en_US/fbevents.js"));
 const entries=b.pixelEntries();
 assert.ok(entries.some(a=>a[0]==="init"&&a[1]==="1047119167748068"&&a.length===2));
 assert.ok(entries.some(a=>a[0]==="set"&&a[1]==="autoConfig"&&a[2]===false));
 for(const name of ["quiz_start","quiz_step_view","quiz_answer","quiz_complete","demo_video_progress","quiz_result_view","checkout_click","Purchase","InitiateCheckout","purchase"]){
   b.window.QuizAnalytics.track(name,{quiz_profile:"agency",quiz_option:2,email:"private@example.com"});
 }
 const pixel=b.pixelEntries().filter(a=>String(a[0]).startsWith("track"));
 assert.deepEqual(pixel.map(a=>a[2]),["PageView","quiz_start","quiz_complete","quiz_result_view","checkout_click"]);
 assert.ok(pixel.every(a=>a.length===3&&a[1]==="1047119167748068"));
 assert.equal(b.values.ama_marketing_consent_v1,"granted");
});

test("revogação impede novos eventos e descarta fila ainda não transmitida",()=>{
 const b=boot("granted","ai-marketing-assistant-eight-drab.vercel.app","granted");
 b.window.QuizAnalytics.track("quiz_start");
 b.elements["analytics-accept"].click();
 assert.ok(b.pixelEntries().some(a=>a[0]==="consent"&&a[1]==="revoke"));
 assert.equal(b.pixelEntries().filter(a=>String(a[0]).startsWith("track")).length,0);
 b.window.QuizAnalytics.track("quiz_complete");
 assert.ok(!b.pixelEntries().some(a=>a[2]==="quiz_complete"));
 assert.equal(b.values.ama_marketing_consent_v1,"denied");
 b.elements["marketing-accept"].click();
 assert.equal(b.pixelEntries().filter(a=>a[2]==="PageView").length,1);
 assert.equal(b.scripts.length,2);
});

test("localhost registra fila de teste sem carregar Meta nem Google",()=>{
 const b=boot("granted","localhost","granted");
 b.window.QuizAnalytics.track("checkout_click");
 assert.equal(b.scripts.length,0);
 assert.ok(b.pixelEntries().some(a=>a[2]==="checkout_click"));
});
test("banner inicial oferece só recusar e aceitar; preferências mantêm escolha granular",()=>{
 const b=boot("","ai-marketing-assistant-eight-drab.vercel.app");
 assert.equal(b.elements["analytics-consent"].hidden,false);
 assert.equal(b.elements["analytics-accept"].hidden,true);
 b.elements["analytics-preferences"].click();
 assert.equal(b.elements["analytics-accept"].hidden,false);
 b.elements["analytics-accept"].click();
 assert.equal(b.values.ama_marketing_consent_v1,"denied");
 assert.equal(b.elements["analytics-accept"].hidden,true);
});