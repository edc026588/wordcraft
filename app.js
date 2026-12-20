(() => {
  'use strict';

  const root = document.getElementById('app');
  const POS = {'aux.':'Auxiliary verb','modal v.':'Modal verb','poss. det.':'Possessive determiner','infinitive marker':'Infinitive marker','n.c./n.u.':'Countable / uncountable noun','v.t./v.i.':'Transitive / intransitive verb','n.c.':'Countable noun','n.u.':'Uncountable noun','n.pl.':'Plural noun','v.t.':'Transitive verb','v.i.':'Intransitive verb','adj.':'Adjective','adv.':'Adverb','phr.':'Phrase','idm.':'Idiom','pron.':'Pronoun','num.':'Numeral','prep.':'Preposition','conj.':'Conjunction','int.':'Interjection','art.':'Article'};
  const NAV = [
    ['study','Study','▣'],['saved','Saved','♧'],['history','History','◷'],
    ['library','Library','▤'],['progress','Progress','◫'],['settings','Settings','⚙']
  ];
  // Progress IDs of terms renamed in the 2026-12-20 dictionary update (old term -> new term, e.g. amenities -> amenity).
  const ID_ALIASES = {'3ec7e6111cd62b68099d':'233c3c2c59623ae7c874','9d45cbf87d3302c2cae4':'d1e9283f4b919a723742','5b079b360c6588871a1f':'1b4a7591e3c614c9417a','51436225a4e233240d8c':'1ddc1fdfcd675f40084c','7ceb5d059cb8dd316add':'69dabc67d286f871c6be','46345b4066e48c5a4f4b':'4b6081801bbb65fa803e','c9664aa43b0b08abc111':'55196b5ed45e2542cb20','bce60b8995cad93c1384':'e47d8ca59ac14258ddba','2bf562accf5b37b0b3f8':'99628a6e64c7224791bc','55bfa2e2726899c285c3':'e7b640840cd336370b94','900f6bc36a2331cef1a8':'d5cac49ba89f6e986174','a28190709e49c30e601b':'66c0686c9d2b4d04d015','874ce63227a24cbc21de':'2956f085f4c01147f994','5b852bc7c39cc0a212c4':'315929c6d7941d2b62a7','62acb87f2314160ebebc':'02a67270a115da58f9e0','6bf99799d0ef91be6c25':'1044dec7206e8d7c9fbb','686e8ec2bce55c832b43':'3eefa4e86607f28ae337','6859350dabb455f011e6':'70b7efaae0c840614fa4','756299a85953897e52e9':'06964dd2fac36383601c','16d3bd8439c71a6f4bb8':'23b18e504dd45960690a','ed8f195911b022d23a25':'626fc9db743d830a23a6','26a91a49cb537e783f43':'686233169e40c8771707','2a948a6ee4179442f12b':'1aa0bca113bb70a8c24b','629e0d50457fec00079b':'7897eb4f996d283564b8','5b4818f81c7256e686ba':'f16d05ec6b29248d2c61','7db52d9754c56d21ae9d':'f7a241127b76ea41742a','d769d71650c1ef379932':'80050e3f5bec31687987','75328d58a188c787f222':'2e2aa5f2be2a2f36fe87','9f7e303549ac0dea9963':'f7036cb8e2d5bb949ca9','33919b395e0771abf6b5':'778a70d6857b71db9c06','1ca4c971141b80d129e5':'eb255498bba68a649f6e','a54bfd9a103907567c51':'03ce8b95eb32632192ca','677be947119729f17c4d':'c1fb4bfa832512c2ad8e','03a311656c69e0c01aa7':'c34c051afb34cb2ae6aa','e76a55b07844a3b890c8':'2f500c239d50c37b6808','58a6d6801ae771e63235':'c90e097e46db1931c2fb','9c225a950b92172f8c2a':'2564570691d15a74e6d9','2c2b1c229d1b82335f0c':'fe3b2b4d90fd7e8f2b7e','40c969769e0e3067b569':'82718ef60f5f78b73e01','8ffc901fa202ab694e33':'9fff661fda46112a6b42','2a0a7b678603cc49c17d':'0a9c94f877590beb5147','385433d0a0ddf5400ac9':'44f31d53776d4f822354','571c06e61d8d7b83d1db':'1a77f0514aea501b1409','b3466e5f75eb27dabd63':'383b6630e8241d34d54b','3d1f9ab48db04c6e7004':'bf1365119fb067f8f251','33ce0d8f81599d3e63b7':'8a1c8034df1c7537d733','ac05a7eb3b0e3ce2ba9c':'83ae2f5a38db4ea1ec02','d1a6f526089c0bec81b7':'8407db0830b9f1f9b8a8','abe2c417d1ddae1e3be9':'57ffcc28d4b999760e3c','69c058e417e69c7355ed':'2727e6a6bc3f39aaffa0'};
  const state = {
    words: [], byId: new Map(), searchIndex: new Map(), progress: {schemaVersion:1,words:{},dailyReviews:{},history:[]},
    settings: {hideMeanings:false,showChinese:true,speechRate:0.68,speechVersion:2,voiceKey:'recommended',dailyGoal:20},
    section:'study', mode:'all', pos:'All', deck:[], position:0, revealed:true, senseIndex:0,
    selectedId:null, pendingVisit:null, detailOpen:false, query:'', libraryStatus:'all', listLimit:80, error:null
  };

  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = n => Number(n).toLocaleString();
  const todayKey = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const getProgress = id => state.progress.words[id] || {status:'new',bookmarked:false,reviewCount:0,intervalDays:0};
  const word = id => state.byId.get(id);
  const currentWord = () => word(state.deck[state.position]);
  const hasMeaning = s => Boolean(s.meaningZH || s.definitionEN || s.label);
  const titleCase = s => s.charAt(0).toUpperCase()+s.slice(1);
  const unique = items => [...new Set(items)];
  const count = status => Object.values(state.progress.words).filter(p => p.status===status).length;
  const savedIds = () => Object.keys(state.progress.words).filter(id => state.progress.words[id]?.bookmarked && state.byId.has(id));
  const dueIds = () => Object.keys(state.progress.words).filter(id => state.progress.words[id]?.nextReview && new Date(state.progress.words[id].nextReview)<=new Date() && state.byId.has(id));

  function openDB() {
    return new Promise((resolve,reject) => {
      const request=indexedDB.open('wordcraft',1);
      request.onupgradeneeded=() => request.result.createObjectStore('data');
      request.onsuccess=() => resolve(request.result);
      request.onerror=() => reject(request.error);
    });
  }
  let db;
  function readDB(key) {
    return new Promise((resolve,reject) => {
      const tx=db.transaction('data','readonly'), request=tx.objectStore('data').get(key);
      request.onsuccess=() => resolve(request.result);
      request.onerror=() => reject(request.error);
    });
  }
  function writeDB(key,value) {
    if (!db) return;
    const tx=db.transaction('data','readwrite');
    tx.objectStore('data').put(value,key);
    tx.onerror=() => { state.error='Your progress could not be saved on this device. Please check available storage.'; render(); };
  }
  const saveProgress = () => writeDB('progress',state.progress);
  const saveSettings = () => writeDB('settings',state.settings);

  function recordVisit(id,action='Viewed') {
    if (!id) return;
    state.progress.history.unshift({id:crypto.randomUUID(),wordID:id,date:new Date().toISOString(),action});
    state.progress.history.length=Math.min(state.progress.history.length,5000);
    saveProgress();
  }
  function shuffle(items) {
    const values=[...items];
    for (let i=values.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [values[i],values[j]]=[values[j],values[i]]; }
    return values;
  }
  // The card shown automatically on app load is only recorded in History once the user interacts with it.
  function flushPendingVisit() {
    const id=state.pendingVisit; state.pendingVisit=null;
    if (id && state.section==='study' && state.deck[state.position]===id) recordVisit(id);
  }
  function startSession(record=true) {
    const now=new Date();
    state.deck=shuffle(state.words.filter(w => {
      if (state.pos!=='All' && !w.senses.some(s => s.partOfSpeech===state.pos)) return false;
      const p=getProgress(w.id);
      if (state.mode==='learning') return p.status==='learning';
      if (state.mode==='saved') return p.bookmarked;
      if (state.mode==='due') return p.nextReview && new Date(p.nextReview)<=now;
      return true;
    }).map(w => w.id));
    state.position=0; state.senseIndex=0; state.revealed=!state.settings.hideMeanings;
    state.pendingVisit=null;
    if (record) recordVisit(state.deck[0]); else state.pendingVisit=state.deck[0]||null;
    render();
  }
  function move(delta) {
    const next=state.position+delta;
    if (next<0 || next>state.deck.length) return;
    flushPendingVisit();
    speechSynthesis.cancel(); state.position=next; state.senseIndex=0; state.revealed=!state.settings.hideMeanings;
    recordVisit(state.deck[next]); render();
  }
  function review(known) {
    const w=currentWord(); if (!w || !state.revealed) return;
    state.pendingVisit=null;
    const now=new Date(), p={...getProgress(w.id)};
    p.status=known?'known':'learning'; p.reviewCount=(p.reviewCount||0)+1; p.lastReviewed=now.toISOString();
    p.intervalDays=known?Math.min(Math.max(1,(p.intervalDays||0)*2),90):0;
    p.nextReview=new Date(now.getTime()+(known?p.intervalDays*86400000:600000)).toISOString();
    state.progress.words[w.id]=p;
    state.progress.dailyReviews[todayKey()]=(state.progress.dailyReviews[todayKey()]||0)+1;
    const last=state.progress.history[0];
    if (last?.wordID===w.id && last.action==='Viewed') state.progress.history.shift();
    recordVisit(w.id,known?'Known':'Learning'); move(1);
  }
  function toggleSave(id) {
    const p={...getProgress(id)}; p.bookmarked=!p.bookmarked;
    state.progress.words[id]=p; saveProgress(); render();
  }
  function setStatus(id,status) {
    const p={...getProgress(id)}; p.status=status;
    if (status==='new') { p.nextReview=null; p.intervalDays=0; }
    else p.nextReview=new Date(Date.now()+(status==='learning'?0:86400000)).toISOString();
    state.progress.words[id]=p; saveProgress(); render();
  }
  let englishVoices=[];
  const voiceKey = voice => `${voice.voiceURI}|${voice.lang}|${voice.name}`;
  function recommendedVoice() {
    const american=englishVoices.filter(v=>v.lang.toLowerCase().replace('_','-')==='en-us');
    const pool=american.length?american:englishVoices;
    return pool.find(v=>/enhanced|premium/i.test(v.name))
      || pool.find(v=>/\b(ava|samantha|alex|allison|google us english)\b/i.test(v.name))
      || pool.find(v=>v.default) || pool[0];
  }
  function voiceOptions() {
    const selected=state.settings.voiceKey;
    const options=`<option value="recommended" ${selected==='recommended'?'selected':''}>Suggested American voice</option><option value="system" ${selected==='system'?'selected':''}>Device default</option>`;
    const listed=englishVoices.map(v=>`<option value="${esc(voiceKey(v))}" ${selected===voiceKey(v)?'selected':''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('');
    const missing=selected!=='recommended'&&selected!=='system'&&!englishVoices.some(v=>voiceKey(v)===selected)
      ?`<option value="${esc(selected)}" selected>Saved voice unavailable here</option>`:'';
    return options+listed+missing;
  }
  function refreshVoices() {
    if (!('speechSynthesis' in window)) return;
    englishVoices=speechSynthesis.getVoices().filter(v=>/^en(?:[-_]|$)/i.test(v.lang));
    englishVoices.sort((a,b)=>Number(/^en[-_]us$/i.test(b.lang))-Number(/^en[-_]us$/i.test(a.lang)) || a.name.localeCompare(b.name));
    const select=document.getElementById('speech-voice');
    if (select) select.innerHTML=voiceOptions();
  }
  if ('speechSynthesis' in window) {
    speechSynthesis.addEventListener?.('voiceschanged',refreshVoices);
    refreshVoices();
  }
  function speak(text) {
    if (!('speechSynthesis' in window)) return;
    refreshVoices();
    speechSynthesis.cancel(); const utterance=new SpeechSynthesisUtterance(text);
    utterance.lang='en-US'; utterance.rate=Number(state.settings.speechRate);
    const chosen=state.settings.voiceKey==='system'?null:
      (state.settings.voiceKey==='recommended'?recommendedVoice():englishVoices.find(v=>voiceKey(v)===state.settings.voiceKey)||recommendedVoice());
    if (chosen) { utterance.voice=chosen; utterance.lang=chosen.lang; }
    speechSynthesis.speak(utterance);
  }

  function shell(content) {
    const nav=mobile => `<nav class="${mobile?'mobile-nav':'nav'}" aria-label="Main navigation">${NAV.map(([id,label,icon])=>`<button type="button" data-action="nav" data-section="${id}" class="${state.section===id?'active':''}" aria-current="${state.section===id?'page':'false'}"><span class="nav-icon" aria-hidden="true">${icon}</span><span>${label}</span></button>`).join('')}</nav>`;
    return `<div class="shell"><aside class="sidebar"><div class="brand"><img src="./logo.png" alt="Wordcraft"><small>Your TOEIC Companion</small></div>${nav(false)}<div class="sidebar-foot"><strong>✓ Available offline</strong>${fmt(state.words.length)} words · 繁體中文<br>Progress stays on this device.</div></aside><div class="mobile-top"><img src="./logo.png" alt="Wordcraft"><small>YOUR TOEIC COMPANION</small></div><main class="main"><div class="main-inner">${content}</div></main>${nav(true)}</div>`;
  }
  function pageHead(title,subtitle,meta='') {
    return `<header class="page-head"><div><div class="eyebrow">YOUR TOEIC COMPANION</div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div>${meta?`<div class="head-meta">${esc(meta)}</div>`:''}</header>`;
  }
  function senseView(sense, showChinese) {
    const pos=POS[sense.partOfSpeech]||sense.partOfSpeech;
    return `<section class="sense"><div><div class="eyebrow">Meaning · ${esc(sense.label||pos)}</div><span class="pos">${esc(pos)}</span>${showChinese&&sense.meaningZH?`<p class="meaning-zh" lang="zh-Hant">${esc(sense.meaningZH)}</p>`:''}<p class="definition">${esc(sense.definitionEN)}</p>${sense.synonyms?.length?`<div class="synonyms"><strong>Similar:</strong> ${esc(sense.synonyms.join(' · '))}</div>`:''}</div><div class="example"><div class="eyebrow">In a sentence</div><p>${esc(sense.exampleEN)||'No example provided.'}</p>${showChinese&&sense.exampleZH?`<p lang="zh-Hant">${esc(sense.exampleZH)}</p>`:''}</div></section>`;
  }
  function wordCard(w,study=false) {
    const p=getProgress(w.id), senses=study?[w.senses[Math.min(state.senseIndex,w.senses.length-1)]]:w.senses;
    const reveal=!study||state.revealed;
    return `<article class="word-card"><div class="card-top"><span class="eyebrow">${w.senses.length===1?'VOCABULARY':`${w.senses.length} MEANINGS`} · ${esc(titleCase(p.status||'new'))}</span><button class="save-button ${p.bookmarked?'saved':''}" type="button" data-action="save" data-id="${esc(w.id)}" aria-label="${p.bookmarked?'Remove from Saved Words':'Save for later'}">${p.bookmarked?'◆ Saved':'◇ Save for later'}</button></div><div><h2 class="word-title">${esc(w.term)}</h2><div class="pron-row"><span>${esc(w.pronunciation||w.senses[0]?.pronunciation||'')}</span><button type="button" class="speak" data-action="speak" data-id="${esc(w.id)}" aria-label="Pronounce ${esc(w.term)}">◖))</button><span class="small-note">American English</span></div></div><div class="divider"></div>${reveal?`${study&&w.senses.length>1?`<div class="sense-toolbar"><button type="button" data-action="sense-prev" aria-label="Previous meaning" ${state.senseIndex===0?'disabled':''}>‹</button><span>Meaning ${state.senseIndex+1} of ${w.senses.length}</span><button type="button" data-action="sense-next" aria-label="Next meaning" ${state.senseIndex===w.senses.length-1?'disabled':''}>›</button></div>`:''}${senses.map((s,i)=>`${i?'<div class="divider"></div>':''}${senseView(s,state.settings.showChinese)}`).join('')}`:`<div class="hidden-meaning"><div class="bulb">✦</div><h2>What does this word mean?</h2><p>Try to recall it before revealing the answer.</p></div>`}</article>`;
  }
  function empty(icon,title,description,button='',action='start') {
    return `<div class="panel empty"><div class="empty-icon">${icon}</div><h2>${esc(title)}</h2><p>${esc(description)}</p>${button?`<button class="btn primary" type="button" data-action="${action}">${esc(button)}</button>`:''}</div>`;
  }
  function studyPage() {
    const w=currentWord(), finished=state.deck.length>0 && !w;
    const posOptions=unique(state.words.flatMap(x => x.senses.map(s => s.partOfSpeech))).sort();
    const filters=`<div class="study-controls"><label class="select-wrap"><span class="sr-only">Study pool</span><select id="study-mode"><option value="all" ${state.mode==='all'?'selected':''}>All words</option><option value="learning" ${state.mode==='learning'?'selected':''}>Learning</option><option value="saved" ${state.mode==='saved'?'selected':''}>Saved words</option><option value="due" ${state.mode==='due'?'selected':''}>Due for review</option></select></label><label class="select-wrap"><span class="sr-only">Part of speech</span><select id="study-pos"><option value="All">All parts of speech</option>${posOptions.map(p=>`<option value="${esc(p)}" ${state.pos===p?'selected':''}>${esc(POS[p]||p)}</option>`).join('')}</select></label><span class="session-count">${fmt(Math.min(state.position+(w?1:0),state.deck.length))} / ${fmt(state.deck.length)}</span></div>`;
    let body;
    if (w) body=`<div class="panel study-card">${wordCard(w,true)}</div><div class="actions">${!state.revealed?`<button class="btn primary" type="button" data-action="reveal">Reveal meaning</button>`:`<button class="btn gold" type="button" data-action="learning">↻ Keep learning</button><button class="btn primary" type="button" data-action="known">✓ I know this</button>`}<span class="spacer"></span><button class="btn" type="button" data-action="previous" ${state.position===0?'disabled':''}>← Previous</button><button class="btn" type="button" data-action="next">Next word →</button></div>`;
    else body=`${empty(finished?'✓':'◇',finished?'Session complete':'No words in this selection',finished?'Every word in this selection appeared once. Start again for a fresh shuffle.':state.mode==='saved'?'Save a word first, then start a Saved Words session.':'Try another study pool or part of speech.','Start a new session')}${finished?`<div class="actions"><button class="btn" type="button" data-action="previous">← Previous</button></div>`:''}`;
    return `${pageHead('Study','A little practice, every day.',`${state.progress.dailyReviews[todayKey()]||0} / ${state.settings.dailyGoal} today`)}<div class="study">${filters}${body}</div>`;
  }

  function collectionItems() {
    if (state.section==='history') return state.progress.history.filter(entry=>state.byId.has(entry.wordID)).slice(0,state.listLimit).map(entry=>({w:word(entry.wordID),meta:`${entry.action} · ${new Date(entry.date).toLocaleDateString()}`}));
    const source=state.section==='saved'?savedIds().map(word):state.words;
    const q=state.query.trim().toLocaleLowerCase();
    return source.filter(w => w && (state.section!=='library'||state.libraryStatus==='all'||getProgress(w.id).status===state.libraryStatus) && (!q||state.searchIndex.get(w.id).includes(q))).slice(0,state.listLimit).map(w=>({w,meta:w.senses.map(s=>s.meaningZH).filter(Boolean).join(' · ')}));
  }
  function collectionPage() {
    const isSaved=state.section==='saved', isHistory=state.section==='history';
    const title=isSaved?'Saved Words':isHistory?'History':'Library';
    const subtitle=isSaved?'Words you want to keep close.':isHistory?'Your recent study trail.':'Explore the complete TOEIC dictionary.';
    const {count,list:wordList,detail}=collectionParts();
    const total=collectionTotal();
    const search=!isHistory?`<div class="list-tools"><input class="search" id="library-search" type="search" placeholder="Search English or 中文" value="${esc(state.query)}" aria-label="Search words">${!isSaved?`<div class="filter-row">${['all','new','learning','known'].map(x=>`<button type="button" class="chip ${state.libraryStatus===x?'active':''}" data-action="status-filter" data-status="${x}">${esc(titleCase(x))}</button>`).join('')}</div>`:''}</div>`:'';
    const list=`<div class="panel list-pane">${search}${count}${wordList}</div>`;
    return `${pageHead(title,subtitle,`${fmt(total)} ${isHistory?'visits':'words'}`)}<div class="collection ${state.detailOpen?'show-detail':''}">${list}${detail}</div>`;
  }
  function collectionTotal() {
    return state.section==='saved'?savedIds().length:state.section==='history'?state.progress.history.length:state.words.length;
  }
  function collectionParts() {
    const isSaved=state.section==='saved', isHistory=state.section==='history';
    const items=collectionItems();
    if (!items.some(item=>item.w.id===state.selectedId)) state.selectedId=items[0]?.w.id||null;
    const selected=word(state.selectedId);
    const noItems=isSaved?'No saved words yet. Tap “Save for later” on any word.':isHistory?'Words you view will appear here.':'No matches. Try a different search or status.';
    const rows=items.map(({w,meta})=>`<button type="button" class="word-row ${state.selectedId===w.id?'active':''}" data-action="select-word" data-id="${esc(w.id)}"><span class="word-row-top"><strong>${esc(w.term)}</strong>${getProgress(w.id).bookmarked?'<span class="row-mark" aria-label="Saved">◆</span>':''}</span><small>${esc(meta)}</small></button>`).join('');
    const count=`<div class="list-count">${fmt(items.length)} shown · ${fmt(collectionTotal())} ${isHistory?'visits':'words'}</div>`;
    const list=`<div class="word-list">${rows||`<div class="list-empty">${esc(noItems)}</div>`}${items.length===state.listLimit?`<button type="button" class="word-row" data-action="show-more">Show more ↓</button>`:''}</div>`;
    const detail=selected?`<div class="panel detail-pane"><div class="detail-head"><button class="chip detail-back" type="button" data-action="back-list">← Back</button><span class="eyebrow">WORD DETAIL</span><button type="button" class="chip" data-action="set-status" data-id="${esc(selected.id)}" data-status="learning">Learning</button><button type="button" class="chip" data-action="set-status" data-id="${esc(selected.id)}" data-status="known">Known</button></div>${wordCard(selected)}</div>`:`<div class="panel detail-pane">${empty('◇','Select a word','Choose a word from the list to read its meaning and example.')}</div>`;
    return {count,list,detail};
  }
  // Search updates only the result list and detail pane, so the input keeps focus, caret and IME state.
  function renderSearchResults() {
    const pane=root.querySelector('.list-pane');
    if (!pane) { render(); return; }
    const {count,list,detail}=collectionParts();
    pane.querySelector('.list-count').outerHTML=count;
    pane.querySelector('.word-list').outerHTML=list;
    root.querySelector('.detail-pane').outerHTML=detail;
    root.querySelector('.collection')?.classList.toggle('show-detail',state.detailOpen);
  }
  let searchTimer=0;
  function scheduleSearch(value) {
    clearTimeout(searchTimer);
    searchTimer=setTimeout(() => {
      searchTimer=0;
      if (value===state.query) return;
      state.query=value; state.listLimit=80; state.detailOpen=false;
      renderSearchResults();
    },150);
  }
  function flushSearch() {
    if (!searchTimer) return;
    clearTimeout(searchTimer); searchTimer=0;
    const input=document.getElementById('library-search');
    if (input && input.value!==state.query) { state.query=input.value; state.listLimit=80; }
  }
  function progressPage() {
    const known=count('known'),learning=count('learning'),saved=savedIds().length,today=state.progress.dailyReviews[todayKey()]||0;
    const goal=Math.max(1,state.settings.dailyGoal),percent=Math.min(100,Math.round(today/goal*100));
    return `${pageHead('Progress','Small sessions add up.',`${fmt(state.words.length)} words`)}<div class="progress-grid"><div class="panel stat"><div class="eyebrow">TODAY</div><strong>${fmt(today)}</strong><span>of ${fmt(goal)} review goal</span></div><div class="panel stat"><div class="eyebrow">I KNOW THIS</div><strong>${fmt(known)}</strong><span>words learned</span></div><div class="panel stat"><div class="eyebrow">KEEP LEARNING</div><strong>${fmt(learning)}</strong><span>words in practice</span></div><div class="panel stat"><div class="eyebrow">SAVED</div><strong>${fmt(saved)}</strong><span>words for reference</span></div></div><div class="progress-body"><div class="panel"><h2>Today’s practice</h2><div class="meter" role="progressbar" aria-valuenow="${today}" aria-valuemin="0" aria-valuemax="${goal}"><span style="width:${percent}%"></span></div><p>${today>=goal?'Your daily goal is complete. Keep going whenever you like.':`${Math.max(0,goal-today)} more reviews to reach your daily goal.`}</p><button type="button" class="btn primary" data-action="nav" data-section="study">Continue studying</button></div><div class="panel"><h2>Your collection</h2><p><strong>${fmt(known+learning)}</strong> words have a learning status. <strong>${fmt(dueIds().length)}</strong> are due for review now.</p><div class="status-key"><span><b>●</b> Known ${fmt(known)}</span><span><b>◐</b> Learning ${fmt(learning)}</span><span><b>◇</b> Saved ${fmt(saved)}</span></div></div></div>`;
  }
  function settingsPage() {
    return `${pageHead('Settings','Make study feel right for you.')}
      <div class="panel settings-panel"><h2>Study preferences</h2>
        <label class="setting"><div><strong>Hide meanings first</strong><span>Recall the word before you reveal its definition.</span></div><input id="hide-meanings" type="checkbox" ${state.settings.hideMeanings?'checked':''}></label>
        <label class="setting"><div><strong>Show Chinese</strong><span>Include Chinese meanings and sentence translations.</span></div><input id="show-chinese" type="checkbox" ${state.settings.showChinese?'checked':''}></label>
        <label class="setting voice-setting"><div><strong>English voice</strong><span>Try the voices on this device and keep the one you like.</span></div><select id="speech-voice" aria-label="English voice">${voiceOptions()}</select></label>
        <label class="setting"><div><strong>Pronunciation speed</strong><span>Choose a pace that sounds clear to you.</span></div><select id="speech-rate"><option value="0.55" ${state.settings.speechRate===0.55?'selected':''}>Extra slow</option><option value="0.68" ${state.settings.speechRate===0.68?'selected':''}>Comfortable</option><option value="0.84" ${state.settings.speechRate===0.84?'selected':''}>Regular</option></select></label>
        <div class="setting"><div><strong>Hear a sample</strong><span>Listen after changing the voice or speed.</span></div><button class="btn" type="button" data-action="test-speech">▶ Play sample</button></div>
        <label class="setting"><div><strong>Daily review goal</strong><span>Count reviews marked Learning or Known.</span></div><input id="daily-goal" type="number" min="1" max="500" value="${state.settings.dailyGoal}"></label>
        <div class="note-box">Your saved words, history, and progress are kept on this device. They do not sync automatically with your other devices or browsers.</div>
      </div>`;
  }
  function render() {
    if (state.error) { root.innerHTML=`<div class="panel error"><h1>Wordcraft needs attention</h1><p>${esc(state.error)}</p><button class="btn primary" type="button" data-action="retry">Try again</button></div>`; return; }
    const page=state.section==='study'?studyPage():['saved','history','library'].includes(state.section)?collectionPage():state.section==='progress'?progressPage():settingsPage();
    root.innerHTML=shell(page);
  }

  root.addEventListener('click', event => {
    const el=event.target.closest('[data-action]'); if (!el || el.disabled) return;
    const action=el.dataset.action, id=el.dataset.id;
    flushSearch();
    if (['reveal','speak','save','sense-prev','sense-next'].includes(action)) flushPendingVisit();
    if (action==='nav') { state.section=el.dataset.section; state.detailOpen=false; state.query=''; state.listLimit=80; render(); }
    else if (action==='start') startSession();
    else if (action==='previous') move(-1);
    else if (action==='next') move(1);
    else if (action==='reveal') { state.revealed=true; render(); }
    else if (action==='learning') review(false);
    else if (action==='known') review(true);
    else if (action==='save') toggleSave(id);
    else if (action==='speak') speak(word(id)?.term||'');
    else if (action==='test-speech') speak('The meeting begins at nine.');
    else if (action==='sense-prev') { state.senseIndex=Math.max(0,state.senseIndex-1); render(); }
    else if (action==='sense-next') { state.senseIndex=Math.min(currentWord().senses.length-1,state.senseIndex+1); render(); }
    else if (action==='select-word') { state.selectedId=id; state.detailOpen=true; recordVisit(id); render(); }
    else if (action==='back-list') { state.detailOpen=false; render(); }
    else if (action==='status-filter') { state.libraryStatus=el.dataset.status; state.listLimit=80; state.detailOpen=false; render(); }
    else if (action==='set-status') setStatus(id,el.dataset.status);
    else if (action==='show-more') { state.listLimit+=80; render(); }
    else if (action==='retry') location.reload();
  });
  root.addEventListener('change', event => {
    const el=event.target;
    if (el.id==='study-mode') { state.mode=el.value; startSession(); }
    else if (el.id==='study-pos') { state.pos=el.value; startSession(); }
    else if (el.id==='hide-meanings') { state.settings.hideMeanings=el.checked; saveSettings(); render(); }
    else if (el.id==='show-chinese') { state.settings.showChinese=el.checked; saveSettings(); render(); }
    else if (el.id==='speech-rate') { state.settings.speechRate=Number(el.value); saveSettings(); render(); }
    else if (el.id==='speech-voice') { state.settings.voiceKey=el.value; saveSettings(); speak('The meeting begins at nine.'); }
    else if (el.id==='daily-goal') { state.settings.dailyGoal=Math.min(500,Math.max(1,Number(el.value)||20)); saveSettings(); render(); }
  });
  root.addEventListener('input', event => {
    if (event.target.id!=='library-search' || event.isComposing) return;
    scheduleSearch(event.target.value);
  });
  root.addEventListener('compositionend', event => {
    if (event.target.id==='library-search') scheduleSearch(event.target.value);
  });
  document.addEventListener('keydown', event => {
    if (state.section!=='study' || ['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)) return;
    if (event.key==='ArrowLeft') { event.preventDefault(); move(-1); }
    if (event.key==='ArrowRight') { event.preventDefault(); move(1); }
    if (event.key===' ' && !state.revealed) { event.preventDefault(); flushPendingVisit(); state.revealed=true; render(); }
  });

  function registerWebTools() {
    const context=document.modelContext;
    if (!context?.registerTool) return;
    const tools=[
      {
        name:'start_random_study_session', title:'Start random study session',
        description:'Start a fresh shuffled Wordcraft session and show its first TOEIC word.',
        inputSchema:{type:'object',properties:{},additionalProperties:false},
        annotations:{readOnlyHint:false,untrustedContentHint:false},
        execute(input) {
          if (input && Object.keys(input).length) throw new Error('No arguments are accepted.');
          if (!state.words.length) throw new Error('Dictionary is still loading.');
          state.section='study'; state.mode='all'; state.pos='All'; startSession();
          const w=currentWord(); return {word:w.term,pronunciation:w.pronunciation,total:state.deck.length};
        }
      },
      {
        name:'save_word_for_later', title:'Save a word for later',
        description:'Add an existing TOEIC word to Saved Words on this device.',
        inputSchema:{type:'object',properties:{wordId:{type:'string'}},required:['wordId'],additionalProperties:false},
        annotations:{readOnlyHint:false,untrustedContentHint:false},
        execute(input) {
          if (!input || typeof input.wordId!=='string' || !word(input.wordId)) throw new Error('Choose an existing word ID.');
          const p={...getProgress(input.wordId),bookmarked:true};
          state.progress.words[input.wordId]=p; saveProgress(); render();
          return {word:word(input.wordId).term,saved:true};
        }
      }
    ];
    for (const tool of tools) Promise.resolve(context.registerTool(tool)).catch(()=>{});
  }

  function mergeProgress(a,b) {
    const time=p => p.lastReviewed?Date.parse(p.lastReviewed):0;
    const rank={new:0,learning:1,known:2};
    const base=time(a)!==time(b)?(time(a)>time(b)?a:b):((rank[a.status]||0)>=(rank[b.status]||0)?a:b);
    return {...base,bookmarked:Boolean(a.bookmarked||b.bookmarked),reviewCount:(a.reviewCount||0)+(b.reviewCount||0)};
  }
  function migrateRenamedWords() {
    let changed=false;
    for (const [from,to] of Object.entries(ID_ALIASES)) {
      const moved=state.progress.words[from];
      if (!moved) continue;
      const existing=state.progress.words[to];
      state.progress.words[to]=existing?mergeProgress(moved,existing):moved;
      delete state.progress.words[from]; changed=true;
    }
    for (const entry of state.progress.history) if (ID_ALIASES[entry.wordID]) { entry.wordID=ID_ALIASES[entry.wordID]; changed=true; }
    if (changed) saveProgress();
  }

  async function boot() {
    try {
      db=await openDB();
      const [savedProgress,savedSettings]=await Promise.all([readDB('progress'),readDB('settings')]);
      if (savedProgress?.schemaVersion===1) state.progress={...state.progress,...savedProgress};
      migrateRenamedWords();
      if (savedSettings) {
        state.settings={...state.settings,...savedSettings};
        if (!savedSettings.speechVersion) {
          const slower={0.7:0.55,0.88:0.68,1:0.84};
          state.settings.speechRate=slower[savedSettings.speechRate]??0.68;
          state.settings.speechVersion=2;
          saveSettings();
        }
      }
      const response=await fetch('./dictionary.json');
      if (!response.ok) throw new Error(`Dictionary request failed (${response.status}).`);
      state.words=await response.json();
      state.byId=new Map(state.words.map(w=>[w.id,w]));
      state.searchIndex=new Map(state.words.map(w=>[w.id,[w.term,...w.senses.flatMap(s=>[s.meaningZH,s.definitionEN,...(s.synonyms||[])])].join(' ').toLocaleLowerCase()]));
      startSession(false);
      registerWebTools();
      if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
    } catch (error) { state.error=`The dictionary could not be opened. ${error.message} Check your connection, then try again.`; render(); }
  }
  boot();
})();
