'use strict';
(function(){
const asserts=[];
const check=(ok,label)=>{if(!ok)throw new Error(label);asserts.push(label);};
const b=(s)=>document.querySelector(s);
const click=(s)=>{const a=b(s);check(a&&!a.disabled,'click '+s);a.click();};
const status=(s)=>check(b('.cc-conversation .cc-status')?.textContent===s,'status '+s);
try{
  click('.cc-launch [data-tab="contact"]');
  check(b('.cc-head h2').textContent==='Рабочее место контакт-центра','landing integration');
  status('Ожидает');
  click('[data-cc-action="call"]');status('Имитация соединения');
  check(!b('[data-cc-action="assist"]'),'no assist before identity');
  click('[data-cc-action="answer"]');status('Проверка получателя');
  click('[data-cc-action="verify"]');status('Личность подтверждена в демо');
  click('[data-cc-action="assist"]');
  click('[data-cc-action="handoff"]');status('Передано оператору');
  check(!b('[data-cc-action]'),'handoff terminal');
  click('[data-cc-select="DEMO-031"]');status('Контакт заблокирован');
  check(!b('[data-cc-action]'),'locked case no actions');
  click('[data-cc-select="DEMO-075"]');
  click('[data-cc-mode="chat"]');click('[data-cc-action="chat"]');status('Проверка получателя');
  check(!b('[data-cc-action="reply"]'),'no reply before verify');
  click('[data-cc-action="verify"]');click('[data-cc-action="question"]');click('[data-cc-action="reply"]');
  check(b('.cc-actor-agent').textContent.includes('обращение принято'),'chat output');
  click('[data-cc-action="stop"]');status('Контакт заблокирован');
  click('#reset');check(!b('#dashboard').hidden,'reset returns home');
  click('.cc-launch [data-tab="contact"]');status('Ожидает');
  check(!b('.cc-log li'),'reset removes event log');
  const roles=b('#roles');roles.value='control';roles.dispatchEvent(new Event('change',{bubbles:true}));
  click('.cc-launch [data-tab="contact"]');
  check(!b('[data-cc-action]'),'control role no actions');
  const navigate = view => click(`nav [data-view="${view}"]`);
  const tab = name => click(`[data-module="${name}"]`);
  const openCase = id => click(`#module-panel [data-case="${id}"]`);
  const action = name => click(`[data-cc-action="${name}"]`);
  const select = (id, value) => {
    const field = b('#' + id);
    field.value = value;
    field.dispatchEvent(new Event('change', {bubbles:true}));
  };
  const count = tab => b(`#exceptions [data-tab="${tab}"] strong`).textContent;
  const caseStatus = id => b(`#module-panel [data-case="${id}"]`).closest('tr').querySelector('.pill').textContent;
  const stat = index => document.querySelectorAll('#module-panel .statbox b')[index].textContent;
  const inList = id => Boolean(b(`#module-panel [data-case="${id}"]`));

  // Interleave two sessions so ordering by case ID would fail.
  click('#reset');
  navigate('communication');
  click('[data-cc-select="DEMO-042"]');
  action('call');
  click('[data-cc-select="DEMO-075"]');
  click('[data-cc-mode="chat"]');
  action('chat');
  action('wrong');
  click('[data-cc-select="DEMO-042"]');
  action('stop');
  const logIds = [...document.querySelectorAll('.cc-log li')].map(row => row.textContent.match(/DEMO-\d+/)[0]);
  check(logIds.join() === 'DEMO-042,DEMO-075,DEMO-075,DEMO-042', 'journal follows action order');
  check(!b('[data-cc-action]'), 'opt out blocks further contact');
  navigate('home');
  click('[data-pane="analysis"]');
  check(count('audit') === '2', 'wrong recipient is not a second opt-out');
  check(b('#updates').textContent.includes('DEMO-042'), 'new block in overview journal');
  click('#exceptions [data-tab="audit"]');
  check(stat(0) === '4' && stat(1) === '2', 'restrictions and refusals are separate');
  check(inList('DEMO-042') && inList('DEMO-075'), 'both blocks in audit');
  openCase('DEMO-075');
  check(b('.warning').textContent.includes('не тот'), 'wrong recipient reason on case');
  click('[data-close]');
  openCase('DEMO-042');
  check(b('.warning').textContent.includes('отказ'), 'opt out reason on case');
  check(/\d{2}:\d{2}:\d{2}.*отказ/.test(b('#case-detail ul').textContent), 'block time and reason in case history');
  click('[data-complete]');
  navigate('portfolio');
  check(caseStatus('DEMO-042') === 'Выполнено · демо', 'case status updated');
  tab('tasks');
  check(caseStatus('DEMO-042') === 'Выполнено · демо', 'task status updated');
  navigate('communication');
  status('Контакт заблокирован');
  click('#reset');
  navigate('portfolio');
  openCase('DEMO-042');
  check(!b('#case-detail .warning') && !b('[data-complete]').disabled, 'reset clears new restrictions and task status');
  click('[data-close]');

  for (const [role, id, target, metric] of [
    ['lawyer','DEMO-054','contracts','Расхождения'],
    ['control','DEMO-018','complaints','Жалобы со сроком сегодня']
  ]) {
    select('roles', role);
    click(`#queue-list [data-case="${id}"]`);
    click('[data-complete]');
    click('[data-pane="analysis"]');
    const kpi = [...document.querySelectorAll('#kpis .kpi')].find(item => item.textContent.includes(metric));
    check(kpi.querySelector('.kpi-value').textContent === '1', metric + ' remains open');
    check(count(target) === '1', target + ' exception remains');
    click(`#exceptions [data-tab="${target}"]`);
    check(stat(0) === '1' && inList(id), target + ' matches the overview');
    select('segment','early');
    check(stat(0) === '0' && !inList(id), target + ' respects segment');
    click('#reset');
  }

  select('roles','operator');
  select('segment','mid');
  click('#queue [data-tab="tasks"]');
  check(b('#segment').getClientRects().length > 0, 'task filter visible');
  check(document.querySelectorAll('#module-panel [data-case]').length === 1 && inList('DEMO-042'), 'operator scope in tasks');
  tab('cases');
  check(inList('DEMO-042') && !inList('DEMO-054'), 'operator scope in cases');
  navigate('legal');
  tab('contracts');
  select('segment','all');
  openCase('DEMO-054');
  check(b('[data-complete]').disabled, 'cannot complete another role’s task');
  b('[data-complete]').dispatchEvent(new MouseEvent('click', {bubbles:true}));
  check(b('#case-dialog').open, 'completion handler enforces ownership');
  click('[data-close]');
  select('segment','late');
  navigate('communication');
  check(b('#segment').getClientRects().length > 0 && !b('[data-cc-select]'), 'empty contact queue retains filter');
  select('segment','all');
  check(document.querySelectorAll('[data-cc-select]').length === 3, 'segment can be cleared inside contact center');
  click('#reset');
  const result=document.createElement('output');result.id='cc-test-result'; result.textContent='PASS '+asserts.length;document.body.append(result);
}catch(error){
 const result=document.createElement('output');result.id='cc-test-result';result.textContent='FAIL '+error.message;document.body.append(result);
}
})();
