/* Hard Collection: an offline, synthetic contact center. No network or live identity data. */
(function (root, factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.HardContactCenter=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const PEOPLE=Object.freeze([
    Object.freeze({id:'DEMO-063',label:'Тестовый кейс 063',segment:'early',owner:'operator',note:'Входящие вопросы · связь разрешена в сценарии',locked:false}),
    Object.freeze({id:'DEMO-075',label:'Тестовый кейс 075',segment:'early',owner:'operator',note:'Запрос разъяснения · связь разрешена в сценарии',locked:false}),
    Object.freeze({id:'DEMO-042',label:'Тестовый кейс 042',segment:'mid',owner:'operator',note:'Запрос условий урегулирования',locked:false}),
    Object.freeze({id:'DEMO-018',label:'Тестовый кейс 018',segment:'mid',owner:'control',note:'Активная жалоба · ручная проверка',locked:true}),
    Object.freeze({id:'DEMO-031',label:'Тестовый кейс 031',segment:'late',owner:'control',note:'Стоп-лист · контакт запрещён',locked:true})
  ]);
  const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const titles={idle:'Ожидает',dialing:'Имитация соединения',identity:'Проверка получателя',verified:'Личность подтверждена в демо',handed:'Передано оператору',closed:'Завершено',blocked:'Контакт заблокирован'};
  const texts={
    call:'Запущена имитация звонка. Никакой вызов не отправлен.',
    chat:'Создано вымышленное входящее обращение в защищённом чате.',
    answer:'Тестовый собеседник ответил. Сначала проверяем личность.',
    verify:'Вымышленный получатель подтвердил личность. Реальные документы не запрашивались.',
    wrong:'Получатель не тот. Контакт завершён и дальнейшие обращения остановлены.',
    noanswer:'Вымышленный контакт не ответил. Диалог завершён, повторная попытка не создаётся.',
    assist:'ИИ: можно обсудить варианты урегулирования с ответственным сотрудником. Решение принимает человек.',
    question:'Тестовый пользователь: хочу уточнить порядок подачи обращения.',
    reply:'ИИ: обращение принято в тестовом сценарии. Передаю вопрос ответственному сотруднику.',
    handoff:'Передано живому оператору в симуляции. Автоматический диалог остановлен.',
    finish:'Сценарий завершён. Результат добавлен в демонстрационный журнал.',
    stop:'Получен отказ от контакта. Все последующие действия по этому кейсу заблокированы.'
  };
  const BLOCK_REASONS=Object.freeze({stop:'получен отказ от контакта',wrong:'получатель не тот'});
  const SEGMENT_LABELS=Object.freeze({all:'Все сегменты',early:'1-29 дней',mid:'30-89 дней',late:'90+ дней'});
  const isVerified = session => Boolean(session?.verified);
  const blockText=session=>'Заблокирован'+(session.block?': '+session.block.reason+' · '+(session.block.at||'исходно'):'');
  function journal(list, data) {
    return list.flatMap(person => data.sessions[person.id].events.map(event => ({
      id: person.id, event
    }))).sort((a, b) => a.event.seq - b.event.seq);
  }

  function notifyBlock(person, session) {
    if (!session.block || !current.onBlock) return;
    const {action, reason, at} = session.block;
    try {
      current.onBlock({id:person.id, action, reason, at});
    } catch (error) {
      // The local restriction must still be enforced if the dashboard fails.
      console.error('Ошибка передачи блокировки в журнал', error.message);
    }
  }

  function fresh() {
    const sessions = Object.fromEntries(PEOPLE.map(person => [person.id, {
      status: person.locked ? 'blocked' : 'idle',
      channel: null,
      verified: false,
      block: person.locked ? {action:'seed', reason:person.note, at:null, seeded:true} : null,
      events: []
    }]));
    return {selected:PEOPLE[0].id, channel:'call', seq:0, sessions};
  }

  function visiblePeople(context) {
    return PEOPLE.filter(person =>
      (context.segment === 'all' || person.segment === context.segment) &&
      (context.role === 'leader' || context.role === 'control' || person.owner === context.role)
    );
  }
  function allowedRole(role,p){return role==='leader'||(role==='operator'&&p.owner==='operator');}
  function allowed(session,p,role){
    if(!session||!p||!allowedRole(role,p)||p.locked||['blocked','handed','closed'].includes(session.status))return [];
    switch(session.status){
      case 'idle':return ['call','chat'];
      case 'dialing':return ['answer','noanswer','stop','finish'];
      case 'identity':return ['verify','wrong','stop','finish'];
      case 'verified':return [...(session.channel==='chat'?['question','reply']:['assist']),'handoff','stop','finish'].filter(a=>!['assist','question','reply'].includes(a)||!session.events.some(e=>e.action===a)).filter(a=>a!=='reply'||session.events.some(e=>e.action==='question'));
      default:return [];
    }
  }
  function transition(session, p, role, action, at, seq = (session?.events.length ?? 0) + 1){
    if(!allowed(session,p,role).includes(action))return session;
    const next={call:'dialing',chat:'identity',answer:'identity',verify:'verified',wrong:'blocked',noanswer:'closed',assist:'verified',question:'verified',reply:'verified',handoff:'handed',finish:'closed',stop:'blocked'}[action];
    const actor=({answer:'Собеседник',verify:'Собеседник',wrong:'Собеседник',question:'Собеседник',assist:'ИИ',reply:'ИИ',handoff:'Система',stop:'Комплаенс'})[action]||'Система';
    const event = {action, actor, text:texts[action], at:String(at), seq};
    return {
      ...session,
      status: next,
      channel: ['call','chat'].includes(action) ? action : session.channel,
      verified: session.verified || action === 'verify',
      block: next === 'blocked' ? {action, reason:BLOCK_REASONS[action], at:event.at, seeded:false} : null,
      events: [...session.events, event]
    };
  }
  let model=fresh(),current={role:'leader',segment:'all'},rootNode=null;
  const labelActions={call:'Начать тестовый звонок',chat:'Начать тестовый чат',answer:'Собеседник ответил',noanswer:'Нет ответа',verify:'Личность подтверждена (демо)',wrong:'Не тот получатель',assist:'Предложить помощь',question:'Входящий вопрос',reply:'Ответ ИИ (демо)',handoff:'Передать оператору',finish:'Завершить',stop:'Отказ от контакта'};
  const badge=(status)=>'<span class="cc-status cc-'+esc(status)+'">'+esc(titles[status]||status)+'</span>';
  function renderHTML(data,context){
    const list = visiblePeople(context);
    const p=list.find(x=>x.id===data.selected)||list[0];
    const session=p?data.sessions[p.id]:null;
    const total=list.map(x=>data.sessions[x.id]);
    const buttons=p?allowed(session,p,context.role).filter(a=>a!=='call'&&a!=='chat'||a===data.channel):[];
    const readonly=!p||!allowedRole(context.role,p);
    const summary='<div class="cc-kpis"><div><span>В очереди</span><strong>'+total.filter(s=>s.status==='idle').length+'</strong></div><div><span>Активные диалоги</span><strong>'+total.filter(s=>['dialing','identity','verified'].includes(s.status)).length+'</strong></div><div><span>Передано оператору</span><strong>'+total.filter(s=>s.status==='handed').length+'</strong></div><div><span>Стоп-лист</span><strong>'+total.filter(s=>s.status==='blocked').length+'</strong></div></div>';
    const queue='<aside class="cc-queue"><div class="cc-section-head"><h3>Очередь контакта</h3><span>'+list.length+' кейсов</span></div>'+ (list.length?list.map(x=>'<button type="button" class="cc-case'+(p.id===x.id?' cc-selected':'')+'" data-cc-select="'+esc(x.id)+'" aria-pressed="'+(p.id===x.id)+'"><b>'+esc(x.id)+'</b><span>'+esc(data.sessions[x.id].block?.reason || x.note)+'</span>'+badge(data.sessions[x.id].status)+'</button>').join(''):'<p class="muted">Нет кейсов для выбранной роли и сегмента.</p>')+'</aside>';
    const middle=p?'<section class="cc-conversation"><div class="cc-section-head"><div><h3>'+esc(p.label)+'</h3><small>Только синтетические сведения • без номера телефона</small></div>'+badge(session.status)+'</div><div class="cc-mode" aria-label="Выбор канала"><button type="button" data-cc-mode="call" aria-pressed="'+(data.channel==='call')+'" '+(session.status!=='idle'?'disabled':'')+'>☎ Голосовой бот</button><button type="button" data-cc-mode="chat" aria-pressed="'+(data.channel==='chat')+'" '+(session.status!=='idle'?'disabled':'')+'>▤ Защищённый чат</button></div><div class="cc-channel-note">'+esc((session.channel||data.channel)==='chat'?'Тестовая переписка. Входящее обращение и ответы показываются только в памяти браузера.':'Тестовая звонилка. Никаких аудиозаписей или звонков по реальному номеру.')+'</div><div class="cc-transcript" role="log" aria-live="polite" aria-label="История диалога">'+(session.events.length?session.events.map(e=>'<div class="cc-bubble cc-actor-'+(e.actor==='ИИ'?'agent':e.actor==='Собеседник'?'client':'system')+'"><small>'+esc(e.actor)+' · '+esc(e.at)+'</small><p>'+esc(e.text)+'</p></div>').join(''):'<div class="cc-empty">История пустая. Выберите канал и запустите сценарий.</div>')+'</div><div class="cc-actions">'+(buttons.length?buttons.map(a=>'<button type="button" class="cc-act '+(['call','chat','answer','verify','reply','assist'].includes(a)?'cc-primary':a==='stop'||a==='wrong'?'cc-danger':'')+'" data-cc-action="'+a+'">'+esc(labelActions[a])+'</button>').join(''):'<p class="muted">'+esc(readonly?'Роль только для просмотра.':session.status==='blocked'?'Контакт запрещён: блокировку нельзя снять.':'Сценарий завершён. Для нового теста сбросьте демо.')+'</p>')+'</div></section>':'<div class="cc-conversation"><h3>Нет доступных кейсов</h3><p class="muted">Выберите другую демонстрационную роль или сегмент.</p></div>';
    const guard='<aside class="cc-control"><h3>Контроль перед контактом</h3><ul><li><b>Данные</b><span>Только вымышленные</span></li><li><b>Внешние соединения</b><span>Отключены</span></li><li><b>Ответственный сотрудник</b><span>Передача только после проверки получателя</span></li><li><b>Идентификация</b><span>'+esc(isVerified(session)?'Пройдена в сценарии':'Не подтверждена / нет активного диалога')+'</span></li><li><b>Стоп-контакт</b><span>'+esc(session&&session.status==='blocked'?blockText(session):'Проверяется каждым действием')+'</span></li></ul><div class="cc-warning"><b>WhatsApp для взыскания: выключен</b><p>Не используется в этом продукте из-за ограничений Meta. SMS и SIP — потенциальные отдельные интеграции, пока не подключены.</p></div><p class="cc-footnote">Демо не подтверждает юридическую допустимость автоматического взыскания. Реальный запуск требует согласования правил контакта и оператора связи.</p></aside>';
    return '<div class="cc-wrap"><div class="cc-head"><div><p class="eyebrow">HARD COLLECTION · CONTACT CENTER</p><h2>Рабочее место контакт-центра</h2><p class="muted">Очередь, голосовой сценарий и переписка в одном окне</p><p class="cc-segment">Сегмент: '+esc(SEGMENT_LABELS[context.segment]||SEGMENT_LABELS.all)+'</p></div><span class="cc-demo">● СИМУЛЯЦИЯ · OFFLINE</span></div>'+summary+'<div class="cc-grid">'+queue+middle+guard+'</div><div class="cc-log"><h3>Журнал действий</h3><p class="muted">Локальные учебные события, без персональных данных.</p>'+(total.some(s=>s.events.length)?'<ol>'+journal(list,data).map(({id,event:e})=>'<li><b>'+'№'+esc(e.seq)+' · '+esc(id)+' • '+esc(e.actor)+'</b> '+esc(e.text)+' <small>'+esc(e.at)+'</small></li>').join('')+'</ol>':'<p class="cc-empty">Пока нет событий.</p>')+'</div></div>';
  }
  function mount(node,context){
    rootNode=node;current={...context};
    const list = visiblePeople(current);
    if(!list.some(p=>p.id===model.selected)) model.selected=list[0]?.id||null;
    if(model.selected&&model.sessions[model.selected].channel)model.channel=model.sessions[model.selected].channel;
    node.innerHTML=renderHTML(model,current);
    // One listener, only on this container. Setting onclick replaces an earlier handler.
    node.onclick=e=>{
      const btn=e.target.closest('button');if(!btn||btn.disabled||!node.contains(btn))return;
      const d=btn.dataset;
      if(d.ccSelect&&list.some(p=>p.id===d.ccSelect)) {
        model.selected=d.ccSelect;model.channel=model.sessions[model.selected].channel||'call';
      } else if(['call','chat'].includes(d.ccMode)&&model.sessions[model.selected]?.status==='idle')model.channel=d.ccMode;
      else if(d.ccAction&&model.selected){
        const p=PEOPLE.find(x=>x.id===model.selected);
        const s=model.sessions[p.id];
        const seq = model.seq + 1;
        const updated=transition(s,p,current.role,d.ccAction,new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',second:'2-digit'}),seq);
        if (updated !== s) {
          model.seq = seq;
          model.sessions[p.id] = updated;
          notifyBlock(p, updated);
        }
      } else return;
      mount(node,current);
      const next=[...node.querySelectorAll('button')].find(b=>b.dataset.ccSelect===model.selected);
      if(next)next.focus({preventScroll:true});
    };
  }
  function unmount(){if(rootNode){rootNode.onclick=null; rootNode=null;}}
  function reset(){unmount();model=fresh();}
  return {PEOPLE,fresh,allowed,transition,renderHTML,mount,unmount,reset};
});
