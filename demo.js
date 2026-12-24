'use strict';
const $ = (id) => document.getElementById(id);
const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const icons = {
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',box:'M3 7h18v13H3z M3 7l2-4h14l2 4 M9 11h6',chat:'M4 4h16v13H9l-5 4z M8 9h8 M8 12h5',scale:'M12 3v18 M7 21h10 M4 7h16 M4 7l-3 7h6z M20 7l-3 7h6z',money:'M2 5h20v14H2z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M5 12h1m12 0h1',shield:'M12 22c4-2 8-5 8-11V5l-8-3-8 3v6c0 6 4 9 8 11z M8 12l3 3 5-6',chart:'M3 3v18h18 M7 16v-4 m5 4V8 m5 8V5',settings:'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M9 3h6l.5 3 2 1 2.8-1 3 5-2.4 2 .1 2 2 2-3 4-2.8-1.1-1.8 1-.4 2.1H9l-.5-2.2-2-1-2.8 1.1-3-4 2.3-2v-2l-2.3-2 3-5 2.8 1 2-1z',building:'M4 21h16 M6 21V4h12v17 M9 8h1m4 0h1 M9 12h1m4 0h1 M9 16h1m4 0h1',menu:'M3 6h18 M3 12h18 M3 18h18',reset:'M4 9a8 8 0 1 1 1 9 M4 4v5h5',calendar:'M3 5h18v16H3z M3 10h18 M8 3v4m8-4v4',alert:'M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3z M12 9v4m0 4h.01',arrow:'m9 6 6 6-6 6',clock:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 7v5l3 2',tasks:'M6 3h12v18H6z M9 8l1 1 2-2 M9 13h6 M9 17h6',upload:'M12 16V4 m-4 4 4-4 4 4 M4 15v6h16v-6',check:'m4 12 5 5L20 6',wave:'M2 12h3l2-5 4 11 4-13 3 7h4',close:'m6 6 12 12M18 6 6 18'
};
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name] || icons.grid}"/></svg>`;
const ru = new Intl.NumberFormat('ru-RU');
const dec = new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1,minimumFractionDigits:1});
const money = (x) => `${ru.format(x)} ₸`;
const million = (x) => `${dec.format(x/1e6)} млн ₸`;
const pct = (x,y) => y ? `${dec.format(x*100/y)}%` : '—';
const snapshot = '30 ноября 2026';
const roles = {
  leader:['Руководитель','Операционный обзор','План поступлений, состояние портфеля и основные риски.','Приоритетная очередь','Все направления'],
  operator:['Оператор','Моя рабочая очередь','Задачи, обещания оплаты и история контактов в одном месте.','Задачи оператора','Контакты и обещания оплаты'],
  lawyer:['Юрист','Юридическая работа','Проверка договоров, правовых документов и сроков согласования.','Юридическая очередь','Документы и согласования'],
  control:['Комплаенс','Контроль соответствия','Жалобы, контроль сроков и ограничения контактов.','Очередь контроля','Жалобы и блокировки контактов']
};
const segments = {
  early:{label:'1–29 дней',active:640,balance:113400000,npl:0, factor:5, channels:[12,10,5,3]},
  mid:{label:'30–89 дней',active:392,balance:99800000,npl:0,factor:4,channels:[11,8,4,2]},
  late:{label:'90+ дней',active:216,balance:73400000,npl:73400000,factor:3,channels:[6,5,3,1]}
};
const cases = [
  {id:'DEMO-042',segment:'mid',dpd:67,amount:245000,owner:'operator',severity:4,tone:'danger',status:'Срок сегодня',title:'Проверить обещанный платёж',context:'Обещание оплаты · 30.11',history:['Обещание оплаты записано в демо-истории','Назначена проверка поступления на 30.11']},
  {id:'DEMO-031',segment:'late',dpd:103,amount:818000,owner:'control',severity:4,tone:'danger',status:'Блокировка',title:'Проверить запрос на прекращение контактов',context:'Отказ от звонков · DNC',locked:true,history:['В истории отмечен отказ от дальнейших звонков','Демо-контакт недоступен; правило не обходится.']},
  {id:'DEMO-018',segment:'mid',dpd:51,amount:380000,owner:'control',severity:3,tone:'warn',status:'SLA сегодня',title:'Рассмотреть обращение в очереди',context:'Жалоба · ответ на проверке',history:['Создано вымышленное обращение','Ожидает проверки сотрудником']},
  {id:'DEMO-054',segment:'late',dpd:110,amount:1210000,owner:'lawyer',severity:3,tone:'warn',status:'Расхождение',title:'Сверить сумму с договором',context:'Проверка договора · несоответствие',history:['В демо-договоре отмечено расхождение суммы','Передача в правовой контур ожидает проверки']},
  {id:'DEMO-063',segment:'early',dpd:23,amount:124000,owner:'operator',severity:2,tone:'warn',status:'На сегодня',title:'Проверить исход звонка e-агента',context:'Звонок · эскалация оператору',history:['В демо-истории отмечена передача оператору','Исходящий контакт не инициируется']},
  {id:'DEMO-075',segment:'early',dpd:16,amount:72000,owner:'operator',severity:1,tone:'good',status:'На проверке',title:'Сверить письменное подтверждение',context:'WhatsApp · история кейса',history:['В истории показан образец письменного подтверждения','Сообщение не отправлялось']},
  {id:'DEMO-086',segment:'late',dpd:127,amount:964000,owner:'lawyer',severity:1,tone:'good',status:'Черновик',title:'Рассмотреть пакет документов',context:'Legal Engine · претензия',history:['Загружен синтетический черновик','Проверка пакета остаётся за юристом']}
];
const views = {
  home:['Обзор','grid'],portfolio:['Портфель и задачи','box'],communication:['Контакт-центр','chat'],legal:['Юридический блок','scale'],money:['Платежи и биллинг','money'],control:['Комплаенс и жалобы','shield'],reports:['Отчёты','chart'],settings:['Настройки','settings']
};
// These facts describe the case, independently of its next task.
const contractChecks = [
  {id:'DEMO-054', field:'Сумма', result:'Значение требует ручной сверки', mismatch:true},
  {id:'DEMO-086', field:'Пакет', result:'Данные демо-пакета согласованы', mismatch:false}
];
const complaints = [
  {id:'DEMO-018', subject:'Проверка содержания контакта', due:'30.11', dueToday:true},
  {id:'DEMO-031', subject:'Отказ от звонков', due:'Блокировка сразу', dueToday:false}
];
const modules = {
 portfolio:[
  ['cases','Кейсы','Кейсы выбранной роли и сегмента, включая выполненные задачи.',['Кейс','Действие','Сумма','Статус']],
  ['tasks','Задачи','Задачи выбранной роли и сегмента. Отметки действуют только в этой вкладке браузера.',['Кейс','Следующее действие','Направление','Статус']],
  ['import','Импорт портфеля','Предпросмотр истории загрузок. Загрузка настоящих файлов отключена.',['Пакет','Операция','Результат','Статус'],[['DEMO-IMPORT-04','Новый портфель','120 строк принято','Завершён'],['DEMO-IMPORT-03','Обновление кейсов','38 строк принято','Завершён'],['DEMO-IMPORT-02','Предпроверка','2 строки с ошибками','Требует внимания']],[['Принято строк','158'],['Пакетов','3']]]
 ],
 communication:[
  ['contact','Контакт-центр','Интерактивный учебный диалог.',[],[],[]],
  ['ai','AI-коллектор','Голос, исторический WhatsApp (отключён), SMS и веб-чат. Реальные контакты отключены.',['Диалог','Канал','Итог','Статус'],[['DEMO-COM-11','Телефон','Передача оператору','На проверке','DEMO-063'],['DEMO-COM-12','WhatsApp','Образец подтверждения','Демо','DEMO-075'],['DEMO-COM-13','SMS','Резервный канал','Демо'],['DEMO-COM-14','Веб-чат','Вопрос о платеже','Демо']],[['Каналы','4'],['Живые интеграции','Нет']]],
  ['calls','Обзвон e-агентом','Кампании, очередь, итоги звонков и отказы. Запуск звонков не предусмотрен.',['Кампания','Сегмент','Итог','Статус'],[['DEMO-VOICE-01','30–89 дней','10 из 14 попыток обработано','Приостановлена'],['DEMO-VOICE-02','1–29 дней','1 передача оператору','Демо','DEMO-063'],['DEMO-031','90+ дней','Отказ от звонков','Контакт закрыт','DEMO-031']],[['Демо-кампании','2'],['Автообзвон','Отключён']]]
 ],
 legal:[
  ['engine','Legal Engine','Очередь правовых документов: сверка условий, черновик и согласование.',['Кейс','Документ','Следующий этап','Статус'],[['DEMO-086','Претензия','Проверка пакета юристом','Черновик','DEMO-086'],['DEMO-054','Пакет к согласованию','Устранить расхождение','Пауза','DEMO-054']],[['Черновики','1'],['Приостановлено','1']]],
  ['contracts','Проверка договоров','Пример сверки реквизитов и суммы. Загрузки и подтверждения документов отключены.',['Кейс','Проверка','Наблюдение','Статус']],
  ['knowledge','Нормативная база','Иллюстрация очереди редакций, источников и правил. Не справочная правовая система.',['Запись','Тип','Следующий этап','Статус'],[['DEMO-RULE-01','Версия правила','Проверка редакции','К проверке'],['DEMO-RULE-02','Карточка источника','Сопоставить версию','Черновик']],[['Синхронизация','Отключена'],['Демо-записи','2']]],
  ['assistant','Помощник юриста','Пример внутреннего поиска с источниками. Live-модели не подключены.',['Запрос','Результат','Источник','Статус'],[['DEMO-ASK-01','Порядок проверки пакета','Демо-чек-лист','Пример'],['DEMO-ASK-02','Порядок сверки договора','Карточка DEMO-RULE-02','Пример']],[['Проверка человеком','Обязательна'],['Вызовы моделей','Нет']]]
 ],
 money:[
  ['recon','Сверка платежей','Образец очереди банковской сверки и статусов сопоставления.',['Поступление','Кейс','Сумма','Статус'],[['DEMO-PAY-01','DEMO-042','125 000 ₸','Проверить','DEMO-042'],['DEMO-PAY-02','Не назначен','72 000 ₸','Без кейса'],['DEMO-PAY-03','DEMO-075','24 000 ₸','Сопоставлен','DEMO-075']],[['Без кейса','1'],['Реальные проводки','Нет']]],
  ['billing','Биллинг','Образец начислений и счетов. Стоимости не являются тарифами продукта.',['Начисление','Тип','Сумма','Статус'],[['DEMO-FEE-01','Success Fee','12 500 ₸','Демо'],['DEMO-FEE-02','Услуги обработки документов','8 000 ₸','Демо'],['DEMO-INV-01','Счёт за период','20 500 ₸','Черновик']],[['Демо-начисления','20 500 ₸'],['Счета','1']]]
 ],
 control:[
  ['complaints','Жалобы и SLA','Очередь обращений по сроку обработки и критичности.',['Кейс','Обращение','Срок','Статус']],
  ['audit','Комплаенс и аудит','Ограничения по выбранному сегменту и общие примеры контроля.',['Событие','Контроль','Результат','Статус'],[
    ['DEMO-AUDIT-02','Окно контакта','Контакт не создан','Блокировка'],
    ['DEMO-AUDIT-03','Журнал действий','Изменение только в демо','Пример']
  ]]
 ],
 reports:[['metrics','Показатели и методика','Как читать метрики операционного обзора. Экспорт здесь не выполняется.',['Показатель','Что считаем','Срез','Статус'],[['Поступления','Сумма подтверждённых демо-поступлений','Период','Демо'],['NPL 90+','Баланс 90+ / баланс портфеля','На дату среза','Демо'],['PTP','Обещания оплаты / состоявшиеся контакты','Период','Демо'],['Выполнение плана','Поступления / план','Период','Демо']],[['Валюта','KZT'],['Источники','Синтетика']]]],
 settings:[['profile','Контур и настройки','Тестовое представление ролей и настроек, не вход в систему и не управление доступом.',['Настройка','Режим','Среда','Статус'],[['Роли','Руководитель / оператор / юрист / комплаенс','Демо','Переключаются в обзоре'],['Интеграции','Ни одного внешнего подключения','Демо','Отключены'],['Данные','Вымышленные записи; изменения в памяти вкладки','Демо','Не сохраняются']],[['Аутентификация','Нет'],['Синтетические данные','Да']]]]
};
const nav = [['РАБОЧИЙ КОНТУР',['home','portfolio','communication','legal','money']],['КОНТРОЛЬ',['control','reports','settings']]];
function initialState() {
  return {
    role:'leader', view:'home', pane:'summary', tab:null, period:30,
    segment:'all', chart:'recovery', done:new Set(), caseId:null, blocks:seedBlocks()
  };
}
const state = initialState();
const caseDialog = $('case-dialog');
let toastTimer;

function caseInSegment(c) {return state.segment==='all'||c.segment===state.segment;}
function caseById(id) { return cases.find(c => c.id === id); }
function roleOwns(c) { return state.role === 'leader' || state.role === c.owner; }
function canSeeCase(c) { return caseInSegment(c) && roleOwns(c); }
function canComplete(c) {
  return Boolean(c) && roleOwns(c) && !c.locked && !state.done.has(c.id);
}
function visibleCases() { return cases.filter(c => canSeeCase(c) && !state.done.has(c.id)); }

function seedBlocks() {
  return new Map([
    ['DEMO-031', {action:'stop', reason:'отказ от звонков', at:'14:09', seeded:true}],
    ['DEMO-018', {action:'complaint', reason:'активная жалоба, нужна ручная проверка', at:'на дату среза', seeded:true}]
  ]);
}

function recordContactBlock({id, action, reason, at}) {
  if (!caseById(id) || state.blocks.has(id)) return;
  state.blocks.set(id, {action, reason, at});
  announce(`Контакт по ${id} заблокирован: ${reason}.`);
}

function caseFacts() {
  const inSegment = item => caseInSegment(caseById(item.id));
  const contracts = contractChecks.filter(inSegment);
  const appeals = complaints.filter(inSegment);
  const blocks = [...state.blocks].filter(([id]) => caseInSegment(caseById(id)));
  return {
    contracts, appeals, blocks,
    mismatches: contracts.filter(check => check.mismatch).length,
    dueToday: appeals.filter(appeal => appeal.dueToday).length,
    refusals: blocks.filter(([, block]) => block.action === 'stop').length
  };
}

// Load and reset the dashboard even when the optional script is unavailable.
const contactCenter = globalThis.HardContactCenter;
function selectSegments() {return Object.entries(segments).filter(([key])=>state.segment==='all'||key===state.segment).map(([,s])=>s);}
function daily(s,i) {
  const p=(i*17+i%4*3)%29;
  const attempts = s.channels.map((n,j)=>n+((i*(j+3)+j)%6));
  const calls=attempts.reduce((a,b)=>a+b,0);
  const contacts=Math.floor(calls*(45+i%12)/100), promises=Math.floor(contacts*(36+i%8)/100), paid=Math.floor(promises*(69+i%8)/100);
  return {actual:s.factor*(88000+p*2700+(i%7===0?32500:0)),plan:s.factor*130000,calls,contacts,promises,paid,attempts};
}
function aggregate() {
  const ss=selectSegments();
  const total={balance:0,active:0,npl:0,actual:0,plan:0,calls:0,contacts:0,promises:0,paid:0,attempts:[0,0,0,0],series:[]};
  for(const s of ss) for(const key of ['balance','active','npl']) total[key]+=s[key];
  for (let i=30-state.period;i<30;i++) {
    let actual=0, plan=0;
    for (const s of ss) {
      const d=daily(s,i);
      for(const key of ['actual','plan','calls','contacts','promises','paid']) total[key]+=d[key];
      d.attempts.forEach((value,j)=>{total.attempts[j]+=value;});
      actual+=d.actual; plan+=d.plan;
    }
    total.series.push({day:i+1,actual,plan});
  }
  return total;
}
function panelHead(label,title,description,extra='') {
  return `<div class="panel-head"><div><p class="eyebrow">${esc(label)}</p><h2>${esc(title)}</h2><p class="muted">${esc(description)}</p></div>${extra}</div>`;
}
function pill(text,tone='') {return `<span class="pill ${tone}">${esc(text)}</span>`;}
function kpis(d, fact) {
  const open=cases.filter(c=>caseInSegment(c)&&!state.done.has(c.id));
  const n=(f)=>open.filter(f).length;
  const rows={
    leader:[['Поступления',million(d.actual),`План ${million(d.plan)} · ${pct(d.actual,d.plan)}`,'money','good'],['Портфель',million(d.balance),`${ru.format(d.active)} активных кейсов · на дату среза`,'box'],['Доля NPL 90+',pct(d.npl,d.balance),'По сумме портфеля · на дату среза','chart'],['Обещания оплаты',pct(d.promises,d.contacts),`${ru.format(d.promises)} из ${ru.format(d.contacts)} контактов`,'tasks']],
    operator:[['В рабочей очереди',n(c=>c.owner==='operator'),'Открытые задачи оператора','tasks'],['Состоялись контакты',ru.format(d.contacts),`Из ${ru.format(d.calls)} попыток`,'chat'],['Обещания оплаты',ru.format(d.promises),`${pct(d.promises,d.contacts)} от контактов`,'calendar'],['Срок сегодня',n(c=>c.owner==='operator'&&c.severity>=2),'Проверьте приоритетную очередь','clock','warn']],
    lawyer:[['В юридической очереди',n(c=>c.owner==='lawyer'),'Открытые задачи','scale'],['Расхождения',fact.mismatches,'Ожидают сверки договора','alert','warn'],['На согласовании',n(c=>c.id==='DEMO-086'),'Демо-пакеты документов','box'],['Портфель 90+',million(d.npl),'Баланс сегмента на дату среза','money']],
    control:[['Задачи контроля',n(c=>c.owner==='control'),'Открытые задачи','shield'],['Жалобы со сроком сегодня',fact.dueToday,'Демо-SLA на дату среза','clock','warn'],['Отказы от контакта',fact.refusals,'Зафиксированные отказы в сегменте','alert','warn'],['Попыток контакта',ru.format(d.calls),'За выбранный период','chat']]
  }[state.role];
  $('kpis').innerHTML=rows.map(([label,value,hint,glyph,tone=''])=>`<div class="kpi"><div class="kpi-head">${esc(label)}${icon(glyph)}</div><strong class="kpi-value">${esc(value)}</strong><span class="kpi-meta ${tone}">${esc(hint)}</span></div>`).join('');
}
function exceptions(f) {
  const items=[['Срок по жалобам','control','complaints',f.dueToday],['Расхождения договоров','legal','contracts',f.mismatches],['Отказы от контакта','control','audit',f.refusals]];
  $('exceptions').innerHTML=`<div class="exception-title">${icon('alert')}<strong>Требуют внимания</strong></div>`+items.map(([name,view,tab,count],i)=>`<button type="button" class="exception-button" data-view="${view}" data-tab="${tab}"><span>${esc(name)}</span><span><strong class="${i===0?'danger':''}">${count}</strong> ${icon('arrow')}</span></button>`).join('');
}
function renderChart(d) {
  const npl=state.chart==='npl', end=d.npl/d.balance*100;
  const portfolioTrend=state.segment==='all';
  const values=d.series.map((p,i)=>npl?(portfolioTrend?end+(d.series.length-1-i)*.20:end):p.actual/1e6);
  const goal=d.series.map(p=>npl?(portfolioTrend?Math.round(end*.9):end):p.plan/1e6);
  const precision=npl?1:0.25;
  const step=Math.min(npl?25:Infinity,Math.max(precision,Math.ceil(Math.max(...values,...goal)*1.08/(4*precision))*precision));
  const xy=(v,i)=>[54+564*i/(values.length-1),168-143*v/(4*step)];
  const line=(list)=>list.map((v,i)=>xy(v,i).map(z=>z.toFixed(2)).join(',')).join(' ');
  const [lastX,lastY]=xy(values.at(-1),values.length-1);
  const ticks=Array.from({length:5},(_,i)=>{const y=168-143*i/4;return `<line class="grid" x1="54" y1="${y}" x2="618" y2="${y}"/><text x="44" y="${y+4}" text-anchor="end">${esc(dec.format(i*step))}${npl?'%':''}</text>`;}).join('');
  const dayTicks=d.series.map((p,i)=>i===0||i===d.series.length-1||(d.series.length-1-i>=Math.ceil(d.series.length/6)&&i%Math.ceil(d.series.length/4)===0)?`<text x="${xy(0,i)[0]}" y="190" text-anchor="middle">${p.day}.11</text>`:'').join('');
  const controls=`<div class="view-toggle" aria-label="Ряд графика"><button type="button" data-chart="recovery" aria-pressed="${!npl}">Поступления</button><button type="button" data-chart="npl" aria-pressed="${npl}">NPL 90+</button></div>`;
  const summary=npl?`На дату среза: ${pct(d.npl,d.balance)}`:`За период: ${million(d.actual)}`;
  const showGoal=!npl||portfolioTrend;
  $('trend').innerHTML=panelHead('ДИНАМИКА',npl?'Проблемная задолженность':'Поступления и план',npl?'Демо-динамика доли баланса с просрочкой 90+':'Ежедневные суммы, млн ₸',controls)+`<div class="chart-total"><strong>${esc(npl?pct(d.npl,d.balance):million(d.actual))}</strong><span>${npl?'доля в выбранном портфеле':`из ${esc(million(d.plan))} по плану`}</span></div><svg class="chart" viewBox="0 0 640 203" role="img" aria-label="${esc(summary)}">${ticks}${dayTicks}<polygon class="area" points="54,168 ${line(values)} 618,168"/>${showGoal?`<polyline class="goal" points="${line(goal)}"/>`:''}<polyline class="actual" points="${line(values)}"/><circle class="last" cx="${lastX}" cy="${lastY}" r="4.5"/></svg><div class="chart-key"><span><i class="key-solid"></i> Факт</span>${showGoal?`<span><i class="key-dash"></i> ${npl?'Демо-ориентир':'План'}</span>`:''}</div>`;
}
function bar(label,value,max,display,tone='') {return `<div class="bar ${tone}"><div class="bar-title"><span>${esc(label)}</span><strong>${esc(display)}</strong></div><progress aria-label="${esc(label)}" max="${max||1}" value="${value}"></progress></div>`;}
function renderAnalytic(d) {
  $('funnel').innerHTML=panelHead('КОНВЕРСИЯ','Воронка взыскания',`Попытки и результаты · ${state.period} дней`)+`<div class="funnel-body">${[
    ['Попытки контакта',d.calls,'gray'],['Состоялся контакт',d.contacts,'blue'],['Обещания оплаты',d.promises,'ochre'],['Подтверждена оплата',d.paid,'']
  ].map(([label,value,tone])=>bar(label,value,d.calls,ru.format(value),tone)).join('')}</div><p class="group-note">Доля обещаний от состоявшихся контактов: <strong>${esc(pct(d.promises,d.contacts))}</strong></p>`;
  $('channels').innerHTML=panelHead('КАНАЛЫ','Контакты по каналам','Доли от всех попыток за период')+`<div class="channel-body">${['Телефон и e-агент','WhatsApp','SMS','Веб-чат'].map((label,i)=>bar(label,d.attempts[i],d.calls,pct(d.attempts[i],d.calls),['','blue','ochre','gray'][i])).join('')}</div><div class="guard">${icon('shield')} Демо: реальные звонки и отправка сообщений отключены</div>`;
  $('breakdown').innerHTML=panelHead('СТРУКТУРА','Портфель по просрочке','DPD — дни просрочки · остаток на дату среза')+`<div class="table-wrap"><table><thead><tr><th>Сегмент</th><th>Кейсы</th><th>Баланс</th><th>Доля</th></tr></thead><tbody>${selectSegments().map(s=>`<tr><td>${esc(s.label)}</td><td>${ru.format(s.active)}</td><td class="amount">${esc(million(s.balance))}</td><td>${esc(pct(s.balance,d.balance))}</td></tr>`).join('')}</tbody></table></div>`;
  const added=[...state.blocks].filter(([,b])=>!b.seeded).reverse().map(([id,b])=>['shield','Контакт заблокирован',id+' · '+b.reason,b.at]);
  const events=[...added,['upload','Импорт принят','Пакет DEMO-IMPORT-04 · 120 строк','15:46'],['shield','Контакт заблокирован','Демо-стоп-лист · DEMO-031','14:09'],['check','Сверка завершена','Поступление DEMO-PAY-03','11:22']];
  $('updates').innerHTML=panelHead('ЖУРНАЛ','Последние события','Иллюстрация истории · все сегменты')+`<ul class="events">${events.map(([g,name,info,time])=>`<li>${icon(g)}<div><b>${esc(name)}</b><small>${esc(info)}</small></div><time>${esc(time)}</time></li>`).join('')}</ul>`;
}
function caseLink(id) { return `<button type="button" class="case-button" data-case="${esc(id)}">${esc(id)}</button>`; }
function drawQueue() {
  const list=visibleCases();
  $('queue-title').textContent=state.role==='leader'?'В первую очередь':roles[state.role][3];
  $('queue-note').textContent=`Показано ${Math.min(list.length,3)} из ${list.length} открытых задач`;
  $('queue-list').innerHTML=list.length?list.slice(0,3).map(c=>`<button type="button" class="task-row" data-case="${esc(c.id)}"><span class="task-meta">${pill(c.status,c.tone)} <span>${esc(c.id)}</span></span><strong>${esc(c.title)}</strong><span class="task-bottom">${esc(money(c.amount))} · ${c.dpd} дн. просрочки ${icon('arrow')}</span></button>`).join(''):'<p class="empty">Нет открытых задач для этой роли и сегмента.</p>';
}
function syncFilters() {
  const home = state.view === 'home';
  const hasSegment = ['cases','tasks','contact','contracts','complaints','audit'].includes(state.tab);
  document.querySelector('.filters').hidden = !home && !hasSegment;
  $('period').closest('label').hidden = !home;
  $('period').value = String(state.period);
  $('segment').value = state.segment;
}

function portfolioContent(tab) {
  const scoped = cases.filter(canSeeCase);
  const rows = scoped.map(c => {
    const status = state.done.has(c.id) ? 'Выполнено · демо' : c.status;
    return tab === 'tasks'
      ? [c.id, c.title, roles[c.owner][0], status, c.id]
      : [c.id, c.context, money(c.amount), status, c.id];
  });
  const open = scoped.filter(c => !state.done.has(c.id)).length;
  const stats = tab === 'tasks'
    ? [['Открытые задачи', open], ['Выполнено', scoped.length - open]]
    : [['Демо-кейсов', scoped.length], ['Групп просрочки', new Set(scoped.map(c => c.segment)).size]];
  return {rows, stats};
}

function moduleContent(tab, rows, stats) {
  if (tab === 'cases' || tab === 'tasks') return portfolioContent(tab);
  const facts = caseFacts();
  if (tab === 'contracts') {
    return {
      rows: facts.contracts.map(c => [c.id, c.field, c.result, c.mismatch ? 'Расхождение' : 'Проверено', c.id]),
      stats: [['Расхождений', facts.mismatches], ['Файлы', 'Не хранятся']]
    };
  }
  if (tab === 'complaints') {
    return {
      rows: facts.appeals.map(c => [c.id, c.subject, c.due, c.dueToday ? 'SLA сегодня' : 'Контакт закрыт', c.id]),
      stats: [['Срок сегодня', facts.dueToday], ['Обращений', facts.appeals.length]]
    };
  }
  if (tab === 'audit') {
    const restrictions = facts.blocks.reverse().map(([id, block]) => [
      id, (block.seeded ? 'Ограничение' : 'Контакт-центр') + ' · ' + block.at,
      block.reason, 'Блокировка', id
    ]);
    return {
      rows: [...restrictions, ...rows],
      stats: [['Блокировок контакта', restrictions.length], ['Отказы от контакта', facts.refusals]]
    };
  }
  return {rows, stats};
}

function moduleRow([first, second, third, status, id]) {
  const link = id && id !== first ? ` <span class="case-sub">${caseLink(id)}</span>` : '';
  return `<tr><td>${id === first ? caseLink(id) : esc(first)}</td>
    <td>${esc(second)}</td><td>${esc(third)}</td><td>${pill(status)}${link}</td></tr>`;
}

function renderModule() {
  contactCenter?.unmount?.();
  const tabs = modules[state.view];
  const active = tabs.find(row => row[0] === state.tab) || tabs[0];
  const [tab, title, desc, cols, baseRows, baseStats] = active;
  state.tab = tab;
  syncFilters();
  $('module-tabs').innerHTML = tabs.map(([id, label]) =>
    `<button type="button" data-module="${id}" aria-pressed="${id === tab}">${esc(label)}</button>`
  ).join('');
  const panel = $('module-panel');
  if (tab === 'contact') {
    if (contactCenter?.mount) {
      contactCenter.mount(panel, {role:state.role, segment:state.segment, onBlock:recordContactBlock});
    } else {
      panel.innerHTML = panelHead('ДЕМОНСТРАЦИЯ', title, desc) +
        '<p class="empty" role="alert">Контакт-центр временно недоступен. Обновите страницу или выберите другой раздел.</p>';
    }
    return;
  }
  const {rows, stats} = moduleContent(tab, baseRows, baseStats);
  const body = rows.length ? rows.map(moduleRow).join('') :
    `<tr><td colspan="${cols.length}"><p class="empty">Нет записей для выбранной роли и сегмента.</p></td></tr>`;
  panel.innerHTML = panelHead('ДЕМОНСТРАЦИЯ', title, desc) + `
    <div class="module-stats">${stats.map(([label, value]) =>
      `<div class="statbox"><span>${esc(label)}</span><b>${esc(value)}</b></div>`
    ).join('')}</div>
    <div class="table-wrap" tabindex="0" role="region" aria-label="${esc(title)}: таблица">
      <table class="module-table">
        <thead><tr>${cols.map(col => `<th scope="col">${esc(col)}</th>`).join('')}</tr></thead>
        <tbody>${body}</tbody>
      </table>
    </div>`;
}
function render() {
  const home=state.view==='home';
  $('dashboard').hidden=!home;
  $('module').hidden=home;
  $('breadcrumb').textContent=views[state.view][0];
  $('eyebrow').textContent=home?'ПОРТФЕЛЬ ВЗЫСКАНИЯ':'ДЕМОНСТРАЦИОННЫЙ РАЗДЕЛ';
  document.querySelector('h1').textContent=home?roles[state.role][1]:views[state.view][0];
  $('subtitle').textContent=home?roles[state.role][2]:'Пример рабочего раздела на вымышленных записях. Интеграции отключены.';
  document.querySelectorAll('nav [data-view]').forEach(btn=>{const active=btn.dataset.view===state.view;btn.classList.toggle('active',active);if(active)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');});
  if(!home) {renderModule();return;}
  contactCenter?.unmount?.();
  syncFilters();
  $('board').dataset.role=state.role;
  const firstPanel=state.role==='leader'?$('trend'):$('queue');
  if($('board').firstElementChild!==firstPanel)$('board').prepend(firstPanel);
  $('roles').value=state.role;
  const analysis=state.pane==='analysis'; $('analysis').hidden=!analysis; $('board').hidden=analysis;
  document.querySelectorAll('[data-pane]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.pane===(analysis?'analysis':'summary'))));
  const d=aggregate();
  const facts = caseFacts();
  kpis(d, facts);
  exceptions(facts);
  renderChart(d);
  renderAnalytic(d);
  drawQueue();
}
function showCase(id) {
  const c=caseById(id); if(!c)return;
  state.caseId=id;
  const block = state.blocks.get(id);
  const history = [...c.history];
  if (block && !block.seeded) history.push(`${block.at} · контакт заблокирован: ${block.reason}`);
  const warning = block ? `<p class="warning">Контакт заблокирован: ${esc(block.reason)} · ${esc(block.at)}.</p>` : '';
  let note = 'Действие меняет только демонстрационную очередь. Звонков и отправок нет.';
  if (state.done.has(id)) note = 'Задача уже отмечена выполненной.';
  else if (!roleOwns(c)) note = 'Завершить задачу может сотрудник ответственной роли или руководитель.';
  $('case-detail').innerHTML=`<div class="dialog-top"><div><p class="eyebrow">ВЫМЫШЛЕННЫЙ КЕЙС</p><h2 id="case-title">${esc(id)} · карточка кейса</h2></div><button type="button" class="control" data-close aria-label="Закрыть" autofocus>${icon('close')}</button></div><p class="muted">${esc(c.context)}</p><dl class="dialog-data"><div><dt>Баланс</dt><dd>${esc(money(c.amount))}</dd></div><div><dt>Просрочка</dt><dd>${c.dpd} дней</dd></div></dl><h3>Следующее действие</h3><p>${esc(c.title)}</p>${warning}<h3>История кейса</h3><ul>${history.map(t=>`<li>${esc(t)}</li>`).join('')}</ul><p class="muted">${esc(note)}</p><div class="dialog-actions"><button type="button" class="control primary" data-complete ${canComplete(c)?'':'disabled'}>Отметить выполненной · демо</button></div>`;
  caseDialog.showModal();
}
function setMenu(open) { $('sidebar').classList.toggle('open',open);$('menu').setAttribute('aria-expanded',String(open)); }
function announce(text) {
  clearTimeout(toastTimer);
  $('toast').textContent=text; $('toast').hidden=false;
  toastTimer=setTimeout(()=>{$('toast').hidden=true;},4500);
}
function reset() {
  contactCenter?.reset?.();
  Object.assign(state, initialState());
  if(caseDialog.open)caseDialog.close();
  setMenu(false);render();window.scrollTo(0,0);announce('Демо возвращено к исходным данным.');
}
function goTo(view,tab=null) {
  if(!Object.hasOwn(views,view))return;
  state.view=view;state.tab=tab;setMenu(false);render();
  const h=document.querySelector('h1');h.tabIndex=-1;h.focus({preventScroll:true});window.scrollTo(0,0);
}
document.querySelectorAll('[data-icon]').forEach(node=>{node.innerHTML=icon(node.dataset.icon);});
$('navigation').innerHTML=nav.map(([title,keys])=>`<div class="nav-group"><p class="nav-label">${esc(title)}</p>${keys.map(key=>`<button type="button" class="nav-button" data-view="${key}">${icon(views[key][1])}${esc(views[key][0])}</button>`).join('')}</div>`).join('');
$('roles').innerHTML=Object.entries(roles).map(([id,[label]])=>`<option value="${id}">${esc(label)}</option>`).join('');
$('roles').addEventListener('change',()=>{state.role=$('roles').value;state.pane='summary';goTo('home');});
$('snapshot').textContent=`Срез · ${snapshot}`;
$('period').addEventListener('change',()=>{state.period=Number($('period').value);render();});
$('segment').addEventListener('change',()=>{state.segment=$('segment').value;render();});
$('menu').addEventListener('click',()=>setMenu($('menu').getAttribute('aria-expanded')!=='true'));
$('reset').addEventListener('click',reset);
caseDialog.addEventListener('close',()=>{state.caseId=null;});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!caseDialog.open&&$('sidebar').classList.contains('open')){setMenu(false);$('menu').focus();}});
document.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  const b=button.dataset;
  if(b.view)goTo(b.view,b.tab);
  else if(b.pane){state.pane=b.pane;render();}
  else if(b.chart){state.chart=b.chart;renderChart(aggregate());$('trend').querySelector(`button[aria-pressed="true"]`).focus({preventScroll:true});}
  else if(b.module){state.tab=b.module;renderModule();$('module-tabs').querySelector('button[aria-pressed="true"]').focus({preventScroll:true});}
  else if(b.case)showCase(b.case);
  else if('close' in b)caseDialog.close();
  else if('complete' in b){
    const c=caseById(state.caseId);
    if(!canComplete(c))return;
    state.done.add(c.id);caseDialog.close();render();
    const focusTarget=state.view==='home'?$('queue-title'):document.querySelector('#module-panel h2');
    focusTarget.tabIndex=-1;focusTarget.focus({preventScroll:true});announce(`Задача ${c.id} отмечена выполненной в демо.`);
  }
});
render();
