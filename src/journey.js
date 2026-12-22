/* NapoliProtocol · navegação da jornada, configuração da fornada e diálogos. */
(function(){
  'use strict';
  if(/prerender/.test(location.search) || !window.NP) return;
  const NP = window.NP, T = NP.T, C = NP.C, root = document.documentElement, fill = NP.fill;
  const $$ = s => [...document.querySelectorAll(s)];
  const mo = root.classList.contains('mo');
  const tiles = $$('main > .tile, .journey .tile');
  const byId = id => document.getElementById(id);

  NP.geo = () => {
    const css = getComputedStyle(root);
    const top0 = parseFloat(css.scrollPaddingTop) || 0;
    const bottom = parseFloat(css.scrollPaddingBottom) || 0;
    return {top0, A:innerHeight - top0 - bottom};
  };
  NP.restY = id => {
    const top = byId(id).getBoundingClientRect().top + scrollY - NP.geo().top0;
    return Math.max(0, Math.min(top, root.scrollHeight - innerHeight));
  };

  /* ---------- etapa em foco: trilho, doca, posição na barra, última etapa ---------- */
  const seq = [...tiles, byId('epilogo')].filter(Boolean);
  const meta = {}; C.journey.forEach(j=>meta[j.id]=j);
  const N = C.journey.filter(j=>j.kind==='step').length;
  const pos = byId('pos'), dlbl = byId('dlbl'), prev = byId('prev'), nextd = byId('nextd');
  const dockLabel = dlbl.querySelector('.dock-label');
  const esc = x => String(x).replace(/&/g,'&amp;').replace(/\u003c/g,'&lt;');
  let cur = '', guided = '';
  function labelFor(id){
    const m = meta[id];
    if(id==='epilogo') return [T.epilogue, T.epiSub, T.epilogue];
    if(id==='abertura') return [T.start0, T.start, ''];
    if(m.kind==='step') return [`${m.n}/${N} · ${m.title}`, m.day, fill(T.pos,{day:m.day.split(' · ')[0], n:String(m.n).padStart(2,'0'), N})];
    if(m.kind==='cold') return [m.title, m.day, m.day];
    if(m.kind==='end') return [m.title, T.result, T.result];
    return [m.title, T.prologue, T.prologue];
  }
  function setCur(id){
    if(id===cur) return; cur = id;
    root.dataset.at = id;
    const i = seq.findIndex(s=>s.id===id), [a,b,p] = labelFor(id);
    $$('.rail a,.idx-list a').forEach(x=> x.dataset.for===id ? x.setAttribute('aria-current','step') : x.removeAttribute('aria-current'));
    if(pos) pos.textContent = p;
    dockLabel.innerHTML = `${esc(a)}<small>${esc(b)}</small>`;
    if(prev) prev.href = '#'+seq[Math.max(0,i-1)].id;
    if(nextd) nextd.href = '#'+seq[Math.min(seq.length-1,i+1)].id;
  }
  /* A faixa de foco acompanha o início da cena ao navegar por âncora. */
  let fio = null;
  function watchFocus(){
    if(!('IntersectionObserver' in window)) return;
    if(fio) fio.disconnect();
    const {top0, A} = NP.geo(), line = top0 + .16*A;
    const top = Math.round(line), bot = Math.max(0, Math.round(innerHeight - line) - 2);
    fio = new IntersectionObserver(es=>{
      if(!guided) es.forEach(e=>{if(e.isIntersecting) setCur(e.target.id)});
    },{rootMargin:`-${top}px 0px -${bot}px 0px`});
    seq.forEach(s=>fio.observe(s));
  }
  watchFocus(); addEventListener('resize',watchFocus);
  setCur('abertura');

  /* ---------- modo imersivo: apresenta as mesmas etapas e controles, um de cada vez ---------- */
  const guidedTiles = new Map(tiles.filter(tile=>tile.id!=='abertura').map(tile=>[tile.id,tile]));
  const listItems = $$('.journey > li');
  const epi = byId('epilogo'), journeyTitle = byId('jornada'), skip = document.querySelector('.skip');
  const dayHeads = $$('.day-h');
  function focusHeading(tile){
    byId(tile.getAttribute('aria-labelledby'))?.focus({preventScroll:true});
  }
  function preparePhoto(tile){
    const photo = tile?.querySelector('.scene img');
    if(photo){
      photo.sizes = '(max-width: 900px) 100vw, 82vw';
      photo.loading = 'eager';
    }
  }
  function showGuided(id, focus){
    const tile = guidedTiles.get(id);
    guided = id;
    root.dataset.view = 'immersive';
    tiles.forEach(t=>{t.hidden = t!==tile});
    listItems.forEach(li=>{li.hidden = !li.contains(tile)});
    dayHeads.forEach(h=>{h.hidden = true});
    epi.hidden = journeyTitle.hidden = true;
    skip.href = '#'+tile.getAttribute('aria-labelledby');
    preparePhoto(tile);
    preparePhoto(seq[seq.indexOf(tile)+1]);
    setCur(id);
    window.scrollTo({top:0,behavior:'instant'});
    if(focus) focusHeading(tile);
  }
  function showNormal(id, focus){
    guided = '';
    delete root.dataset.view;
    tiles.forEach(tile=>{tile.hidden = false});
    listItems.forEach(li=>{li.hidden = false});
    dayHeads.forEach(h=>{h.hidden = false});
    epi.hidden = journeyTitle.hidden = false;
    skip.href = '#jornada';
    watchFocus();
    setCur(id);
    window.scrollTo({top:NP.restY(id),behavior:'instant'});
    if(focus) focusHeading(byId(id));
  }
  function leaveGuided(id){
    history.replaceState({...history.state,npImmersive:false}, '', '#'+id);
    showNormal(id, true);
  }
  function goGuided(id, enter=false){
    if(guidedTiles.has(id)){
      const state = {...history.state,npImmersive:true};
      if(enter) history.pushState(state, '', '#'+id);
      else history.replaceState(state, '', '#'+id);
      showGuided(id, true);
    } else if(id==='abertura' || id==='epilogo'){
      leaveGuided(id);
    }
  }
  function restoreGuided(){
    const id = location.hash.slice(1);
    if(history.state?.npImmersive && guidedTiles.has(id)) showGuided(id, false);
    else if(guided) showNormal(seq.some(tile=>tile.id===id)?id:'abertura', false);
  }
  byId('leaveGuided').addEventListener('click',()=>leaveGuided(guided));
  addEventListener('popstate',restoreGuided);

  /* ---------- abertura: receita, quantidade, começar, retomar ---------- */
  const qty = byId('qty');
  /* na abertura a quantidade é sempre em pizzas; mexer muda o modo */
  function setQty(v){
    v = Math.round(+v); if(!isFinite(v) || v<=0) return;
    NP.set({mode:'pizza', pizzas:Math.min(20,Math.max(1,v))});
  }
  const pizzas = () => NP.P().mode==='pizza' ? NP.P().pizzas : NP.calc().n;
  const less = byId('less'), more = byId('more');
  if(less) less.addEventListener('click',()=>setQty(pizzas()-1));
  if(more) more.addEventListener('click',()=>setQty(pizzas()+1));
  if(qty) qty.addEventListener('input',e=>setQty(e.target.value));
  const ask = byId('ask');
  if(ask) ask.addEventListener('submit',e=>{ e.preventDefault(); goGuided('plano', true); });
  /* retomar = primeira etapa não marcada como Feito; só aparece depois de algum Feito (rolar não conta) */
  const steps = C.journey.filter(j=>j.kind==='step'), goB = byId('go'), goTxt = goB && goB.textContent;
  function resume(){
    const a = byId('resume'); if(!a || !goB) return;
    const done = NP.store.get(NP.LS+':done') || {}, m = steps.some(j=>done[j.id]) && steps.find(j=>!done[j.id]);
    a.hidden = !m; a.classList.toggle('primary', !!m); a.classList.toggle('ghost', !m);
    goB.classList.toggle('ghost', !!m); goB.textContent = m ? goB.dataset.restart : goTxt;
    if(m){ a.href = '#'+m.id; a.innerHTML = `${esc(fill(T.resume,{n:String(m.n).padStart(2,'0')}))}<small>${esc(m.title)}</small>`; }
  }
  resume(); document.addEventListener('change', e=>{ if(e.target.matches('input[data-step]')) resume() });
  const rst = byId('resetChecks'); if(rst) rst.addEventListener('click', resume);

  /* ---------- trocar de receita leva o número de pizzas (nunca os gramas) ---------- */
  document.addEventListener('click',e=>{
    const a = e.target.closest('a[data-recipe]'); if(!a) return;
    if(a.dataset.recipe===C.id){ e.preventDefault(); return; }
    const n = NP.calc().n, k = a.dataset.ls+':p';
    NP.store.set(k, Object.assign({}, NP.store.get(k)||{}, {mode:'pizza', pizzas:n}));
  });

  /* ---------- diálogos: ajustes e índice ---------- */
  const adj = byId('adj'), idx = byId('idx');
  const mot = byId('aMo'), motNote = byId('aMoNote');
  const sysReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function openAdj(){
    if(!adj) return;
    if(mot){ mot.checked = mo; mot.disabled = sysReduced; if(motNote) motNote.hidden = !sysReduced; }
    if(!adj.open) adj.showModal();
  }
  const bo = byId('openAdj'); if(bo) bo.addEventListener('click',openAdj);
  [adj, idx].forEach(d=>{ if(d) d.addEventListener('click',e=>{ if(e.target===d) d.close() }) });
  const openDetails = el => { for(let d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; };
  document.addEventListener('click',e=>{
    const a = e.target.closest('a[href^="#"]');
    if(e.target.closest('[data-close-adj]') && adj) adj.close();
    if(a?.closest('.idx-list') && idx) idx.close();
    if(!a || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const id = a.hash.slice(1), target = id && byId(id);
    if(!target) return;
    if(a.id==='resume'){ e.preventDefault(); goGuided(id, true); return; }
    openDetails(target);
    if(!guided) return;
    e.preventDefault();
    if(seq.includes(target)){ goGuided(id); return; }
    /* âncora interna (tabela, diário, regras): vai até o ladrilho que a contém e rola até ela */
    const host = target.closest('.tile, .epi'); if(!host) return;
    if(host===epi) leaveGuided('epilogo'); else if(host.id!==guided) goGuided(host.id);
    target.scrollIntoView({block:'start',behavior:'instant'});
  });
  if(dlbl && idx) dlbl.addEventListener('click',()=>{ idx.showModal() });
  if(mot) mot.addEventListener('change',()=>{ NP.store.set('np-ui',{motion:mot.checked}); location.reload(); });

  const popOpen = () => { try{ return document.querySelector('.gloss:popover-open') }catch(e){ return null } };
  document.addEventListener('keydown',e=>{
    if(!guided || adj.open || idx.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if(popOpen()) return;   // Escape fecha a definição, não o modo imersivo
    if(e.key==='Escape'){ e.preventDefault(); leaveGuided(guided); return; }
    if(e.target.closest('input, textarea, select, button, a, summary, [contenteditable]')) return;
    const link = e.key==='ArrowLeft'?prev:e.key==='ArrowRight'?nextd:null;
    if(link){ e.preventDefault(); goGuided(link.hash.slice(1)); }
  });
  if(location.hash==='#adj-agenda'){ history.replaceState(history.state,'','#plano'); byId('plano').scrollIntoView(); }   // link antigo
  restoreGuided();
  document.dispatchEvent(new Event('np:ready'));
})();
