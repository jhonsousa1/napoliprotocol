/* NapoliProtocol · estado, cálculo e ferramentas (parâmetros, cronograma, "feito", timer, diagnóstico, tema, JSON-LD).
   Roda também sob ?prerender. A câmera, a abertura e a navegação ficam em journey.js. */
(function(){
  'use strict';
  const T = window.__T; delete window.__T;
  const C = T.cfg, DEF = C.def, LS = C.ls;
  const root = document.documentElement;
  const store = {get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const el = id => document.getElementById(id);
  const on = (id, ev, fn) => { const e = el(id); if(e) e.addEventListener(ev, fn); return e; };
  const FIXED = {pfh:DEF.pfh, v:2};   // pré-fermento: sempre o tempo da receita, mesmo com valor antigo salvo
  let done = store.get(LS+':done') || {}, shop = store.get(LS+':shop') || {};
  const saved = store.get(LS+':p') || {};
  const idle = !Object.values(done).some(Boolean);
  if(!saved.v) for(const k in C.old) if(saved[k]===C.old[k] && (idle || k==='panh')) delete saved[k];   // padrão antigo salvo vira o novo; com massa em andamento, só o tempo muda
  let P = Object.assign({}, DEF, saved, FIXED);
  const fill = (s,o) => s.replace(/\{(\w+)\}/g,(m,k)=> k in o ? o[k] : m);

  const nf0 = new Intl.NumberFormat(T.locale,{maximumFractionDigits:0});
  const nf1 = new Intl.NumberFormat(T.locale,{minimumFractionDigits:1,maximumFractionDigits:1});
  const nf2 = new Intl.NumberFormat(T.locale,{maximumFractionDigits:2});
  const g = v => v < 10 ? nf1.format(v) : nf0.format(Math.round(v));
  const pct = v => nf2.format(v);

  function nextDefaultBake(){
    const d = new Date(); const t = new Date(d);
    t.setHours(Math.floor(C.bakeAt), Math.round(C.bakeAt%1*60), 0, 0); t.setDate(t.getDate()+1);
    while(t.getDay()!==6 || (t-d) < 60*3600e3) t.setDate(t.getDate()+1);
    return toLocalInput(t);
  }
  function toLocalInput(t){const z=n=>String(n).padStart(2,'0');return `${t.getFullYear()}-${z(t.getMonth()+1)}-${z(t.getDate())}T${z(t.getHours())}:${z(t.getMinutes())}`}
  if(!(new Date(P.bake) > Date.now() - 12*3600e3)) P.bake = nextDefaultBake();   // vazia, inválida ou vencida

  // ---------- Tempo de geladeira das bolas ----------
  // Conta para trás a partir da refeição; se a massa cair fora de 8h–23h30, recua para a noite anterior e a geladeira absorve a diferença.
  const H = 3600e3, WORK = C.sched.map(e=>e.off).find(o=>o.length===3 && o[1]==='panh')[2];
  function ballHours(B){
    const out = B - P.outh*H, s = new Date(out - (P.panh+WORK)*H), h = s.getHours() + s.getMinutes()/60, last = 23.5 - WORK;
    if(isNaN(s) || (h>=8 && h<=last)) return P.panh;
    if(h<8) s.setDate(s.getDate()-1);
    s.setHours(Math.floor(last), last%1*60, 0, 0);
    return (out - s)/H - WORK;
  }
  const startOf = B => { const v = Object.assign({}, P, {panh:ballHours(B)}); return B - C.sched[0].off.reduce((a,x)=>a+(typeof x==='number'?x:v[x]),0)*H; };
  function soonest(){   // primeira hora cheia, entre 11h e 22h, com começo ainda no futuro
    const t = new Date(); t.setMinutes(0,0,0);
    do t.setHours(t.getHours()+1); while(t.getHours()<11 || t.getHours()>22 || startOf(t) < Date.now());
    return t;
  }

  function calc(){
    const ratio = 1 + P.hyd/100 + P.salt/100 + P.oil/100 + P.yeast/100 + P.sugar/100;
    // por pizzas: arredonda para a dezena; a menos de 1% da farinha padrão, fica nela (6 × 280 g = 1 kg redondo)
    const need = P.pizzas*P.w/ratio;
    const flour = P.mode!=='pizza' ? P.flour : Math.abs(need-DEF.flour) < DEF.flour*.01 ? DEF.flour : Math.round(need/10)*10;
    const water = flour*P.hyd/100, salt = Math.round(flour*P.salt/100), oil = Math.round(flour*P.oil/100), yeast = flour*P.yeast/100, sugar = flour*P.sugar/100;
    const total = flour+water+salt+oil+yeast+sugar;
    const pfFlour = C.features.preferment ? flour*P.pf/100 : 0, pfWater = pfFlour;
    const finFlour = flour-pfFlour, finWater = Math.max(0, water-pfWater);
    // água para a massa sair a ~24 °C: 3×alvo − ambiente − farinha − atrito (+ pré-fermento vindo da geladeira)
    const pf = C.features.preferment, waterT = Math.max(4, Math.min(45, Math.round((pf?4:3)*24 - 2*P.room - 1 - (pf?P.fridge:0))));
    const n = Math.max(1, Math.round(total/P.w)), per = total/n;
    const nF = Math.floor(total/P.w), rem = total - nF*P.w;
    const alt = (nF>=1 && nF!==n && rem>30 && rem<P.w*0.6) ?   // bolinha de teste só quando sobra pouca massa
       `${nF} × ${P.w} g + ${T.test} ${g(rem)} g` : (n>1 && Math.abs(per-P.w)>8 ? `${n+ (per>P.w?1:-1)} × ${g(total/(n+(per>P.w?1:-1)))} g` : '—');
    const sauceTotal = n*P.sauce, cheeseTotal = n*P.cheese, cans = Math.max(1, Math.ceil(sauceTotal/400));
    return {flour, water, salt, oil, yeast, sugar, total, pfFlour, pfWater, pfTotal:pfFlour+pfWater+yeast, finFlour, finWater, yeastFresh:yeast*3, waterT, room:P.room, n, per, alt, sauceTotal, cheeseTotal, cans,
      canSalt: cans*4+'–'+cans*5, top:P.top, bottom:P.bottom, fridge:P.fridge, pfh:P.pfh, panh:ballHours(new Date(P.bake)), outh:P.outh, sauce:P.sauce, cheese:P.cheese,
      hydPct:pct(P.hyd), saltPct:pct(P.salt), oilPct:pct(P.oil), yeastPct:pct(P.yeast), sugarPct:pct(P.sugar), w:P.w, pizzaFlour:P.mode==='pizza'};
  }

  const fmt = (k,v) => {
    if(typeof v === 'string') return v;
    if(['top','bottom','n','cans','pfh','panh','sauce','cheese','w','waterT'].includes(k)) return nf0.format(v);
    if(['fridge','outh','room'].includes(k)) return nf2.format(v);
    return g(v);
  };

  // ---------- Cronograma ----------
  const dfmt = new Intl.DateTimeFormat(T.locale,{weekday:'short',day:'2-digit',month:'2-digit'});
  const tfmt = new Intl.DateTimeFormat(T.locale,{hour:'2-digit',minute:'2-digit'});
  const wfmt = new Intl.DateTimeFormat(T.locale,{weekday:'short'});
  const relTxt = ms => {const m=Math.max(0,Math.round(ms/60e3)), dd=Math.floor(m/1440), hh=Math.floor(m%1440/60), mm=m%60;
    return fill(dd ? T.rel.d : hh ? T.rel.h : T.rel.m, {d:dd, h:hh, m: hh ? String(mm).padStart(2,'0') : mm});};
  let evs = null, agenda = [];
  const PRE = /prerender/.test(location.search);   // no pré-render, nada de botão ou data no HTML
  function renderSchedule(){
    const B = new Date(P.bake); const box = el('timeline'), warn = el('schedWarn'), nx = el('nextEv');
    const ics = el('icsBtn'), times = el('horarios');
    if(ics) ics.hidden = PRE || isNaN(B);
    if(times) times.hidden = PRE || isNaN(B);
    const whens = document.querySelectorAll('[data-when]'), lefts = document.querySelectorAll('[data-left]');
    if(isNaN(B)){ evs = null; agenda = []; if(nx) nx.hidden = true; if(warn){warn.textContent = T.sched.empty; warn.hidden = PRE} if(box) box.innerHTML=''; whens.forEach(w=>w.textContent=''); lefts.forEach(w=>w.textContent=''); return }
    const panh = ballHours(B), t = Object.assign({}, P, {panh});
    const v = {pfh:nf2.format(P.pfh), fridge:nf2.format(P.fridge), panh:nf0.format(panh), top:nf0.format(P.top), bottom:nf0.format(P.bottom), outh:nf2.format(P.outh)};
    const ev = C.sched.map((e,i)=>[new Date(B - e.off.reduce((a,x)=>a+(typeof x==='number'?x:t[x]),0)*H), e.cls, T.sched.ev[i][0], fill(T.sched.ev[i][1],v)]);
    evs = ev.map(e=>e[0]); agenda = ev;
    const now = new Date(), fresh = !Object.values(done).some(Boolean);
    const late = fresh && ev[1][0] < now;   // nada feito e já não dá tempo: não aponta etapa do meio da receita
    const up = late ? null : ev.find(([d])=>d > now);
    if(box){
      box.innerHTML = ev.map(([d,c,t,p])=>`<li><div class="when"><b>${tfmt.format(d)}</b>${dfmt.format(d)}</div><div class="what"><b>${t}</b><p>${p}</p></div></li>`).join('');
      if(up) box.children[ev.indexOf(up)].classList.add('next-ev');
    }
    if(nx){ nx.hidden = !up && !late;   // aria-live: só reescreve quando o texto muda
      if(up || late){ const soon = late && soonest(), s0 = late && new Date(startOf(soon));
        const h = late ? `${T.sched.soon} <b>${dfmt.format(soon)}, ${tfmt.format(soon)}</b><span class="em">${T.sched.start} ${dfmt.format(s0)}, ${tfmt.format(s0)}</span>` : `${up===ev[0]?T.sched.start:T.sched.next} <b>${dfmt.format(up[0])}, ${tfmt.format(up[0])}</b><span class="em">${up[2]} · ${fill(T.sched.in,{rel:relTxt(up[0]-now)})}</span>`;
        if(nx.dataset.h!==h){ nx.innerHTML = h; nx.dataset.h = h; } } }
    const msgs=[];
    if(ev[0][0] < now && fresh) msgs.push(T.sched.past);   // quem já começou não precisa do aviso
    else if(ev[0][0] > now && ev.some(([d])=>d.getHours() < 6)) msgs.push(T.sched.night);
    if(panh>C.warn.panhMax) msgs.push(T.sched.over36);
    if(warn){warn.innerHTML = msgs.join('<br>'); warn.hidden = !msgs.length;}
    // horário e selo "agora" em cada cartão; "faltam …" nos interlúdios
    let cur = -1; evs.forEach((d,i)=>{ if(d<=now) cur=i });
    if(late || (cur===evs.length-1 && now-evs[cur] > 3*H)) cur = -1;
    whens.forEach(w=>{const i=+w.dataset.when, d=evs[i]; if(!d) return; const day = w.closest('.days, .day-h') ? dfmt : wfmt;   // plano e início de dia mostram a data
      w.textContent = `${day.format(d).replace('.','')} ${tfmt.format(d)}`;
      const nw = w.parentElement.querySelector('.now'); if(nw) nw.hidden = i!==cur});
    lefts.forEach(w=>{const d=evs[+w.dataset.left+1]; w.textContent = d && d>now ? fill(T.left,{when:`${dfmt.format(d)}, ${tfmt.format(d)}`, rel:relTxt(d-now)}) : ''});
    document.querySelectorAll('.rail a').forEach(a=>{const t=el(a.dataset.for); a.classList.toggle('now', !!t && +t.dataset.ev===cur)});
  }

  // ---------- Calendário (.ics, RFC 5545) ----------
  const utc = d => d.toISOString().replace(/[-:]|\.\d{3}/g,'');
  const icsText = x => String(x).replace(/<[^>]*>/g,'').replace(/[\\;,]/g,'\\$&').replace(/\r?\n/g,'\\n');
  function fold(line){   // linhas de até 75 octetos UTF-8, sem partir caractere
    const enc = new TextEncoder(); let out = '', n = 0;
    for(const ch of line){const b = enc.encode(ch).length; if(n+b>75){out += '\r\n '; n = 1} out += ch; n += b}
    return out;
  }
  function icsFile(){
    const stamp = utc(new Date());
    const rows = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//NapoliProtocol//NONSGML//EN','CALSCALE:GREGORIAN'];
    agenda.forEach(([d,,title,text],i)=>rows.push('BEGIN:VEVENT',`UID:np-${C.id}-${i}-${utc(d)}@napoliprotocol.com`,`DTSTAMP:${stamp}`,`DTSTART:${utc(d)}`,'DURATION:PT15M',
      `SUMMARY:${icsText(title)}`,`DESCRIPTION:${icsText(text)}`,'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${icsText(title)}`,'TRIGGER:PT0M','END:VALARM','END:VEVENT'));
    rows.push('END:VCALENDAR');
    return rows.map(fold).join('\r\n')+'\r\n';
  }
  on('icsBtn','click',()=>{
    if(!evs) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([icsFile()],{type:'text/calendar;charset=utf-8'}));
    a.download = `napoliprotocol-${C.id}.ics`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
  });

  // ---------- Render ----------
  let ready = false;
  const flashOK = () => ready && root.classList.contains('mo');
  function render(){
    const R = calc();
    document.querySelectorAll('[data-k]').forEach(e=>{const k=e.dataset.k; if(k in R){const t=fmt(k,R[k]); if(e.textContent!==t){const had=e.textContent!==''; e.textContent=t; if(had&&flashOK()&&e.animate) e.animate([{backgroundColor:'rgb(242 166 74 / .45)'},{backgroundColor:'transparent'}],{duration:600,easing:'ease-out'});}}});
    const alt = el('altRow'); if(alt) alt.hidden = R.alt==='—';
    const w=[];
    if(P.hyd!==C.warn.hyd) w.push(T.warn.hyd);
    if(R.per<C.warn.perMin||R.per>C.warn.perMax) w.push(fill(T.warn.per,{per:g(R.per)}));
    if(P.bottom>C.warn.bottomMax) w.push(T.warn.bottom);
    const wb=el('warnBox'); if(wb){wb.innerHTML = w.map(x=>'<span>'+x+'</span>').join('<br>'); wb.hidden=!w.length;}
    const bs = el('barSum'); if(bs) bs.textContent = fill(T.barSum,{flour:nf0.format(Math.round(R.flour)), n:R.n});
    renderSchedule(); updateProgress();
    NP.onRender.forEach(f=>f());
  }

  // ---------- Campos de ajuste ----------
  const map = {flour:'p-flour',pizzas:'p-pizzas',w:'p-w',hyd:'p-hyd',salt:'p-salt',oil:'p-oil',yeast:'p-yeast',sugar:'p-sugar',pf:'p-pf',fridge:'p-fridge',top:'p-top',bottom:'p-bottom',sauce:'p-sauce',cheese:'p-cheese',panh:'p-panh',outh:'p-outh',bake:'p-bake',room:'p-room'};
  for(const k in map) if(!el(map[k])) delete map[k];   // campos que a receita não usa
  function syncInputs(){ for(const k in map){const i=el(map[k]); if(document.activeElement!==i) i.value = P[k]} setMode(P.mode,false) }
  for(const k in map){
    on(map[k],'input', e=>{
      if(k==='bake'){P.bake=e.target.value}else{const v=parseFloat(e.target.value); if(isNaN(v)||v<=0) return; P[k]=v; adapt(k)}
      store.set(LS+':p',P); render();
    });
  }
  // tempos de fermentação seguem a temperatura: dobram a cada ~8 °C a menos (ancorados nos valores calibrados da receita)
  function adapt(src){
    for(const t in C.adapt||{}){const [k,refT,refH]=C.adapt[t]; if(k!==src) continue;
      const i=el(map[t]), lo=i?+i.min:1, hi=i?+i.max:99;
      P[t]=Math.max(lo,Math.min(hi,Math.round(refH*Math.pow(2,(refT-P[k])/8)*(t==='outh'?4:1))/(t==='outh'?4:1)));
      if(i) i.value=P[t];}
  }
  function setMode(m, save=true){
    P.mode=m;
    const f=el('modeFlour'), p=el('modePizza'), rf=el('rowFlour'), rp=el('rowPizzas');
    if(f) f.setAttribute('aria-pressed', m==='flour'); if(p) p.setAttribute('aria-pressed', m==='pizza');
    if(rf) rf.hidden = m!=='flour'; if(rp) rp.hidden = m!=='pizza';
    if(save){store.set(LS+':p',P); render()}
  }
  on('modeFlour','click',()=>{ if(P.mode==='pizza'){P.flour=Math.round(calc().flour/10)*10; el('p-flour').value=P.flour} setMode('flour') });
  on('modePizza','click',()=>{ if(P.mode==='flour'){P.pizzas=calc().n; el('p-pizzas').value=P.pizzas} setMode('pizza') });
  on('resetParams','click',()=>{const b=P.bake; P=Object.assign({},DEF,{bake:b},FIXED); store.set(LS+':p',P); syncInputs(); render()});
  on('resetChecks','click',()=>{done={}; shop={}; store.set(LS+':done',done); store.set(LS+':shop',shop); applyChecks(); renderSchedule()});

  // ---------- "Feito" e progresso ----------
  function applyChecks(){
    document.querySelectorAll('input[data-shop]').forEach(i=>{i.checked = !!shop[i.dataset.shop]});
    document.querySelectorAll('input[data-step]').forEach(i=>{const on=!!done[i.dataset.step]; i.checked=on; const t=i.closest('.tile'); if(t) t.classList.toggle('is-done',on)});
    updateProgress();
  }
  function updateProgress(){
    const boxes=[...document.querySelectorAll('input[data-step]')], tot=boxes.length, n=boxes.filter(b=>done[b.dataset.step]).length;
    const cnt=el('cnt'); if(cnt) cnt.textContent=`${n}/${tot}`;
    const pg=el('prog'); if(pg) pg.style.width=(tot?n/tot*100:0)+'%';
    document.querySelectorAll('.rail a,.idx-list a').forEach(a=>a.classList.toggle('done',!!done[a.dataset.for]));
  }
  document.addEventListener('change',e=>{const i=e.target.closest&&e.target.closest('input[data-step],input[data-shop]'); if(!i) return;
    if(i.dataset.shop){shop[i.dataset.shop]=i.checked; store.set(LS+':shop',shop)}
    else{done[i.dataset.step]=i.checked; store.set(LS+':done',done); applyChecks(); renderSchedule()}});
  // "Feito, próxima": marca pelo mesmo caminho do checkbox e deixa o link seguir
  document.addEventListener('click',e=>{const a=e.target.closest('a[data-done]'); if(!a) return;
    const box=document.querySelector(`input[data-step="${a.dataset.done}"]`);
    if(box && !box.checked){box.checked=true; box.dispatchEvent(new Event('change',{bubbles:true}))}});

  // ---------- Timer (baseado em relógio: continua certo com a aba em segundo plano) ----------
  const TM=C.timer, mmss=TM.max>=300;
  const clock=el('clock'), head=el('head'), st=el('tStatus'), bS=el('tStart'), mini=el('mini');
  const photoClock=document.querySelector('.rt .tt');
  let acc=0, t0=0, run=false, raf=0, lock=null, zone=-1, cardSeen=true;
  const motion = () => root.classList.contains('mo');
  const elapsed=()=>acc+(run?(performance.now()-t0)/1000:0);
  const mm = s => `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
  const clockTxt=s=>mmss?`${mm(s)}<small> min</small>`:`${Math.floor(s)}<small> s</small>`;
  function syncMini(){ if(!mini) return; const show=run&&!cardSeen; mini.hidden=!show; if(show) mini.textContent=mm(elapsed()); }
  function paintTimer(){
    if(!clock) return;
    let s=elapsed(); const k=TM.marks, M=T.timer.msg;
    const display=clockTxt(s);
    if(clock.innerHTML!==display) clock.innerHTML=display;
    head.style.left=Math.min(100,(motion()?s:Math.floor(s))/TM.max*100)+'%';
    if(photoClock){const display=mm(s); if(photoClock.textContent!==display) photoClock.textContent=display;}
    syncMini();
    const z = s===0&&!run ? -1 : s<k[0]?0 : s<=k[1]?1 : s<k[2]?2 : s<=k[3]?3 : 4;
    if(z!==zone){zone=z; st.textContent = z<0 ? T.timer.idle : M[z]; st.dataset.z=z}
    if(run) raf=requestAnimationFrame(paintTimer);
  }
  async function getLock(){try{lock=await navigator.wakeLock?.request('screen')}catch(e){}}
  if(bS){
    st.textContent=T.timer.idle; bS.textContent=T.timer.start;
    bS.onclick=()=>{
      if(!run){t0=performance.now(); run=true; bS.textContent=T.timer.pause; getLock(); paintTimer()}
      else{acc=elapsed(); run=false; cancelAnimationFrame(raf); bS.textContent=T.timer.resume; try{lock&&lock.release()}catch(e){} paintTimer()}
    };
    on('tReset','click',()=>{run=false;cancelAnimationFrame(raf);acc=0;zone=-2;bS.textContent=T.timer.start;try{lock&&lock.release()}catch(e){} paintTimer(); syncMini()});
    document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'&&run){getLock();cancelAnimationFrame(raf);paintTimer()} });
    if('IntersectionObserver' in window){
      new IntersectionObserver(es=>{cardSeen=es[0].isIntersecting;syncMini()},{rootMargin:'-64px 0px -64px'}).observe(clock);
    }
    paintTimer();
  }

  // ---------- Diagnóstico ----------
  const DIAG = T.diag.map(([s,fix,key,d])=>({s,fix,key,d}));
  const chips=el('chips'), out=el('diagOut');
  if(chips){
    chips.innerHTML=DIAG.map((d,i)=>`<button type="button" class="chip" data-i="${i}" aria-pressed="false">${d.s}</button>`).join('');
    chips.addEventListener('click',e=>{
      const c=e.target.closest('.chip'); if(!c) return; const d=DIAG[c.dataset.i];
      chips.querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===c));
      let h=`<b>${d.fix}</b>`;
      if(d.key){const cur=P[d.key], nv=cur+d.d, lbl=d.key==='bottom'?T.lower:T.upper;
        h+=`<span>${fill(T.diagCur,{lbl, cur:nf0.format(cur), nv:`${nf0.format(nv)} °C`})}</span><div><button type="button" class="btn small primary" id="applyDiag">${fill(T.apply,{v:nf0.format(nv)})}</button></div>`;}
      out.innerHTML=h;
      const a=el('applyDiag'); if(a) a.onclick=()=>{P[d.key]+=d.d; store.set(LS+':p',P); syncInputs(); render(); a.textContent=T.applied; a.disabled=true};
    });
  }

  // ---------- Diário de fornadas ----------
  const logF=el('logForm'), logL=el('logList'), logM=el('logMsg'), LOGK=LS+':log';
  let lastDiag=null;
  if(chips) chips.addEventListener('click',e=>{const c=e.target.closest('.chip'); if(c) lastDiag=DIAG[c.dataset.i].s});
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function renderLog(){
    if(!logL) return; const L=store.get(LOGK)||[], X=T.log;
    logL.innerHTML = L.length ? L.map((e,i)=>`<li><b>${dfmt.format(new Date(e.at))}</b> · ${X.top} ${nf0.format(e.p.top)} / ${X.bottom} ${nf0.format(e.p.bottom)} °C`
      +(e.stone?` · ${X.stone} ${nf0.format(e.stone)} °C`:'')+(e.dough?` · ${X.dough} ${nf2.format(e.dough)} °C`:'')+(e.diag?` · ${esc(e.diag)}`:'')
      +(e.note?`<p>${esc(e.note)}</p>`:'')+`<div><button type="button" class="btn small" data-use="${i}">${X.use}</button> <button type="button" class="btn small" data-del="${i}">${X.del}</button></div></li>`).join('')
      : `<li class="note">${X.empty}</li>`;
  }
  if(logF){
    logF.addEventListener('submit',e=>{e.preventDefault();
      const n=id=>{const v=parseFloat(el(id).value); return isNaN(v)?null:v};
      const L=store.get(LOGK)||[]; L.unshift({at:Date.now(), p:Object.assign({},P,{bake:undefined}), stone:n('lStone'), dough:n('lDough'), diag:lastDiag, note:el('lNote').value.trim()});
      store.set(LOGK,L.slice(0,30)); logF.reset(); logM.textContent=T.log.saved; renderLog()});
    logL.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; const L=store.get(LOGK)||[];
      if(b.dataset.use){const keep=P.bake; P=Object.assign({},DEF,L[+b.dataset.use].p,{bake:keep},FIXED); store.set(LS+':p',P); syncInputs(); render(); logM.textContent=T.log.used}
      else if(b.dataset.del && confirm(T.log.delAsk)){L.splice(+b.dataset.del,1); store.set(LOGK,L); renderLog()}});
    renderLog();
  }

  // ---------- Tema e idioma ----------
  const themeBtn=el('themeBtn');
  const syncTheme=()=>{const dk=root.getAttribute('data-theme')==='dark'; if(themeBtn) themeBtn.setAttribute('aria-pressed',dk)};
  on('themeBtn','click',()=>{const t=root.getAttribute('data-theme')==='dark'?'light':'dark';
    root.setAttribute('data-theme',t);
    const n=new Date(), u=new Date(n); u.setMinutes(0,0,0); const h=n.getHours();
    if(h<7) u.setHours(7); else if(h<19) u.setHours(19); else {u.setDate(u.getDate()+1); u.setHours(7);}
    try{localStorage.setItem('np-theme',JSON.stringify({theme:t,until:u.getTime()}))}catch(_){}
    syncTheme()});
  syncTheme();
  document.addEventListener('click',e=>{const a=e.target.closest('[data-setlang]'); if(a) try{localStorage.setItem('np-lang',a.dataset.setlang)}catch(_){}});
  setInterval(()=>{renderSchedule()}, 60e3);

  // ---------- Dados estruturados (gerados no build; não roda se já existir) ----------
  function buildLD(){
    if(el('ld-recipe')) return;
    const R = calc(), L = T.ld, txt = e => e.textContent.replace(/\s+/g,' ').trim();
    const ing = [...document.querySelectorAll('#mise tbody tr:not(.total):not([hidden])')].map(tr=>`${txt(tr.cells[2])} ${txt(tr.cells[0])}`)
      .concat(L.toppings.map(x=>fill(x,{sauce:nf0.format(R.sauceTotal), cheese:nf0.format(R.cheeseTotal)})));
    const steps = [...document.querySelectorAll('.journey article.step')].map(a=>({'@type':'HowToStep', name:txt(a.querySelector('h3')), text:[...a.querySelectorAll('.ins > li')].map(txt).join(' '), url:L.url+'#'+a.id}));
    const data = {'@context':'https://schema.org','@type':'Recipe', name:L.name, description:L.description, inLanguage:L.inLanguage, url:L.url,
      image:L.images, author:{'@type':'Person', name:'Jhonathan Sousa', url:'https://www.instagram.com/jhonsousa1/', sameAs:['https://www.instagram.com/jhonsousa1/']},
      datePublished:C.ld.datePublished, prepTime:C.ld.prepTime, cookTime:C.ld.cookTime, totalTime:C.ld.totalTime, recipeYield:[String(R.n), fill(L.yield,{n:R.n})],
      recipeCategory:L.category, recipeCuisine:L.cuisine, keywords:L.keywords, recipeIngredient:ing, recipeInstructions:steps};
    const s = document.createElement('script'); s.type='application/ld+json'; s.id='ld-recipe'; s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  }

  // ---------- Abertura: quantidade e resumo (também no pré-render, para o HTML sem JS já ter valor e nome) ----------
  function updAsk(){
    const qty = el('qty'), sum = el('sum'); if(!qty) return;
    const R = calc(), v = P.mode==='pizza' ? P.pizzas : R.n;
    if(document.activeElement!==qty){qty.value = v; qty.setAttribute('value',v)}
    if(sum) sum.textContent = fill(T.askSum,{flour:nf0.format(Math.round(R.flour)), total:g(R.total)});
  }

  // ---------- API para journey.js ----------
  window.NP = {T, C, calc, fmt, fill, nf0, g, store, LS, onRender:[],
    P:()=>P, set(patch){Object.assign(P,patch); store.set(LS+':p',P); syncInputs(); render()},
    schedule:()=>evs, motion, done:()=>done};
  NP.onRender.push(updAsk);
  syncInputs(); applyChecks(); render();
  buildLD();
  ready = true;
  const qt = /[?&]np-t=(\d+(?:\.\d+)?)/.exec(location.search);   // gancho de QA: pinta o timer parado em N segundos
  if(qt && !/prerender/.test(location.search)){acc=+qt[1]; paintTimer()}
})();
