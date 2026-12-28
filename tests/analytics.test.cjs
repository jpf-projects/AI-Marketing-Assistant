"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const code=fs.readFileSync(path.join(__dirname,"..","public","js","analytics.js"),"utf8");
function boot(saved="",host="localhost"){
 const elements={}, scripts=[],values={ama_analytics_consent_v1:saved};
 for(const id of ["analytics-consent","analytics-preferences","analytics-accept","analytics-reject"])elements[id]={hidden:true, addEventListener(name,fn){this.click=fn;}};
 const window={};
 vm.runInNewContext(code,{window,location:{hostname:host,href:"https://"+host+"/?utm_source=meta&email=private@example.com"},URL,document:{title:"Quiz",getElementById:id=>elements[id],createElement:()=>({}),head:{appendChild:n=>scripts.push(n)}},localStorage:{getItem:k=>values[k],setItem:(k,v)=>values[k]=v}});
 const entries=()=>Array.from(window.dataLayer||[], args=>Array.from(args));
 return {window,elements,scripts,entries};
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
