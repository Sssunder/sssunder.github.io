(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const main = $('#main');
  const days = window.DEVOPS_DATA;
  const extras = window.DEVOPS_EXTRAS;
  if (!Array.isArray(days) || days.length !== 30 || !extras || !extras.profileKit ||
      extras.cliRunbook?.length !== 100 || extras.linkedinPosts?.length !== 20 ||
      extras.interviewBank?.length !== 40 || days.some((d,i)=>d.day!==i+1 || d.flashcards?.length!==4)) {
    $('#warning').hidden = false;
    $('#warning').textContent = 'Не все файлы курса доступны. Проверь папку data рядом с index.html.';
    return;
  }
  const {linkedinPosts: posts, interviewBank: questions, cliRunbook: commands, profileKit: kit} = extras;
  const cards = days.flatMap(d => d.flashcards.map(c => ({...c,day:d.day,week:d.week,code:d.code})))
    .map((c,i) => ({...c,id:i}));
  const pad = n => String(n).padStart(2,'0');
  const plural = (n,one,two,many) => n%10===1 && n%100!==11 ? one :
    n%10>=2 && n%10<=4 && !(n%100>=12 && n%100<=14) ? two : many;
  const fmtDay = n => 'День ' + pad(n);
  const dateKey = date => [date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-');
  const today = () => dateKey(new Date());
  const byDay = n => days[n-1];
  const dayLink = d => '#day-'+d.day;
  const routes = ['roadmap','cards','cli','linkedin','interview'];
  const ns = 'http://www.w3.org/2000/svg';
  function svg(tag, attributes = {}) {
    const n=document.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(attributes)) n.setAttribute(k,String(v));
    return n;
  }
  function icon(id) {
    const n = svg('svg',{class:'icon','aria-hidden':true});
    n.append(svg('use',{href:'#i-'+id}));
    return n;
  }
  function el(tag,css='',...children) {
    const n=document.createElement(tag);
    if(css) n.className=css;
    n.append(...children.flat().filter(x=>x!=null && x!==false));
    return n;
  }
  const div=(css,...children)=>el('div',css,...children);
  const span=(css,...children)=>el('span',css,...children);
  const text=(s,css='')=>el('p',css,s);
  const title=(s)=>el('h2','',s);
  const tag=(s,css='')=>span('tag '+css,s);
  const label=(s)=>span('label',s);
  const setId=(n,id)=>{n.id=id;return n;};
  function button(s,fn,css='',ic='') {
    const b=el('button',css,ic&&icon(ic),s);
    b.type='button';
    b.addEventListener('click',fn);
    return b;
  }
  function link(href,s,css='') {
    const a=el('a',css,s);
    if(href.startsWith('#')) a.href=href;
    else {
      try {
        const u=new URL(href);
        if(u.protocol!=='https:' || u.username || u.password) return span(css,s);
        a.href=u.href; a.target='_blank'; a.rel='noopener noreferrer';
      } catch { return span(css,s); }
    }
    return a;
  }
  function checkbox(s,checked,onChange) {
    const field=el('input'); field.type='checkbox'; field.checked=checked;
    field.addEventListener('change',()=>onChange(field.checked));
    const box=el('label','check',field,span('',s));
    return {box,field};
  }
  function list(items,ordered=false) {
    return el(ordered?'ol':'ul','list',items.map(s=>el('li','',s)));
  }
  let toastId=0;
  function toast(msg,ms=2800) {
    const n=$('#toast'); clearTimeout(toastId);
    n.textContent=msg; n.hidden=false;
    toastId=window.setTimeout(()=>{n.hidden=true;},ms);
  }
  function manual(s) {
    const n=$('#manual-text'); n.value=s;
    if(!$('#manual-dialog').open) $('#manual-dialog').showModal();
    n.focus(); n.select();
  }
  $('#select-manual').onclick=()=>{$('#manual-text').focus();$('#manual-text').select();};
  async function copy(s) {
    try {
      await navigator.clipboard.writeText(s);
      toast('Скопировано'); return;
    } catch { /* Local files may lack Clipboard API permission. */ }
    const t=el('textarea','copybuffer'); t.value=s; t.readOnly=true;
    const prev=document.activeElement;
    document.body.append(t); t.focus({preventScroll:true}); t.select();
    let done=false;
    try {done=document.execCommand('copy');} catch { /* manual fallback below */ }
    t.remove(); prev?.focus({preventScroll:true});
    if(done) toast('Скопировано'); else manual(s);
  }
  function copyButton(s,caption='Копировать',kind='text') {
    const b=button(caption,()=>copy(s),'compact','copy');
    b.dataset.copy=kind;
    return b;
  }
  function code(s,desc='Команда') {
    const pre=el('pre','',el('code','',s));
    pre.tabIndex=0;
    return div('codeblock',div('codehead',span('',desc),copyButton(s,'Копировать','command')),pre);
  }
  function download(filename,value,type='text/markdown') {
    if(!('download' in document.createElement('a')) || !URL.createObjectURL) {manual(value);return;}
    let url;
    try {
      url=URL.createObjectURL(new Blob([value],{type:type+';charset=utf-8'}));
      const a=el('a'); a.href=url; a.download=filename; a.hidden=true;
      document.body.append(a); a.click(); a.remove();
      toast('Подготовлен файл '+filename);
    } catch {manual(value);}
    finally {if(url) window.setTimeout(()=>URL.revokeObjectURL(url),60000);}
  }

  // Local state is data only. Load and import use the same schema and bounds.
  const KEY='prodops30.v1', PREVIOUS=KEY+'.previous', RECOVERY=KEY+'.recovery', VERSION=1;
  const LIMIT=50000, MAX_BACKUP=12*1024*1024;
  const NOTE_HINT=d=>'# '+d.code+' · '+d.title+'\n\n'+d.notePrompts.map(q=>'## '+q+'\n\n').join('\n');
  const checks=['theory','lab','notes'];
  const initial=()=>({
    days:days.map(d=>({theory:false,lab:false,notes:false,note:NOTE_HINT(d)})),
    cards:cards.map(()=>({rank:0,due:0})),
    posts:posts.map(()=>false),
    interviews:questions.map(()=>0),
    activeDays:[], timer:{remaining:900,until:0}
  });
  const strictKeys=(o,keys)=>o && typeof o==='object' && !Array.isArray(o) &&
    Object.keys(o).length===keys.length && keys.every(k=>Object.prototype.hasOwnProperty.call(o,k));
  const uint=(n,max)=>Number.isSafeInteger(n) && n>=0 && n<=max;
  const validDate=s=>typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
  const arrayOf=(items,n,test)=>Array.isArray(items) && items.length===n && items.every(test);
  function parseBackup(value) {
    const obj=JSON.parse(value);
    const s=obj?.state;
    if(!strictKeys(obj,['app','version','savedAt','state']) || obj.app!=='prodops30' || obj.version!==VERSION ||
       typeof obj.savedAt!=='string' || !Number.isFinite(Date.parse(obj.savedAt)) ||
       !strictKeys(s,['days','cards','posts','interviews','activeDays','timer']) ||
       !arrayOf(s.days,30,d=>strictKeys(d,[...checks,'note']) && checks.every(k=>typeof d[k]==='boolean') &&
         typeof d.note==='string' && d.note.length<=LIMIT) ||
       !arrayOf(s.cards,120,c=>strictKeys(c,['rank','due']) && uint(c.rank,5) && uint(c.due,8640000000000000) &&
         (c.rank===0 || c.due>0)) ||
       !arrayOf(s.posts,20,p=>typeof p==='boolean') || !arrayOf(s.interviews,40,i=>uint(i,2)) ||
       !Array.isArray(s.activeDays) || s.activeDays.length>10000 ||
       !s.activeDays.every(validDate) || new Set(s.activeDays).size!==s.activeDays.length ||
       !strictKeys(s.timer,['remaining','until']) || !uint(s.timer.remaining,900) ||
       !uint(s.timer.until,Date.now()+901000)) throw Error('Invalid backup');
    return obj;
  }
  let state=initial(), known=null, changed=false, warningReason='', importCandidate=null, importBase=null;
  let damaged=false;
  function storageWarning(reason) {
    warningReason=reason;
    const w=$('#warning'); w.hidden=!reason;
    w.textContent=reason ? reason+' Экспортируй JSON перед закрытием.' : '';
  }
  function checkPrevious() {
    try {
      $('#restore-previous').hidden=!localStorage.getItem(PREVIOUS);
      $('#recover-raw').hidden=!damaged && !localStorage.getItem(RECOVERY);
    }
    catch {$('#restore-previous').hidden=true;$('#recover-raw').hidden=true;}
  }
  try {
    known=localStorage.getItem(KEY);
    if(known!==null) state=parseBackup(known).state;
  } catch {
    damaged=known!==null;
    storageWarning(known===null?'Браузер блокирует сохранение. Сейчас данные только в памяти.':
      'Сохранение не распознано. Старые данные не меняю, новые пока только в памяти.');
  }
  checkPrevious();
  $('#recover-raw').onclick=()=>{
    try {
      const raw=damaged?known:localStorage.getItem(RECOVERY);
      if(raw===null) throw Error();
      download('devops30_recovery_'+today()+'.json',raw,'application/json');
    } catch {toast('Старая копия недоступна.');}
  };
  function snapshot() {
    return JSON.stringify({app:'prodops30',version:VERSION,savedAt:new Date().toISOString(),state});
  }
  function activeDay() {
    const day=today();
    if(!state.activeDays.includes(day)) {
      state.activeDays.push(day); state.activeDays.sort();
      state.activeDays=state.activeDays.slice(-10000);
    }
  }
  function countSteps(d) {return checks.reduce((n,k)=>n+Number(d[k]),0);}
  function closed(s=state) {return s.days.filter(d=>countSteps(d)===3).length;}
  function streak() {
    let n=0; const cursor=new Date(), set=new Set(state.activeDays);
    if(!set.has(dateKey(cursor))) cursor.setDate(cursor.getDate()-1);
    while(set.has(dateKey(cursor))) {n++; cursor.setDate(cursor.getDate()-1);}
    return n;
  }
  function updateHeader() {
    const n=closed(); $('#total').textContent=n+'/30'; $('#overall').value=n;
    const st=streak();
    $('#streak').textContent=st+' '+plural(st,'день','дня','дней');
  }
  // Cloud sync (Cloudflare Worker + KV) with server-side password gate
  const CLOUD_URL='https://devops-30-sync.kotenevp03.workers.dev';
  const PASS_KEY='prodops30.pass';
  let cloudPass='', syncTimer=0, cloudBusy=false, isUnlocked=false;
  const isHttp=location.protocol==='http:' || location.protocol==='https:';
  function setCloudUi(mode,txt) {
    const b=$('#cloud-btn'), l=$('#cloud-label');
    if(!b || !l) return;
    b.className=mode||'';
    l.textContent=txt;
  }
  async function cloudReq(path,method='GET',pass=cloudPass,body=null) {
    const hdrs={'X-Sync-Pass':pass};
    if(body!==null) hdrs['Content-Type']='application/json';
    const res=await fetch(CLOUD_URL+path,{method,headers:hdrs,body,cache:'no-store'});
    return res;
  }
  async function pushCloud() {
    if(!isHttp || !cloudPass || cloudBusy) return;
    cloudBusy=true;
    setCloudUi('syncing','Синхр...');
    try {
      const payload=snapshot();
      const res=await cloudReq('/state','PUT',cloudPass,payload);
      if(res.status===401) {
        lockGate('Сессия сброшена. Введи пароль заново.');
        return;
      }
      if(!res.ok) throw Error('HTTP '+res.status);
      setCloudUi('ok','Облако OK');
      if($('#note-status')) $('#note-status').textContent='Сохранено в облаке';
    } catch {
      setCloudUi('err','Офлайн');
      if($('#note-status')) $('#note-status').textContent='Сохранено локально (нет сети)';
    } finally {
      cloudBusy=false;
    }
  }
  function scheduleCloudSync() {
    if(!isHttp || !cloudPass) return;
    clearTimeout(syncTimer);
    setCloudUi('syncing','Сохраняю...');
    syncTimer=window.setTimeout(()=>pushCloud(),1000);
  }
  async function pullCloud() {
    if(!isHttp || !cloudPass) return true;
    setCloudUi('syncing','Загрузка...');
    try {
      const res=await cloudReq('/state','GET',cloudPass);
      if(res.status===401) return false;
      if(!res.ok) throw Error('HTTP '+res.status);
      const raw=await res.text();
      const parsed=JSON.parse(raw);
      if(parsed && parsed.empty) {
        setCloudUi('ok','Облако OK');
        // Push local state if user already has progress
        if(known) scheduleCloudSync();
        return true;
      }
      const remote=parseBackup(raw);
      let localTime=0;
      try { if(known) localTime=Date.parse(JSON.parse(known).savedAt)||0; } catch {}
      const remoteTime=Date.parse(remote.savedAt)||0;
      if(remoteTime>=localTime || !known) {
        state=remote.state;
        try { localStorage.setItem(KEY,raw); known=raw; changed=false; } catch {}
        updateHeader(); render();
      } else {
        scheduleCloudSync();
      }
      setCloudUi('ok','Облако OK');
      return true;
    } catch {
      setCloudUi('err','Офлайн');
      return true;
    }
  }
  function lockGate(errMsg='') {
    isUnlocked=false; cloudPass='';
    try { localStorage.removeItem(PASS_KEY); } catch {}
    document.body.classList.add('locked');
    const g=$('#auth-gate'), e=$('#auth-error'), inp=$('#auth-input');
    if(g) g.hidden=false;
    if(e) { e.textContent=errMsg; e.hidden=!errMsg; }
    if(inp) { inp.value=''; inp.focus(); }
  }
  function unlockGate() {
    isUnlocked=true;
    document.body.classList.remove('locked');
    const g=$('#auth-gate');
    if(g) g.hidden=true;
  }
  function initAuth() {
    const form=$('#auth-form'), inp=$('#auth-input'), err=$('#auth-error'), sub=$('#auth-submit'), cbtn=$('#cloud-btn');
    if(cbtn) {
      cbtn.onclick=()=>{
        if(!isHttp) { toast('Локальный файл: облако работает на сайте'); return; }
        if(confirm('Выйти и заблокировать доступ паролем на этом устройстве? (Нажми Отмена, чтобы просто синхронизировать сейчас)')) {
          lockGate();
        } else {
          pushCloud().then(()=>toast('Синхронизировано с облаком'));
        }
      };
    }
    if(!isHttp) {
      unlockGate();
      setCloudUi('','Локально');
      return;
    }
    if(form) {
      form.onsubmit=async ev=>{
        ev.preventDefault();
        const val=(inp?.value||'').trim();
        if(!val) return;
        if(sub) { sub.disabled=true; sub.textContent='Проверяю...'; }
        if(err) err.hidden=true;
        try {
          const res=await cloudReq('/auth','POST',val);
          if(res.status===401) {
            if(err) { err.textContent='Неверный пароль'; err.hidden=false; }
            if(inp) { inp.select(); inp.focus(); }
            return;
          }
          if(!res.ok) throw Error('HTTP '+res.status);
          cloudPass=val;
          try { localStorage.setItem(PASS_KEY,val); } catch {}
          unlockGate();
          await pullCloud();
          toast('Вход выполнен, облако подключено');
        } catch {
          if(err) { err.textContent='Нет связи с сервером синхронизации. Проверь сеть.'; err.hidden=false; }
        } finally {
          if(sub) { sub.disabled=false; sub.textContent='Войти'; }
        }
      };
    }
    let saved='';
    try { saved=localStorage.getItem(PASS_KEY)||''; } catch {}
    if(saved) {
      cloudPass=saved;
      unlockGate();
      pullCloud().then(ok=>{
        if(!ok) lockGate('Пароль изменился. Войди снова.');
      });
    } else {
      lockGate();
    }
  }

  function persist(practice=true) {
    if(practice) activeDay();
    updateHeader(); changed=true;
    if(!warningReason) {
      try {
        if(localStorage.getItem(KEY)!==known) throw Error('conflict');
        const next=snapshot(); localStorage.setItem(KEY,next); known=next; changed=false;
      } catch (e) {
        storageWarning(e.message==='conflict'?'Изменения в другой вкладке. Здесь правки только в памяти.':
          'Не удалось сохранить в браузере. Правки остались в памяти.');
      }
    }
    if($('#note-status')) $('#note-status').textContent=changed?'Только в памяти. Скачай заметку.':'Сохранено в браузере';
    if(!changed && isUnlocked) scheduleCloudSync();
  }
  window.addEventListener('storage',e=>{
    if((e.key===KEY || e.key===null) && e.newValue!==known) {
      storageWarning('В другой вкладке данные изменились. Сохрани свою копию и обнови страницу.');
      if($('#note-status')) $('#note-status').textContent='Копия устарела. Скачай заметку.';
    }
  });
  window.addEventListener('beforeunload',event=>{
    if(changed) {event.preventDefault();event.returnValue=true;}
  });
  function exportJson() {
    const suffix=new Date().toISOString().replaceAll(':','').replace(/\..*$/,'');
    download('devops30_'+suffix+'.json',snapshot(),'application/json');
  }
  $('#export-json').onclick=exportJson;
  $('#save-first').onclick=exportJson;
  $('#manual-backup').onclick=()=>manual(snapshot());
  $('#all-md').onclick=()=>{
    const s=state.days.map((d,i)=>{
      const heading='# '+days[i].code+' · '+days[i].title;
      return d.note.startsWith(heading)?d.note:heading+'\n\n'+d.note;
    }).join('\n\n***\n\n');
    download('DevOps30_'+today()+'.md','# Prod Ops Lab · '+today()+'\n\n'+s+'\n');
  };
  $('#import-button').onclick=()=>$('#import-json').click();
  function previewBackup(raw) {
    const backup=parseBackup(raw), next=backup.state;
    const notes=next.days.filter((d,i)=>d.note!==NOTE_HINT(days[i])).length;
    $('#import-info').textContent=new Date(backup.savedAt).toLocaleString('ru-RU')+
      '. Закрыто: '+closed(next)+'/30. Изменено заметок: '+notes+'. Отмечено публикаций: '+next.posts.filter(Boolean).length+'.';
    $('#import-warning').textContent='Файл полностью заменит данные на этом устройстве. Слияния нет. Сначала скачай текущую копию.';
    importCandidate=next; importBase=known; $('#import-dialog').showModal();
  }
  $('#import-json').onchange=async e=>{
    const f=e.target.files[0]; e.target.value=''; if(!f) return;
    try {
      if(f.size>MAX_BACKUP) throw Error('size');
      previewBackup(await f.text());
    } catch {toast('Не удалось прочитать файл курса. Нужен валидный JSON версии 1 до 12 МБ. Данные не изменены.',6500);}
  };
  $('#restore-previous').onclick=()=>{
    try {previewBackup(localStorage.getItem(PREVIOUS));}
    catch {toast('Предыдущая копия недоступна. Текущие данные сохранены.');}
  };
  $('#import-dialog').addEventListener('close',()=>{importCandidate=null;});
  $('#import-confirm').onclick=()=>{
    if(!importCandidate) return;
    const old=snapshot();
    try {
      if(localStorage.getItem(KEY)!==importBase || importBase!==known) throw Error('conflict');
      if(damaged) {
        const previous=localStorage.getItem(RECOVERY);
        if(previous!==null && previous!==known) throw Error('recovery');
        localStorage.setItem(RECOVERY,known);
      }
      localStorage.setItem(PREVIOUS,old);
      const next=JSON.stringify({app:'prodops30',version:VERSION,savedAt:new Date().toISOString(),state:importCandidate});
      localStorage.setItem(KEY,next); known=next;
      state=importCandidate; changed=false; damaged=false; storageWarning('');
      $('#import-dialog').close(); checkPrevious(); updateHeader(); tick(); render();
      toast('Прогресс восстановлен. Внизу страницы осталась предыдущая копия.',5000);
    } catch(e) {
      $('#import-warning').textContent=e.message==='recovery'?
        'В браузере уже есть другая повреждённая копия. Сохрани файлы и импортируй их в другом профиле браузера.':
        e.message==='conflict'?
        'Другая вкладка изменила данные. Скачай свою копию, обнови страницу и повтори.':
        'Импорт отменён. Нужна запись в хранилище и место для двух копий. Сохрани текущий JSON и открой курс в обычном окне.';
    }
  };

  // Count wall time even when browser throttles a background tab.
  let audio, lastRun=null, lastDay=today();
  function armAudio() {
    try {
      if(!audio) audio=new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==='suspended') audio.resume().catch(()=>{});
    } catch { /* The visual timer also works without sound. */ }
  }
  function chime() {
    if(!audio || audio.state!=='running') return;
    try {
      [528,704].forEach((frequency,i)=>{
        const o=audio.createOscillator(), gain=audio.createGain(), start=audio.currentTime+i*.14;
        o.frequency.value=frequency;
        gain.gain.setValueAtTime(.0001,start);
        gain.gain.exponentialRampToValueAtTime(.055,start+.02);
        gain.gain.exponentialRampToValueAtTime(.0001,start+.38);
        o.connect(gain);gain.connect(audio.destination);o.start(start);o.stop(start+.4);
      });
    } catch { /* Silent fallback. */ }
  }
  function remaining() {
    return state.timer.until? Math.max(0,Math.ceil((state.timer.until-Date.now())/1000)):state.timer.remaining;
  }
  function tick() {
    const n=remaining();
    if(state.timer.until && !n) {
      state.timer={remaining:0,until:0}; persist(false);
      toast('15 минут прошли. Запиши одну проверку по памяти.',7000);chime();
    }
    const display=pad(Math.floor(n/60))+':'+pad(n%60);
    if($('#clock').textContent!==display) $('#clock').textContent=display;
    const run=!!state.timer.until;
    if(lastRun!==run) {
      lastRun=run;
      const start=$('#timer-start');
      start.title=run?'Пауза':'Запустить таймер';
      start.setAttribute('aria-label',start.title);
      start.replaceChildren(icon(run?'pause':'play'));
      $('.timer').classList.toggle('running',run);
    }
    if(today()!==lastDay) {lastDay=today();updateHeader();}
    if($('#deck-wait') && Number($('#deck-wait').dataset.until)<=Date.now()) paintDeck();
  }
  $('#timer-start').onclick=()=>{
    if(state.timer.until) state.timer={remaining:remaining(),until:0};
    else {
      armAudio();
      const n=state.timer.remaining||900;
      state.timer={remaining:n,until:Date.now()+n*1000};
    }
    persist(false); tick();
  };
  $('#timer-reset').onclick=()=>{state.timer={remaining:900,until:0};persist(false);tick();};
  document.addEventListener('visibilitychange',tick);
  const rearm=()=>{if(state.timer.until && !audio) armAudio();};
  document.addEventListener('pointerdown',rearm,{once:true});
  document.addEventListener('keydown',rearm,{once:true});

  // The illuminated nodes are actual exercise progress, not simulated telemetry.
  function network(current) {
    const box=div('network');
    const chart=svg('svg',{viewBox:'0 0 450 226','aria-hidden':'true'});
    const defs=svg('defs'), pattern=svg('pattern',{id:'rack-grid',width:24,height:12,patternUnits:'userSpaceOnUse'});
    pattern.append(svg('path',{d:'M0 6 12 0 24 6 12 12Z',fill:'none',stroke:'#2d463e','stroke-width':.45}));
    const grad=svg('linearGradient',{id:'panel',x1:'0%',x2:'90%',y1:'0%',y2:'100%'});
    for(const [offset,color] of [['0%','#3a544f'],['55%','#192d2e'],['100%','#112225']])
      grad.append(svg('stop',{offset,'stop-color':color}));
    defs.append(pattern,grad);chart.append(defs);
    chart.append(svg('rect',{width:450,height:226,fill:'url(#rack-grid)',opacity:.68}));
    for(let i=0;i<4;i++) {
      const row=days.filter(d=>d.week===i+1), selected=current.week===i+1, y=131-35*i, x=95+i*15;
      const g=svg('g',{transform:`translate(${x} ${y})`});
      const c=selected?'#99f6b6':'#5e8982';
      g.append(svg('path',{d:'M0 25 80 -14 247 26 166 67Z',fill:'url(#panel)',stroke:c,'stroke-width':1.2}));
      g.append(svg('path',{d:'M0 25 166 67 166 91 0 49Z',fill:selected?'#193832':'#122328',stroke:c}));
      g.append(svg('path',{d:'M166 67 247 26 247 50 166 91Z',fill:'#0c151c',stroke:c}));
      for(let j=0;j<7;j++)
        g.append(svg('path',{d:`M${183+j*8} ${65-j*4}v13`,stroke:'#41615c','stroke-width':3}));
      row.forEach((d,j)=>{
        const on=countSteps(state.days[d.day-1])===3, now=current.day===d.day;
        const light=on?'#63dcc2':now?'#c2ff76':'#435b59';
        const k=17+j*15;
        g.append(svg('circle',{cx:k,cy:37+k/4,r:now?4.7:3.3,fill:light}));
        if(now) g.append(svg('circle',{cx:k,cy:37+k/4,r:8,stroke:light,fill:'none',class:'pulse'}));
      });
      const line=svg('path',{d:'M0 38h-25l-13 -13h-37',fill:'none',stroke:c});
      const t=svg('text',{x:-74,y:19,fill:selected?'#c2ff76':'#b4cecb','font-size':14,'font-family':'monospace'});
      t.textContent='W0'+(i+1);
      g.append(line,t);
      if(selected) {
        const t2=svg('text',{x:258,y:23,fill:'#c2ff76','font-size':14,'font-family':'monospace'});
        t2.textContent=current.code;g.append(t2);
      }
      chart.append(g);
    }
    box.append(chart);
    return box;
  }
  const themes=['Linux и сеть','Docker, базы и CI','Облако и SRE','Kubernetes и проект'];
  const filterWeeks=[0,1,2,3,4].map(i=>[i,i?'Неделя '+i:'Все недели']);
  const group=(arr,key)=>[...new Set(arr.map(x=>x[key]))];
  const pills=(options,selected,change,name)=>{
    const line=div('pills');
    line.setAttribute('role','group');line.setAttribute('aria-label',name);
    for(const [value,caption] of options) {
      const b=button(caption,()=>{
        [...line.children].forEach(c=>c.setAttribute('aria-pressed',String(c===b)));
        change(value);
      },'pill');
      b.dataset.value=value;
      b.setAttribute('aria-pressed',String(selected===value));
      line.append(b);
    }
    return line;
  };
  function choice(name,options,value,fn,id) {
    const input=setId(el('select'),id);
    for(const [v,s] of options) {
      const o=el('option','',s);o.value=v;input.append(o);
    }
    input.value=String(value);input.onchange=()=>fn(input.value);
    return el('label','select',span('sr',name),input,icon('open'));
  }
  function heading(kicker,name,desc) {
    return div('section-intro',label(kicker),el('h1','',name),text(desc,'muted'));
  }
  function status(d) {
    const n=countSteps(state.days[d.day-1]);
    return span('status step'+n,n===3?icon('check'):null,n===3?'Закрыт':n?'В работе':'Не начат');
  }
  const severity=d=>tag(d.severity,d.severity.toLowerCase());
  let roadmapWeek=0;
  function roadmap() {
    const current=days.find(d=>countSteps(state.days[d.day-1])<3)||days[29];
    const complete=closed()===30;
    const open=link(dayLink(current),complete?'Открыть экзамен':countSteps(state.days[current.day-1])?'Продолжить разбор':'Открыть тикет','button primary');
    const intro=div('hero-body',
      div('row',label(complete?'Маршрут пройден':'Следующий тикет'),tag(current.code),severity(current)),
      el('h1','',current.title),
      div('row subtle',icon('clock'),current.duration,span('sep','/'),fmtDay(current.day),span('sep','/'),themes[current.week-1]),
      div('actions',open,link('#cards','Повторить карточки','button ghost')));
    main.append(div('hero',intro,network(current)));
    const grid=div('roadmap-grid');
    function showDays() {
      const filtered=days.filter(d=>!roadmapWeek || d.week===roadmapWeek);
      grid.replaceChildren();
      for(const d of filtered) {
        const a=link(dayLink(d),'','day-card');
        a.dataset.day=d.day;
        if(current.day===d.day&&!complete) a.classList.add('current');
        const done=countSteps(state.days[d.day-1]);
        a.append(div('row',label(d.code),severity(d),span('filler'),span('micro',fmtDay(d.day))),
          el('h3','',d.title),
          div('row end',status(d),span('filler'),span('subtle',d.duration)),
          div('steps',checks.map(check=>span(state.days[d.day-1][check]?'yes':''))));
        if(done===3) a.classList.add('done');
        grid.append(a);
      }
    }
    const filters=pills(filterWeeks,roadmapWeek,n=>{roadmapWeek=n;showDays();},'Неделя курса');
    main.append(div('between roadmap-head',title('30 дней прода'),filters),
      text('Учебные инциденты на основе типовых сбоев. Выполняй команды только на своём стенде.','muted roadmap-tip'),grid);
    showDays();
  }

  function ticket(d) {
    const info=state.days[d.day-1];
    const article=el('article','reader');
    const top=div('crumbs',link('#roadmap','Все тикеты','crumb'),span('sep','/'),span('',fmtDay(d.day)),span('sep','/'),span('',themes[d.week-1]));
    const header=div('ticket-title',div('row',label(d.code),severity(d),icon('clock'),span('subtle',d.duration)),el('h1','',d.title));
    const side=el('aside','reader-side'), badges=div('row',status(d));
    const progressTitle=el('h2','minor','Мой прогресс');
    const controls=div('panel controls',progressTitle,badges);
    const checkLabels={theory:'Теория',lab:'Лаба пройдена',notes:'Конспект написан'};
    for(const k of checks) {
      const {box,field}=checkbox(checkLabels[k],info[k],c=>{
        info[k]=c;persist();
        badges.replaceChildren(status(d));
        if(countSteps(info)===3) toast(d.code+' закрыт. Проверь себя на карточках.');
      });
      field.dataset.check=k;controls.append(box);
    }
    const jumps=div('toc');
    const jump=(n,name)=>{
      const b=button(name,()=>{
        n.focus({preventScroll:true});n.scrollIntoView({block:'start'});
      },'plain');
      jumps.append(b);
    };
    const part=(name,index)=>{
      const n=el('section','reader-part'), h=title(name);
      h.tabIndex=-1;
      n.append(h);article.append(n);jump(h,index||name);return n;
    };
    const recall=link('#cards','Карточки дня','button');
    recall.addEventListener('click',()=>{cardWeek=d.week;cardDay=d.day;dueOnly=false;currentCard=null;});
    controls.append(recall);
    side.append(controls,jumps);
    const signal=div('signal',div('alert '+d.severity.toLowerCase(),div('row',icon('wave'),label('Учебный сигнал')),text(d.alert,'mono')),
      text('Только свой локальный стенд. Проверь контекст и пути до запуска. Сигналы вымышлены, команды настоящие.','safety'));
    const diagram=el('pre','diagram',el('code','',d.diagram));diagram.tabIndex=0;
    const model=part('Как это работает','Разбор');
    model.append(text(d.mentalModel[0]),diagram,...d.mentalModel.slice(1).map(s=>text(s)));
    const tools=part('Команды для разбора','Команды');
    tools.append(...d.commands.map(c=>code(c.cmd,c.desc)));
    const lab=part('Практика на стенде','Практика');
    lab.append(text(d.lab.setup,'setup'));
    if(d.day>=15) {
      const file=d.day<28?'labs/week34.py':'capstone/README.md';
      const asset=el('a','button compact',icon('down'),'Скачать '+file.split('/').pop());
      asset.href=file;asset.download=file.split('/').pop();
      const tip=d.day<28?'В архиве этот файл уже есть. Если у тебя только страница, сохрани его в папку labs.':
        'Для проекта нужна вся папка capstone из архива. Отдельная инструкция не содержит код проекта.';
      lab.append(div('asset',asset,text(tip,'subtle')));
    }
    const steps=el('ol','lab-steps');
    for(const [i,s] of d.lab.steps.entries()) {
      const p=s.indexOf('\n'), lead=p<0?s:s.slice(0,p);
      const li=el('li','',text(lead));
      if(p>=0 && s.slice(p+1).trim()) li.append(code(s.slice(p+1),'Шаг '+(i+1)));
      steps.append(li);
    }
    lab.append(steps,code(d.lab.verifyCmd,'Проверка'),div('pass',label('Признак успеха'),text(d.lab.expectedPass)));
    part('Как не допустить повторения','Профилактика').append(list(d.prevent));
    part('За 30 секунд на собеседовании','Ответ на собесе').append(list(d.interviewPitch));
    const pointers=part('Видео и документация','Источники');
    pointers.append(text('Скопируй запрос в поиск YouTube. Ссылки открывают официальную документацию.','muted'));
    for(const v of d.videoPointers) {
      pointers.append(div('source',el('strong','',v.channel),text(v.query,'mono'),
        div('actions',copyButton(v.query,'Копировать запрос','query'),link(v.url,'Документация','crumb'))));
    }
    const notes=part('Конспект Markdown','Конспект');
    const area=setId(el('textarea'),'note');area.value=info.note;area.maxLength=LIMIT;
    area.setAttribute('aria-label','Конспект '+d.code);area.spellcheck=false;
    const saveStatus=setId(span('subtle',warningReason?'Только в памяти':'Автосохранение в этом браузере'),'note-status');
    const counter=span('micro',area.value.length+' / '+LIMIT);
    area.addEventListener('input',()=>{
      info.note=area.value;counter.textContent=info.note.length+' / '+LIMIT;
      persist();
    });
    const returnPrompts=button('Вернуть вопросы',()=>{
      const missing=d.notePrompts.filter(q=>!area.value.includes(q));
      if(!missing.length) {toast('Вопросы уже в конспекте.');return;}
      const next=[area.value,...missing.map(q=>'## '+q+'\n')].join('\n\n');
      if(next.length>LIMIT) {toast('Для вопросов не хватает места. Скачай заметку и сократи текст.');return;}
      area.value=next;area.dispatchEvent(new Event('input'));
      area.focus();area.setSelectionRange(next.length,next.length);
      toast('Недостающие вопросы добавлены. Текст сохранён.');
    },'plain');
    notes.append(text('Ответь по памяти, потом сверь с проверкой выше. Вопросы можно заменить своим текстом.','muted'),
      area,div('between',saveStatus,counter),
      div('actions',setId(button('Скачать заметку .md',()=>download(d.code+'.md',info.note),'primary','down'),'note-md'),
        button('Копировать',()=>copy(info.note),'','copy'),returnPrompts));
    const foot=div('between ticket-foot');
    if(d.day>1) foot.append(link(dayLink(byDay(d.day-1)),'Предыдущий: '+byDay(d.day-1).code,'button'));
    else foot.append(link('#roadmap','Все тикеты','button'));
    if(d.day<30) foot.append(link(dayLink(byDay(d.day+1)),'Дальше: '+byDay(d.day+1).code,'button primary'));
    else foot.append(link('#interview','Проверить себя','button primary'));
    article.append(foot);
    main.append(top,header,div('workspace',signal,side,article));
  }


  // A new card is not an overdue card. A failed one returns in five minutes.
  let cardWeek=0,cardDay=0,dueOnly=false,currentCard=null,flipped=false;
  const intervals=[5*60,86400,259200,604800,1209600,2592000];
  const nextTime=ms=>new Date(ms).toLocaleString('ru-RU',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
  function recallPage() {
    main.append(heading('Проверка памяти','Карточки','Сначала ответь вслух. После «Знаю» интервалы растут: 1, 3, 7, 14 и 30 дней. Сложная карточка вернётся через 5 минут.'));
    const dayField=div('select-host');
    function makeSelect() {
      const options=[[0,'Все дни'],...days.filter(d=>!cardWeek || d.week===cardWeek).map(d=>[d.day,fmtDay(d.day)+' · '+d.code])];
      dayField.replaceChildren(choice('День курса',options,cardDay,val=>{cardDay=Number(val);currentCard=null;paintDeck();},'card-day'));
    }
    const filters=pills(filterWeeks,cardWeek,n=>{cardWeek=n;cardDay=0;currentCard=null;makeSelect();paintDeck();},'Неделя карточек');
    makeSelect();
    const due=checkbox('Только на повтор',dueOnly,c=>{dueOnly=c;currentCard=null;paintDeck();});
    due.field.id='due-only';
    main.append(div('filter-grid',filters,dayField,due.box),setId(div('deck'),'deck'));
    paintDeck();
  }
  function paintDeck(moveFocus=false) {
    const deck=$('#deck'); if(!deck) return;
    const time=Date.now();
    const pool=cards.filter(c=>(!cardWeek||cardWeek===c.week) && (!cardDay||cardDay===c.day));
    const stats=c=>state.cards[c.id];
    const due=pool.filter(c=>stats(c).due>0 && stats(c).due<=time).sort((a,b)=>stats(a).due-stats(b).due);
    const fresh=pool.filter(c=>stats(c).due===0);
    const knownN=pool.filter(c=>stats(c).rank>0).length;
    const queue=dueOnly?due:[...due,...fresh];
    const next=pool.filter(c=>stats(c).due>time).sort((a,b)=>stats(a).due-stats(b).due)[0];
    const report=div('deck-metrics',span('',label('Знаю'),el('strong','',knownN+'/'+pool.length)),
      span('',label('На повтор'),el('strong','',String(due.length))),span('',label('Новые'),el('strong','',String(fresh.length))));
    deck.replaceChildren(report);
    if(!queue.length) {
      const empty=setId(div('panel empty',title(dueOnly?'Нет карточек к повторению':'Очередь на сейчас пройдена'),
        text(next?'Следующий повтор: '+nextTime(stats(next).due)+'.':'Возвращайся после первой оценки.','muted')),'deck-wait');
      empty.dataset.until=next?stats(next).due:Infinity;
      if(dueOnly) empty.append(button('Все карточки',()=>$('#due-only').click(),'primary'));
      else if(next) empty.append(button('Повторить заранее',()=>{
        currentCard=next.id;
        present(next,false,true);
      },'primary'));
      deck.append(empty);
      return;
    }
    const c=queue.find(c=>c.id===currentCard)||queue[0];
    present(c,moveFocus,false);
    function present(c,focus,early) {
      currentCard=c.id;flipped=false;
      const rank=stats(c).rank;
      const face=div('face',label('Вопрос'),el('h2','',c.q));
      const flip=setId(button('Показать ответ',()=>toggle(true),'primary','cards'),'flip');
      const know=setId(button('Знаю',()=>mark(true),'primary','check'),'know');
      const again=setId(button('Повторить позже',()=>mark(false),'','reset'),'again');
      const evaluation=div('actions',again,know);
      const answer=div('answer',label('Ответ'),text(c.a));
      const tip=text('Повтор через 5 мин или через '+intervals[Math.min(5,rank+1)]/86400+' дн.','subtle');
      const skip=button('Другая карточка',()=>{
        currentCard=queue[(queue.indexOf(c)+1)%queue.length].id;
        paintDeck(true);
      },'plain');
      if(early || queue.length<2) skip.hidden=true;
      const board=div('panel flashcard',div('between',link(dayLink(byDay(c.day)),c.code+' · '+fmtDay(c.day),'crumb'),
        tag(early?'Раньше срока':stats(c).due?'Повтор':'Новая')),face,answer,
        div('flash-actions',flip,evaluation,skip),tip);
      deck.replaceChildren(report,board);
      flip.setAttribute('aria-expanded','false');
      answer.hidden=true; evaluation.hidden=true; tip.hidden=true;
      if(focus) flip.focus({preventScroll:true});
      function toggle(on) {
        flipped=on;flip.setAttribute('aria-expanded',String(on));
        board.classList.toggle('revealed',on);
        answer.hidden=!on;evaluation.hidden=!on;tip.hidden=!on;flip.hidden=on;
        if(on) again.focus({preventScroll:true});
      }
      function mark(good) {
        if(!flipped) return;
        const level=good?Math.min(5,rank+1):0;
        state.cards[c.id]={rank:level,due:Date.now()+intervals[level]*1000};
        currentCard=null;persist();paintDeck(true);
        toast('Следующий показ: '+nextTime(state.cards[c.id].due));
      }
    }
  }

  let cliCategory='',search='';
  const normalize=s=>s.toLocaleLowerCase('ru').replaceAll('ё','е');
  function cliPage() {
    main.append(heading('100 команд','Runbook CLI','Ищи по симптому и флагу. Проверь контекст, имя ресурса и права перед запуском. Команды здесь не выполняются.'));
    const input=setId(el('input'),'cli-search');input.type='search';input.autocomplete='off';
    input.placeholder='Например: inode, 502, docker logs';
    input.setAttribute('aria-label','Поиск команд');input.value=search;
    const results=div('cli-grid'), total=text('','muted');total.setAttribute('aria-live','polite');
    function filter() {
      const parts=normalize(search.trim()).split(/\s+/);
      const selected=commands.filter(c=>{
        const line=normalize([c.title,c.cmd,c.prodCase,c.cat].join(' '));
        return (!cliCategory||cliCategory===c.cat) && parts.every(s=>line.includes(s));
      });
      total.textContent='Найдено: '+selected.length+' из '+commands.length;
      results.replaceChildren(...selected.map(c=>{
        const box=el('article','panel cli-row',div('row',label(c.cat)),el('h2','minor',c.title),text(c.prodCase,'muted'),code(c.cmd));
        box.dataset.cli=c.id;return box;
      }));
      if(!selected.length) results.append(div('panel empty',title('Ничего не найдено'),button('Сбросить поиск',()=>{
        cliCategory='';search='';render();$('#cli-search').focus();
      })));
    }
    input.oninput=()=>{search=input.value;filter();};
    const options=[['','Все команды'],...group(commands,'cat').map(s=>[s,s])];
    main.append(div('search',icon('find'),input),pills(options,cliCategory,c=>{cliCategory=c;filter();},'Категории команд'),total,results);
    filter();
  }
  let postWeek=0;
  function linkedinPage() {
    main.append(heading('Контент на четыре недели','LinkedIn на месяц',
      'Пять постов в неделю. Сначала пройди практику и сверь каждое утверждение с результатом. Приложи только обезличенный снимок. Кнопки копируют текст, публикация вручную.'));
    const profile=el('details','panel profile',el('summary','',icon('post'),'Оформление профиля',icon('open')),
      el('h3','','Headline'),kit.headlines.map(s=>div('profile-line',text(s),copyButton(s))),
      el('h3','','About'),text(kit.about,'longtext'),copyButton(kit.about),
      el('h3','','Featured'),list(kit.featured.map(f=>link(f.url,f.title,'crumb')),true),
      el('h3','','15 минут в день'),list(kit.routine,true));
    const counter=el('strong','subtle');
    const sync=()=>{counter.textContent='Опубликовано: '+state.posts.filter(Boolean).length+'/20';};
    const rows=div('posts');
    function buildPosts() {
      const selected=posts.filter(p=>!postWeek||postWeek===p.week);
      rows.replaceChildren();
      for(const [idx,p] of selected.entries()) {
        const d=days.find(d=>d.code===p.linkedTicket);
        const box=el('article','panel post');box.dataset.num=p.num;
        const status=checkbox('Опубликовано',state.posts[p.num-1],on=>{
          state.posts[p.num-1]=on;box.classList.toggle('posted',on);persist();sync();
        });
        status.field.dataset.posted=p.num;
        box.classList.toggle('posted',state.posts[p.num-1]);
        const header=div('between',div('row',label('Пост '+pad(p.num)),span('subtle','Неделя '+p.week+' · '+p.dayLabel),link(dayLink(d),d.code,'crumb')),status.box);
        const summary=el('summary','',el('h2','minor',p.post.split('\n')[0]),icon('open'));
        const details=el('details','post-details',summary);
        details.open=idx===0;
        const body=text(p.post,'longtext copytext');body.lang='en';
        const first=text(p.firstComment,'longtext copytext');first.lang='en';
        details.append(text(p.goal,'muted'),body,el('h3','','Первый комментарий'),first,
          div('post-notes',div('',label('Что приложить'),text(p.visualBrief)),div('',label('Зачем этот пост'),text(p.ruWhy))));
        box.append(header,details,div('actions',copyButton(p.post,'Copy Post','post'),copyButton(p.firstComment,'Copy 1st Comment','comment')));
        rows.append(box);
      }
    }
    sync();
    main.append(profile,div('between space',pills(filterWeeks,postWeek,w=>{postWeek=w;buildPosts();},'Неделя публикаций'),counter),rows);
    buildPosts();
  }

  let topic='',examStatus=0,questionIndex=0;
  function interviewPage() {
    main.append(heading('40 вопросов','Тренажёр собеседований',
      'Скажи ответ вслух за 30 секунд: симптом, гипотеза, проверка. Потом открой разбор и отметь, что повторить.'));
    const opts=[['','Все темы'],...group(questions,'topic').map(s=>[s,s])];
    const filter=pills(opts,topic,t=>{topic=t;questionIndex=0;paint();},'Темы вопросов');
    const status=choice('Уровень готовности',[[0,'Все вопросы'],[1,'Уверен'],[2,'Подучить'],[3,'Без оценки']],examStatus,v=>{
      examStatus=Number(v);questionIndex=0;paint();
    },'question-status');
    const random=setId(button('Случайный вопрос',()=>{
      const n=sample().length;
      if(n>1) questionIndex=(questionIndex+1+Math.floor(Math.random()*(n-1)))%n;
      paint(true);
    },'primary','reset'),'random-question');
    const content=div('exam'),total=text('','muted');
    function sample() {
      return questions.map((q,i)=>({...q,index:i,mark:state.interviews[i]})).filter(q=>
        (!topic||q.topic===topic) && (!examStatus||q.mark===examStatus%3));
    }
    function paint(focus=false,show=false) {
      const rows=sample();
      total.textContent='Уверен: '+state.interviews.filter(n=>n===1).length+'/40 · Подучить: '+state.interviews.filter(n=>n===2).length;
      random.disabled=rows.length<2;
      if(!rows.length) {
        content.replaceChildren(div('panel empty',title('Здесь пока нет вопросов'),button('Показать все',()=>{
          examStatus=0;topic='';questionIndex=0;render();
        })));return;
      }
      questionIndex=Math.min(questionIndex,rows.length-1);
      const q=rows[questionIndex];
      const answer=div('exam-answer',label('Сильный ответ'),text(q.answer),div('redflag',label('Слабый ответ'),text(q.redFlag)));
      const reveal=setId(button('Показать ответ',()=>switchAnswer(!answer.hidden),'primary'),'reveal');
      function move(delta) {questionIndex=(questionIndex+delta+rows.length)%rows.length;paint(true);}
      function mark(n) {
        state.interviews[q.index]=n;persist();paint(false,true);
        const id=n===1?'#confident':'#revisit';
        if($(id) && !$(id).hidden && !examStatus) $(id).focus({preventScroll:true});
        toast(n===1?'Отмечено: уверен':'Добавлено в «Подучить»');
      }
      const good=setId(button('Уверен',()=>mark(1),'','check'),'confident'),
        revisit=setId(button('Подучить',()=>mark(2),'','reset'),'revisit');
      good.setAttribute('aria-pressed',String(q.mark===1));revisit.setAttribute('aria-pressed',String(q.mark===2));
      const rate=div('actions',good,revisit);
      function switchAnswer(hidden) {
        answer.hidden=hidden;rate.hidden=hidden;
        reveal.textContent=hidden?'Показать ответ':'Скрыть ответ';
        reveal.setAttribute('aria-expanded',String(!hidden));
      }
      switchAnswer(!show || q.mark===0 || !!examStatus);
      const controls=div('between',button('Назад',()=>move(-1)),span('micro',(questionIndex+1)+' / '+rows.length),button('Дальше',()=>move(1)));
      if(rows.length===1) controls.hidden=true;
      const panel=div('panel question',div('row',label(q.topic),tag(q.level),q.mark?tag(q.mark===1?'Уверен':'Подучить'):null),
        el('h2','',q.question),reveal,answer,rate);
      panel.dataset.question=q.id;
      content.replaceChildren(panel,controls);
      if(focus) reveal.focus({preventScroll:true});
    }
    main.append(filter,div('between space',status,random),total,content);
    paint();
  }

  function render(moveFocus=false) {
    const hash=location.hash.slice(1);
    const match=/^day-(\d{1,2})$/.exec(hash);
    const item=match?byDay(Number(match[1])):null;
    const route=routes.includes(hash)?hash:'roadmap';
    for(const a of document.querySelectorAll('nav a')) {
      if(a.hash==='#'+route) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
    main.replaceChildren();
    if(item) ticket(item);
    else ({roadmap,cards:recallPage,cli:cliPage,linkedin:linkedinPage,interview:interviewPage})[route]();
    document.title=item?item.code+' · '+item.title+' · DevOps 30':route==='roadmap'?
      'DevOps 30 · Prod Ops Lab by sssunder dev':$('main h1').textContent+' · DevOps 30';
    if(moveFocus) {main.focus({preventScroll:true});window.scrollTo(0,0);}
  }
  $('.skip').addEventListener('click',e=>{e.preventDefault();main.focus({preventScroll:true});window.scrollTo(0,0);});
  window.addEventListener('hashchange',()=>render(true));
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(a && a.hash && a.hash===location.hash && a.getAttribute('href')===a.hash && !e.defaultPrevented &&
        !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {e.preventDefault();render(true);}
  });
  updateHeader();tick();window.setInterval(tick,500);render();initAuth();
})();

