'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const cc=require('./contact-center.js');
const [p,, ,complaint,blocked]=cc.PEOPLE;
const role='operator',time='09:00:00';
const step=(s,a,r=role,who=p)=>cc.transition(s,who,r,a,time);
const seed=()=>cc.fresh().sessions[p.id];
test('voice flow: verifies before assist; transfer stops automation',()=>{
 let s=step(seed(),'call');
 assert.equal(s.status,'dialing');assert.equal(step(s,'assist'),s);
 s=step(s,'answer');assert.equal(s.status,'identity');assert.equal(step(s,'handoff'),s);
 s=step(s,'verify');assert.equal(s.status,'verified');
 s=step(s,'assist');assert.equal(s.events.at(-1).action,'assist');assert.equal(step(s,'assist'),s);
 s=step(s,'handoff');assert.equal(s.status,'handed');assert.equal(step(s,'call'),s);
});
test('chat flow: no reply before identity or incoming question',()=>{
 let s=step(seed(),'chat');assert.equal(s.channel,'chat');
 assert.equal(step(s,'reply'),s);s=step(s,'verify');
 assert.equal(step(s,'reply'),s);s=step(s,'question');s=step(s,'reply');
 assert.equal(s.events.at(-1).actor,'ИИ');assert.equal(step(s,'assist'),s);
 s=step(s,'finish');assert.equal(s.status,'closed');
});
test('blocked and complaint cases cannot contact, even leader',()=>{
 for(const who of [complaint,blocked]) for(const action of ['call','chat','verify']){
 let s=cc.fresh().sessions[who.id];assert.equal(step(s,action,'leader',who),s);
 }
});
test('roles other than operator or leader read only',()=>{
 for(const r of ['lawyer','control','unknown']) {const s=seed(); assert.equal(step(s,'call',r),s);}
});
test('wrong recipient, no answer and opt out are terminal',()=>{
 let s=step(step(step(seed(),'call'),'answer'),'wrong');assert.equal(s.status,'blocked');assert.equal(step(s,'call'),s);
 s=step(step(seed(),'call'),'noanswer');assert.equal(s.status,'closed');assert.equal(step(s,'call'),s);
 s=step(step(seed(),'chat'),'stop');assert.equal(s.status,'blocked');assert.equal(step(s,'chat'),s);
});
test('fresh reset and accessible controls',()=>{
 const f=cc.fresh();const html=cc.renderHTML(f,{role:'leader',segment:'all'});
 assert.match(html,/Рабочее место контакт-центра/);assert.match(html,/data-cc-action="call"/);
 assert.match(html,/WhatsApp для взыскания: выключен/);assert.match(html,/DEMO-031/);
 f.selected=blocked.id;assert.doesNotMatch(cc.renderHTML(f,{role:'leader',segment:'all'}),/data-cc-action=/);
 assert.equal(cc.fresh().sessions[p.id].events.length,0);
});
test('segment and role filter avoid wrong case and no credentials',()=>{
 const f=cc.fresh();const html=cc.renderHTML(f,{role:'operator',segment:'late'});
 assert.match(html,/Нет доступных кейсов/);assert.doesNotMatch(html,/data-cc-action=/);
 const other=cc.renderHTML(f,{role:'control',segment:'all'});assert.doesNotMatch(other,/data-cc-action=/);
});
function fakeNode(){return {innerHTML:'',onclick:null,contains:()=>true,querySelectorAll:()=>[]};}
function press(node,dataset){node.onclick({target:{closest:()=>({disabled:false,dataset})}});}
test('initial blocks for 031 and 018 are kept with a reason',()=>{
  const f=cc.fresh();
  for(const id of ['DEMO-031','DEMO-018']){
    assert.equal(f.sessions[id].status,'blocked');assert.equal(f.sessions[id].block.seeded,true);assert.ok(f.sessions[id].block.reason);
  }
  assert.equal(f.sessions[p.id].block,null);
});
test('transition stores block reason and time',()=>{
  const s=step(step(step(seed(),'call'),'answer'),'wrong');
  assert.deepEqual(s.block,{action:'wrong',reason:'получатель не тот',at:time,seeded:false});
  assert.equal(step(step(step(seed(),'call'),'answer'),'stop').block.reason,'получен отказ от контакта');
});
test('stop and wrong recipient call the dashboard callback once',()=>{
  for(const [last,reason] of [['stop','отказ'],['wrong','не тот']]){
    cc.reset();
    const calls=[],node=fakeNode();
    cc.mount(node,{role:'operator',segment:'all',onBlock:info=>calls.push(info)});
    press(node,{ccAction:'call'});press(node,{ccAction:'answer'});press(node,{ccAction:last});
    assert.equal(calls.length,1);
    assert.equal(calls[0].id,p.id);assert.equal(calls[0].action,last);
    assert.match(calls[0].reason,new RegExp(reason));assert.ok(calls[0].at);
    assert.match(node.innerHTML,/Контакт заблокирован/);
    press(node,{ccAction:'call'});assert.equal(calls.length,1);
  }
  cc.reset();
});
test('callback error does not break the session', t => {
  const report = t.mock.method(console, 'error', () => {});
  cc.reset();
  const node=fakeNode();let count=0;
  cc.mount(node,{role:'leader',segment:'all',onBlock:()=>{count++;throw new Error('dashboard');}});
  press(node,{ccAction:'call'});press(node,{ccAction:'answer'});press(node,{ccAction:'stop'});
  assert.equal(count,1);
  assert.equal(report.mock.callCount(),1);
  assert.match(node.innerHTML,/Заблокирован: получен отказ/);
  cc.reset();
});
test('journal is one chronological list with sequence numbers and keeps filters',()=>{
  cc.reset();
  const node=fakeNode();
  cc.mount(node,{role:'leader',segment:'all'});
  press(node,{ccAction:'call'});
  press(node,{ccSelect:'DEMO-075'});press(node,{ccAction:'chat'});
  press(node,{ccSelect:'DEMO-063'});press(node,{ccAction:'answer'});
  const rows=[...node.innerHTML.matchAll(/<li><b>№([0-9]+) · (DEMO-[0-9]+)/g)].map(m=>[Number(m[1]),m[2]]);
  assert.deepEqual(rows,[[1,'DEMO-063'],[2,'DEMO-075'],[3,'DEMO-063']]);
  cc.mount(node,{role:'leader',segment:'late'});
  assert.doesNotMatch(node.innerHTML,/<li><b>№/);
  assert.match(node.innerHTML,/Сегмент: 90\+ дней/);
  cc.reset();
});
test('identity fact is kept after transfer and missing without verification',()=>{
  const s=step(step(step(step(seed(),'call'),'answer'),'verify'),'handoff');
  assert.equal(s.status,'handed');assert.equal(s.verified,true);
  const f=cc.fresh();f.sessions[p.id]=s;
  assert.match(cc.renderHTML(f,{role:'operator',segment:'all'}),/Идентификация<.b><span>Пройдена в сценарии/);
  const g=cc.fresh();g.sessions[p.id]=step(step(seed(),'call'),'noanswer');
  assert.match(cc.renderHTML(g,{role:'operator',segment:'all'}),/Идентификация<.b><span>Не подтверждена/);
});
