(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const main = $('#main');
  const quiz = window.SAAS_QUIZ;
  const ideas = window.SAAS_BLUEPRINTS;
  if (!Array.isArray(ideas) || ideas.length !== 10 || quiz?.questions?.length !== 10 || typeof quiz?.score !== 'function') {
    $('#warning').hidden = false;
    $('#warning').textContent = 'Не все файлы загрузились. Проверь, что папка data лежит рядом с index.html.';
    return;
  }
  const questions = quiz.questions;
  const byId = id => ideas.find(p => p.id === id);
  const categories = [...new Set(ideas.map(p => p.category))];
  const sorts = {num:'Номер идеи', fastCash:'Скорость первых денег', recurring:'Регулярная выручка', avitoFit:'Подходит для Авито'};
  const money = n => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
  const pad = n => String(n).padStart(2, '0');
  const numberOf = n => n % 10 === 1 && n % 100 !== 11 ? 'клиент' :
    n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'клиента' : 'клиентов';
  function el(name, css, ...kids) {
    const node = document.createElement(name);
    if (css) node.className = css;
    node.append(...kids.flat(Infinity).filter(x => x != null && x !== false));
    return node;
  }
  const div = (css, ...kids) => el('div',css,...kids);
  const span = (css, ...kids) => el('span',css,...kids);
  const p = (s,css='') => el('p',css,s);
  const id = (n,value) => {n.id=value; return n;};
  const label = s => span('eyebrow',s);
  const h2 = s => el('h2','',s);
  const h3 = s => el('h3','',s);
  const bold = s => el('strong','',s);
  const list = rows => el('ul','reasons',rows.map(s=>el('li','',s)));
  function link(href,caption,css='') {
    const a=el('a',css,caption);
    if(href.startsWith('#')) a.href=href;
    else {
      try {
        const u=new URL(href);
        if(u.protocol!=='https:' || u.username || u.password) return span(css,caption);
        a.href=u.href; a.target='_blank'; a.rel='noopener noreferrer';
      } catch { return span(css,caption); }
    }
    return a;
  }
  function button(caption,fn,css='') {
    const b=el('button',css,caption);
    b.type='button'; b.addEventListener('click',fn);
    return b;
  }
  const data = (node,key,value) => { node.dataset[key]=value;return node; };
  function svg(name,attrs={},...kids) {
    const node=document.createElementNS('http://www.w3.org/2000/svg',name);
    for(const [k,v] of Object.entries(attrs)) node.setAttribute(k,String(v));
    node.append(...kids.flat(Infinity));
    return node;
  }
  const icon = key => svg('svg',{class:'icon','aria-hidden':'true'},svg('use',{href:'#i-'+key}));
  const details = (summary,...children) => el('details','',el('summary','',summary,icon('down')),...children);
  const doc = (title,desc) => div('intro',el('h1','',title),p(desc,'muted'));
  function selector(key,caption,options,current,change) {
    const select=id(el('select'),key);
    for(const [v,s] of options) {
      const o=el('option','',s);o.value=v; o.selected=v===current;
      select.append(o);
    }
    select.addEventListener('change',()=>change(select.value));
    return el('label','select-field',span('',caption),div('select-wrap',select,icon('down')));
  }

  let toastId=0;
  function toast(s) {
    const n=$('#toast');
    clearTimeout(toastId);n.textContent=s;n.hidden=false;
    toastId=window.setTimeout(()=>{n.hidden=true;},2500);
  }
  function selectManual() {
    const n=$('#manual-text');n.focus();n.select();n.setSelectionRange(0,n.value.length);
  }
  $('#manual-select').addEventListener('click',selectManual);
  async function copy(s,done) {
    // The application never sends a message or submits a listing.
    try {
      await navigator.clipboard.writeText(s);
      toast(done);return;
    } catch { /* Local tabs may not expose the Clipboard API. */ }
    const before=document.activeElement,box=el('textarea','copy-buffer');
    box.value=s;box.readOnly=true;
    document.body.append(box);box.focus({preventScroll:true});box.select();
    let ok=false;
    try {ok=document.execCommand('copy');} catch { /* Manual selection below. */ }
    box.remove();before?.focus({preventScroll:true});
    if (ok) {toast(done);return;}
    $('#manual-text').value=s;
    if(!$('#manual-dialog').open) $('#manual-dialog').showModal();
    selectManual();
  }

  const KEY='saas-picker.v1';
  const initial=()=>({version:1,answers:{},cursor:0,finished:false,chosen:null,pair:[],category:'',sort:'num'});
  const validAnswer=(q,v)=>q.options.some(o=>o.id===v);
  function checkedState(raw) {
    const s=JSON.parse(raw);
    if(!s || s.version!==1 || !s.answers || typeof s.answers!=='object' || Array.isArray(s.answers)
        || !Number.isInteger(s.cursor) || s.cursor<0 || s.cursor>=questions.length ||
        typeof s.finished!=='boolean' || !Array.isArray(s.pair) || s.pair.length>2 ||
        !s.pair.every(byId) || new Set(s.pair).size!==s.pair.length ||
        (s.chosen!==null && !byId(s.chosen)) || !['',...categories].includes(s.category) ||
        !Object.hasOwn(sorts,s.sort)) throw Error('invalid state');
    const clean=initial();
    for(const [k,v] of Object.entries(s.answers)) {
      const q=questions.find(item=>item.id===k);
      if(!q||!validAnswer(q,v))throw Error('unknown option');
      clean.answers[k]=v;
    }
    const {cursor,finished,chosen,pair,category,sort}=s;
    return Object.assign(clean,{cursor,finished,chosen,pair,category,sort});
  }
  let state=initial(), known=null, canSave=true, feedback='', currentRoute='';
  function warning(s) {
    canSave=false;$('#warning').textContent=s;$('#warning').hidden=false;
    $('#save-text').textContent='До закрытия';
  }
  try {
    known=localStorage.getItem(KEY);
    if(known!==null) state=checkedState(known);
  } catch {
    warning(known===null?'Браузер заблокировал сохранение. Скопируй результат до закрытия страницы.':
      'Старая запись не читается. Новые ответы останутся в этой вкладке. Для чистого старта сбрось тест.');
  }
  const result=()=>quiz.score({...state.answers},ideas);
  const answered=()=>Object.keys(state.answers).length;
  function syncHeader() {
    const n=state.pair.length;
    $('#pair-count').hidden=n===0;$('#pair-count').textContent=String(n);
    $('#reset').hidden=!(answered() || state.cursor || state.finished || !canSave);
    if(canSave) $('#save-text').textContent=answered()?answered()+' из 10':'На устройстве';
  }
  function persist() {
    if(canSave) {
      try {
        if(localStorage.getItem(KEY)!==known) throw Error('conflict');
        const next=JSON.stringify(state);
        localStorage.setItem(KEY,next);known=next;
      } catch(e) {
        warning(e.message==='conflict'?'В другой вкладке тест изменился. Новые ответы пока здесь. Скопируй результат и обнови страницу.':
          'Сохранение недоступно. Скопируй результат до закрытия вкладки.');
      }
    }
    syncHeader();
  }
  window.addEventListener('storage',e=>{
    if((e.key===KEY||e.key===null)&&e.newValue!==known) warning('В другой вкладке есть изменения. Чтобы увидеть их, обнови страницу. Текущие ответы пока только здесь.');
  });
  const locate=hash=>{
    if(location.hash===hash) render(true);
    else location.hash=hash;
  };
  const reset=()=>$('#reset-dialog').showModal();
  $('#reset').addEventListener('click',reset);
  $('#reset-confirm').addEventListener('click',()=>{
    state={...initial(),pair:state.pair,category:state.category,sort:state.sort};
    feedback='';
    canSave=true;$('#warning').hidden=true;
    persist();
    $('#reset-dialog').close();
    locate('#quiz');
  });

  // Inline vector dial, ten beans for ten prompts. No image or font request.
  function coffee() {
    const stroke='#fa9f64', ns='#e0dbd2', pi=Math.PI;
    const ring=(r,attrs)=>svg('circle',{r,cx:210,cy:185,...attrs});
    const marks=[];
    for (let i=0;i<60;i++) {
      const a=i/30*pi;
      const coords=(r,n)=>({['x'+n]:210+Math.cos(a)*r,['y'+n]:185+Math.sin(a)*r});
      marks.push(svg('line',{...coords(i%5?144:138,1),...coords(149,2),stroke:i%5?'#5c5451':'#c9906b','stroke-width':i%5?1:1.6}));
    }
    const pipCount=answered();
    const pips=questions.map((q,i)=>{
      const a=-pi/2+i/5*pi;
      const yes=validAnswer(q,state.answers[q.id]);
      const fill=yes||(!pipCount && i===0)?stroke:'#3a2f28';
      const x=210+Math.cos(a)*163, y=185+Math.sin(a)*163;
      return svg('g',{transform:'translate('+x+' '+y+') rotate('+(i*36+37)+')'},
        svg('ellipse',{rx:5,ry:8,fill,stroke:yes?ns:'#bf805a','stroke-width':1.2}),
        svg('path',{d:'M0 -7 Q-4 -1 0 0 T0 7',stroke:'#141416',fill:'none','stroke-width':1.2}));
    });
    function gradient(name,c1,c2) {
      return svg('linearGradient',{id:name,x1:0,y1:0,x2:0.9,y2:1},svg('stop',{offset:'0%','stop-color':c1}),
        svg('stop',{offset:'100%','stop-color':c2}));
    }
    const cup=svg('g',{class:'cup',transform:'translate(209 184) rotate(-23)'},
      svg('ellipse',{cx:6,cy:9,rx:103,ry:104,fill:'#150e0b',opacity:.8}),
      svg('circle',{r:107,stroke:'#6f5a4d','stroke-width':1.2,fill:'url(#plate)'}),
      svg('circle',{r:96,fill:'none',stroke:'#e9aea0',opacity:.18}),
      svg('path',{d:'M69 -20 H111 C142 -20 142 20 111 20 H69 Z',fill:'url(#bone)',stroke:'#f9e6d9','stroke-width':1.8}),
      svg('rect',{x:87,y:-10,width:33,height:20,rx:10,fill:'#251c19'}),
      svg('circle',{r:83,stroke:'#ffe4ce','stroke-width':2,fill:'url(#bone)'}),
      svg('circle',{r:72,stroke:'#b57a50','stroke-width':2,fill:'url(#crema)'}),
      svg('circle',{r:65,stroke:'#c47d47','stroke-width':2,fill:'url(#coffee)'}),
      svg('path',{d:'M-59 -18 Q-40 -71 15 -59 M50 36 Q41 51 24 57',fill:'none',stroke:'#f7b063','stroke-width':2.8,'stroke-linecap':'round',opacity:.8}),
      svg('g',{transform:'rotate(23)',fill:'none',stroke:'#ffdfb4','stroke-width':7,'stroke-linecap':'round','stroke-linejoin':'round'},
        svg('path',{d:'M-24 -16 -43 1 -24 17 M24 -16 43 1 24 17 M9 -30 -9 30'})),
      [[-42,37,2],[5,-56,2],[-39,42,1.3],[27,-51,3],[35,-43,1.6],[5,52,2.1],[-5,49,1]].map(([x,y,r])=>
        svg('circle',{cx:x,cy:y,r,fill:'#d2864f'})));
    return div('coffee',svg('svg',{viewBox:'0 0 420 370','aria-hidden':'true'},
      svg('defs',{},gradient('plate','#513d32','#1c1919'),gradient('bone','#fff4dc','#bc957a'),
        gradient('crema','#eaa257','#a34e28'),gradient('coffee','#311e19','#5a2a19')),
      ring(163,{fill:'none',stroke:'#956449','stroke-dasharray':'3 6',opacity:.55}),
      ring(134,{fill:'none',stroke:'#91624a',opacity:.45}),
      marks,pips,cup));
  }

  function home() {
    const complete=state.finished&&answered()>0;
    const next=complete?'Посмотреть результат':state.cursor||answered()?'Продолжить тест':'Пройти тест (3 мин)';
    const hero=div('hero',div('hero-copy',
      div('row kicker',icon('clock'),span('','10 вопросов · 3 минуты')),
      el('h1','',span('hero-light','Утренний тест: '),'какой ',span('accent','Micro-SaaS'),' делаем и запускаем на Авито'),
      p('10 готовых чертежей + 20 объявлений для Авито. Выбери, за что браться сегодня и что показать покупателю к обеду.','standfirst'),
      div('actions',id(link(complete?'#results':'#quiz',[icon('play'),next],'button primary'),'start'),
        id(link('#ideas','Смотреть все 10 идей','button secondary'),'explore'))),coffee());
    const route=div('row proof-title',el('h2','','Превью до разработки'));
    const steps=div('plan',[
      ['dial','Сначала выбери задачу','Что интереснее: сводить прайсы или ловить сбои? Тест сузит список до трёх проектов.'],
      ['coin','Посчитай на клиентах','Поставь свою цифру в калькуляторе. Увидишь выручку, расходы и остаток до налогов.'],
      ['chat','Проверь спрос за 2 часа','Собери демо, выбери одно объявление и попроси у покупателя пример задачи.']
    ].map(([ic,t,s])=>div('plan-step',icon(ic),div('',h3(t),p(s,'muted')))));
    main.append(hero,route,steps);
  }
  function ask() {
    const index=state.cursor, q=questions[index];
    function move(choice) {
      const prev=state.answers[q.id];
      if(choice) state.answers[q.id]=choice.id;
      else delete state.answers[q.id];
      if(prev!==choice?.id) state.chosen=null;
      feedback=choice?choice.feedback:'Пропуск. В расчёт не пойдёт.';
      const last=index===questions.length-1;
      state.finished=last;
      if(!last) state.cursor++;
      persist();
      if(last) locate('#results');
      else render(true);
    }
    const head=div('between',label('Вопрос '+(index+1)+' из 10'),span('quiet','Ответов: '+answered()));
    const strips=div('track',questions.map((item,i)=>span(i===index?'current':validAnswer(item,state.answers[item.id])?'checked':'')));
    strips.setAttribute('role','progressbar');strips.setAttribute('aria-valuenow',String(index+1));
    strips.setAttribute('aria-valuemin','0');strips.setAttribute('aria-valuemax','10');strips.setAttribute('aria-label','Текущий вопрос');
    const answers=div('answers',q.options.map(o=>{
      const selected=state.answers[q.id]===o.id;
      const b=button([span('letter',selected?icon('tick'):o.id.toUpperCase()),span('',o.text)],()=>move(o),'answer');
      b.setAttribute('aria-pressed',String(selected));
      return data(b,'option',o.id);
    }));
    const previous=id(button('Назад',()=>{
      feedback='';
      if(index===0) locate('#home');
      else {state.cursor--;persist();render(true);}
    },'text-btn'),'back');
    const skip=id(button('Пропустить',()=>move(null),'text-btn'),'skip');
    const body=id(data(el('section','quiz',head,strips,el('h1','',q.prompt),answers,
      div('between nav-actions',previous,skip)), 'question',q.id),'question');
    const micro=div('micro',icon('cup'),span('',feedback||'Выбирай, как поступишь в обычный вторник.'));
    micro.setAttribute('role','status');
    body.append(micro);
    if(answered())body.append(link('#results','Посмотреть текущий топ','text-link'));
    main.append(body);
    feedback='';
  }

  function compareToggle(idea) {
    const b=data(button('',()=>togglePair(idea),'compare-toggle'),'compare',idea.id);
    decoratePairButton(b);
    return b;
  }
  function decoratePairButton(b) {
    const selected=state.pair.includes(b.dataset.compare);
    b.setAttribute('aria-pressed',String(selected));
    b.setAttribute('aria-label',(selected?'Убрать из сравнения: ':'Сравнить: ')+byId(b.dataset.compare).name);
    b.replaceChildren(icon(selected?'tick':'pair'),selected?'В сравнении':'Сравнить');
  }
  function pairChange(next) {
    state.pair=next;persist();
    document.querySelectorAll('[data-compare]').forEach(decoratePairButton);
    const counter=$('#compare-count');
    if(counter) counter.textContent=state.pair.length+'/2';
    if(currentRoute==='compare') render(false);
    toast(next.length===2?'Пара готова. Открой «Сравнение».':next.length===1?'Ещё одна идея для сравнения.':'Сравнение очищено.');
  }
  function togglePair(idea) {
    const pair=state.pair;
    if(pair.includes(idea.id)) return pairChange(pair.filter(x=>x!==idea.id));
    if(pair.length<2) return pairChange([...pair,idea.id]);
    const dialog=$('#pair-dialog');
    $('#pair-options').replaceChildren(p('Добавляем: '+idea.name),...pair.map((picked,i)=>
      button(byId(picked).name,()=>{
        const next=[...pair];next[i]=idea.id;
        dialog.close();pairChange(next);
      })));
    dialog.showModal();
  }
  const compareLink=()=>link('#compare',[icon('pair'),'Сравнение ',id(span('mono',state.pair.length+'/2'),'compare-count')],'button secondary');
  function openLink(idea,caption='Открыть чертёж',css='button') {
    const a=link('#idea/'+idea.id,caption,css);
    a.addEventListener('click',()=>{
      if(['ideas','results','compare'].includes(currentRoute)) returnTo=currentRoute;
    });
    return data(a,'open',idea.id);
  }
  function showScore(s) {
    const meter=el('progress','');meter.max=100;meter.value=s;
    meter.setAttribute('aria-label','Совпадение');
    return div('meter',meter,bold(s+'%'));
  }
  const verdictText=(r,pick,match)=>[
    'Андрей, мой выбор №1: '+pick.name+'.',
    'Профиль: '+r.archetype.name+'. Совпадение '+match+'%, ответов '+r.answered+'/10.',
    'Важнее всего: '+r.preferences.join('; ')+'.',
    'Первый шаг: '+pick.firstStep,
    'Делаем 2-часовое превью и объявление на Авито!'
  ].join('\n\n');
  function results() {
    const r=result();
    const unfinished=questions.findIndex(q=>!validAnswer(q,state.answers[q.id]));
    const more=button(unfinished<0?'Пересмотреть ответы':'Ответить на пропущенные',()=>{
      state.cursor=unfinished<0?0:unfinished;
      state.finished=false;persist();locate('#quiz');
    },'secondary');
    if(!r.answered) {
      main.append(div('empty',icon('cup'),el('h1','','Сначала хотя бы один ответ'),
        p('Без ответов у всех идей одинаковые шансы. Пройди тест или сравни проекты вручную.','muted'),
        div('actions',button('Пройти тест',()=>{state.cursor=0;state.finished=false;persist();locate('#quiz');},'primary'),
          link('#ideas','Смотреть идеи','button secondary'))));
      return;
    }
    const items=r.ranked.slice(0,3);
    const manual=items.find(i=>i.id===state.chosen);
    const winner=manual||items[0], idea=byId(winner.id);
    const intro=div('result-intro',div('row',label('Твой профиль'),span('quiet',r.answered+' из 10 ответов')),
      id(el('h1','',r.archetype.name),'archetype'),
      p([manual?'Твой выбор: ':'Первая идея: ',bold(idea.name+' · '+winner.match+'%')],'quick-pick'),
      p(r.archetype.description,'standfirst'),
      r.tie || items[0].match===items[1].match ? p(r.tie?'У лидеров поровну баллов. Сравни условия пилота.':'После округления лидеры рядом. Сравни риски и цену пилота.','caution'):null,
      r.answered<5?p('Мало ответов. Пока это прикидка.','caution'):null,
      r.answered<10&&r.answered>=5?p('Пропуски не влияют на расчёт. Ответь на остальные вопросы, чтобы уточнить результат.','quiet'):null,
      feedback?p(feedback,'micro'):null,
      div('tags',r.preferences.map(s=>span('tag',s))),
      div('actions',more,button('Начать заново',reset,'text-btn')));
    feedback='';
    main.append(intro);
    const explanation=quiz.method || 'Сравниваем приоритеты из ответов с оценками десяти проектов. Пропущенные вопросы не дают баллов.';
    const rankHeading=div('between',h2('Топ-3 по ответам'),compareLink());
    const method=details('Как считается совпадение',p(explanation,'muted'),p('Процент говорит о совпадении с твоими ответами. Он не предсказывает продажи. На экране оценки округлены.','muted'));
    const top=div('rankings');
    for(const [i,entry] of items.entries()) {
      const item=byId(entry.id),selected=entry.id===winner.id;
      const choose=data(button(selected?[icon('tick'),'Мой выбор №1']:'Выбрать для превью',()=>{
        if(selected)return;
        state.chosen=entry.id; persist();render(false);
        $('[data-choose="'+entry.id+'"]').focus({preventScroll:true});
        toast('Вердикт обновлён: '+item.name);
      },selected?'chosen':'secondary'),'choose',entry.id);
      choose.setAttribute('aria-pressed',String(selected));
      const card=el('article','card rank'+(selected?' selected':''),
        div('between',span('rank-number','№'+(i+1)),span('quiet',item.category)),
        h3(item.name),showScore(entry.match),p(item.tagline,'muted'),
        bold('Почему именно это тебе зайдёт'),list(entry.reasons),
        div('card-foot',choose,div('actions',openLink(item,'Чертёж','button secondary'),compareToggle(item))));
      card.dataset.rank=String(i+1);card.dataset.id=item.id;top.append(card);
    }
    const send=id(button([icon('copy'),'Скопировать вердикт для Андрея'],()=>copy(verdictText(r,idea,winner.match),'Вердикт скопирован. Отправь его сам.'),'primary'),'copy-verdict');
    const next=div('verdict',label('Сегодня · один час'),h2(idea.name),p(idea.firstStep),
      div('actions',send,link('#ideas','Все 10 идей','button secondary')),
      p('Скопируй текст и отправь его в @sssunder_bot, если захочешь.','quiet'));
    main.append(rankHeading,method,top,next);
  }

  function library() {
    const grid=div('grid');
    const count=id(p('','quiet'),'idea-count');
    count.setAttribute('aria-live','polite');
    function listIdeas() {
      const visible=ideas.filter(p=>!state.category||p.category===state.category);
      const key=state.sort;
      visible.sort((a,b)=>key==='num'?a.num-b.num:b.scores[key]-a.scores[key]||a.num-b.num);
      count.textContent='Показано '+visible.length+' из 10. Баллы от 1 до 10 отражают нашу оценку идеи, а не объём спроса.';
      grid.replaceChildren();
      for(const item of visible) {
        const metrics=div('metrics',[
          ['fastCash','Скорость'],['recurring','Повторы'],['avitoFit','Авито']
        ].map(([k,t])=>div(key===k?'accent':'',span('',t),bold(String(item.scores[k])+'/10'))));
        grid.append(data(el('article','card idea',
          div('between',label(item.category),span('mono',pad(item.num))),
          h2(item.name),p(item.tagline,'muted'),metrics,
          div('actions',openLink(item),compareToggle(item))),'idea',item.id));
      }
    }
    const category=selector('category','Категория',[['','Все категории'],...categories.map(c=>[c,c])],state.category,v=>{
      state.category=v;persist();listIdeas();
    });
    const sort=selector('sort','Сортировка',Object.entries(sorts),state.sort,v=>{state.sort=v;persist();listIdeas();});
    main.append(doc('Все 10 идей','Сравни, кто заплатит за пилот, как получить данные и за что продлевать подписку.'),
      div('filters',category,sort,compareLink()),count,grid);
    listIdeas();
  }

  function calculator(idea) {
    const e=idea.economics, motion=idea.id==='motion-by-code-factory';
    if(!e || ![e.monthly,e.variable,e.infra,e.clients30,e.clients100].every(Number.isFinite))return null;
    const input=id(el('input'),'accounts');
    input.type='number'; input.inputMode='numeric';input.min='0';input.max='100000';input.step='1';input.value=String(e.clients30);
    const output=id(div('calc-output'),'calculation');
    output.setAttribute('aria-live','polite');
    function update() {
      const n=input.valueAsNumber;
      const okay=Number.isInteger(n)&&n>=0&&n<=100000;
      input.setAttribute('aria-invalid',String(!okay));
      if(!okay){output.replaceChildren(p('Введи целое число от 0 до 100 000.','caution'));return;}
      const revenue=e.monthly*n, costs=e.infra+e.variable*n;
      const line=(t,v)=>div('between',span('',t),bold(money(v)));
      output.replaceChildren(line('Выручка за месяц',revenue),line('Инфраструктура и расходники',costs),
        line('Остаток до труда и налогов',revenue-costs));
    }
    function set(n) {
      input.value=String(Math.max(0,Math.min(100000,Math.trunc(n))));update();
    }
    input.addEventListener('input',update);update();
    const minus=button('−',()=>set((Number(input.value)||0)-1));
    minus.setAttribute('aria-label',motion?'Убрать один заказ':'Убрать одного клиента');
    const plus=button('+',()=>set((Number(input.value)||0)+1));
    plus.setAttribute('aria-label',motion?'Добавить один заказ':'Добавить одного клиента');
    const clients=el('label','',motion?'Заказы за месяц':'Платящих клиентов');clients.htmlFor='accounts';
    const target=n=>button(motion?'× '+n:n+' '+numberOf(n),()=>set(n),'soft');
    return div('calculator',div('row',icon('cal'),h3('Модель на месяц')),
      p('Цена: '+money(e.monthly)+(motion?' за пакет.':' с клиента.')+' Расходы: '+money(e.infra)+' на сервис и '+money(e.variable)+(motion?' на каждый заказ.':' на каждого клиента.'),'muted'),
      div('between',clients,div('counter',minus,input,plus)),
      div('row',target(1),target(e.clients30),target(e.clients100)),output,
      p('Разовая настройка не входит в расчёт. Проверь ставки и лимиты на своём объёме.','quiet'));
  }
  let returnTo='ideas';
  const returnLabels={ideas:'Все 10 идей',results:'Результаты',compare:'Сравнение'};
  function sheet(item) {
    const nav=div('between',link('#'+returnTo,returnLabels[returnTo],'text-link'),compareLink());
    const intro=div('sheet-intro',div('between',label(item.category),compareToggle(item)),
      el('h1','',item.name),p(item.tagline,'standfirst'));
    const section=(title,body,...extra)=>el('section','section',h2(title),p(body,'multiline'),...extra);
    const ads=el('section','section',h2('Два объявления для Авито'),
      p('Выбери один вариант и проверь условия категории перед размещением. Не публикуй оба как дубли.','muted'));
    for(const [i,ad] of item.avitoAds.entries()) {
      const price=money(ad.price);
      const text=[ad.title,price,ad.body,ad.cta].join('\n\n');
      const action=data(button([icon('copy'),'Скопировать объявление'],()=>copy(text,'Объявление скопировано'),'secondary'),'ad',i);
      ads.append(el('article','ad',div('between',label('Вариант '+(i+1)),bold(price)),h3(ad.title),p(ad.body,'multiline'),p(ad.cta),action));
    }
    const numbers=Object.entries(quiz.dimensions).map(([k,v])=>div('between',span('',v),bold(item.scores[k]+'/10')));
    const refs=(item.sources||[]).map(v=>link(v.url,v.title,'text-link'));
    const summary=div('sheet-side',label('Проверка спроса'),h2('Первый час'),p(item.firstStep,'multiline'),
      details('Оценки по 10 критериям',div('numbers',numbers)),
      refs.length?details('Источники и условия',div('sources',refs)):null);
    const body=div('sheet-body',section('Что болит',item.pain),section('Кто покупает',item.buyer),
      section('Прайс и экономика',item.pricing,calculator(item)),
      section('Превью за 2 часа',item.preview2h),section('MVP за 48 часов',item.mvp48h),
      section('Где можно застрять',item.risks),ads);
    const end=div('between end',link('#'+returnTo,returnLabels[returnTo],'button'),link('#compare','К сравнению','button secondary'));
    main.append(id(el('article','sheet',nav,intro,div('sheet-layout',summary,body),end),'sheet'));
  }

  function comparison() {
    const choose=(slot,key,caption)=>{
      const active=state.pair[slot]||'';
      const other=state.pair[1-slot];
      const choices=[['','Выбери идею'],...ideas.filter(i=>i.id!==other).map(i=>[i.id,i.name])];
      return selector(key,caption,choices,active,v=>{
        const draft=state.pair.slice();
        draft[slot]=v;state.pair=draft.filter(Boolean);
        if(slot===1 && !active && !other && v) state.pair=[v];
        persist();render(false);
        $('#'+key).focus({preventScroll:true});
      });
    };
    const a=byId(state.pair[0]),b=byId(state.pair[1]);
    const head=doc('Сравнение','Выбери два проекта. Оцени, что проще продать сейчас и что придётся поддерживать каждый месяц.');
    const selects=div('compare-select',choose(0,'compare-a','Первая идея'),choose(1,'compare-b','Вторая идея'));
    if(!a)selects.querySelector('#compare-b').disabled=true;
    main.append(head,selects);
    const actions=div('actions',link('#ideas','К списку идей','button'));
    if(a)actions.append(button('Очистить сравнение',()=>pairChange([]),'text-btn'));
    if(!a||!b) {
      main.append(div('empty',icon('pair'),h2(a?'Добавь вторую идею':'Начни с пары'),
        p(a?a.name:'Например, сопоставь архив цен и сверку прайсов.','muted'),
        button('Сравнить две идеи по прайсам',()=>pairChange([ideas[0].id,ideas[1].id]),'primary')),actions);
      return;
    }
    const pair=[a,b];
    const frame=id(div('comparison'),'comparison');
    const row=(heading,fn)=>el('section','compare-row',el('h2','minor',heading),div('two',pair.map((p,j)=>
      div('column',span('side-label',j===0?'A':'B'),fn(p)))));
    frame.append(div('two compare-names',pair.map((item,i)=>div('column',span('side-label',i===0?'A':'B'),h2(item.name),
      openLink(item,'Чертёж','text-link')))),
      row('Цена пилота',item=>bold(money(item.economics?.pilot??item.avitoAds[0].price))),
      row('Первые деньги: оценка скорости',item=>div('',bold(item.scores.fastCash+'/10'),p(item.firstStep))),
      row('Выручка и расходы',item=>p(item.pricing,'multiline')),
      row('Стек и первые 48 часов',item=>p(item.mvp48h,'multiline')),
      row('Что может сорвать запуск',item=>p(item.risks,'multiline')),
      row('Проверка за 2 часа',item=>p(item.preview2h,'multiline')));
    main.append(frame,actions);
  }
  const routes={home,quiz:ask,ideas:library,results,compare:comparison};
  const titles={home:'SaaS Picker',quiz:'Тест',ideas:'Все 10 идей',results:'Мой результат',compare:'Сравнение'};
  function render(move) {
    const hash=location.hash.slice(1);
    const selected=hash.startsWith('idea/')?byId(hash.slice(5)):null;
    const key=Object.hasOwn(routes,hash)?hash:'home';
    currentRoute=selected?'sheet':key;
    main.replaceChildren();
    if(selected) sheet(selected);
    else routes[key]();
    for(const n of document.querySelectorAll('nav a')) {
      if(n.hash==='#'+(selected?'ideas':key==='home'?'quiz':key))n.setAttribute('aria-current','page');
      else n.removeAttribute('aria-current');
    }
    document.title=(selected?selected.name:titles[key])+' · sssunder dev';
    syncHeader();
    if(move) {main.focus({preventScroll:true});window.scrollTo(0,0);}
  }
  $('.skip-link').addEventListener('click',e=>{e.preventDefault();main.focus({preventScroll:true});window.scrollTo(0,0);});
  window.addEventListener('hashchange',()=>render(true));
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(!a || !a.hash || a.getAttribute('href')!==a.hash || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey)return;
    if(a.hash===location.hash){e.preventDefault();render(true);}
  });
  render(false);
})();
