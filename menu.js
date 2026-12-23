// Het standaardmenu en de twee lokale alternatieven gebruiken dezelfde bibliotheek.
window.installMenu = ({layout, tags, categories, gamesIn, favorites, toggleFavorite}) => {
  const $ = id => document.getElementById(id);
  const hub = $('hub-screen');
  const main = $('carousel-track');
  const wrapper = main.parentElement;
  const board = layout === 'spelbord', show = layout === 'spotlight';
  const topics = tags.filter(t => t[2]);
  const all = gamesIn('all');
  const game = id => all.find(g => g.id === id);
  const icons = {
    play:'<path d="M5 4Q5 1 8 3L21 11Q23 12 21 13L8 21Q5 23 5 20Z" fill="currentColor" stroke="none"/>',
    star:'<path d="m12 2 3 6.4 7 1-5 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-5 7-1z" fill="currentColor"/>',
    new:'<path d="M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6"/>',
    all:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    fav:'<path d="M12 21 3.8 13C-2 6.8 6.1-.3 12 6.2 17.9-.3 26 6.8 20.2 13Z"/>',
    qr:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM21 14v4m-7 3h2m4 0h1"/>',
    players:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 5 0 0 1 14 0v1M16 5a3 3 0 0 1 0 6m2 3q4 1 4 6"/>',
    options:'<path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
    back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
    arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
    next:'<path d="m9 5 7 7-7 7"/>', prev:'<path d="m15 5-7 7 7 7"/>',
    search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
    layouts:'<rect x="2.5" y="4" width="19" height="16" rx="3"/><path d="M3 9h18M10 10v10"/>',
    shuffle:'<path d="M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-8q1-1 3-1h3m-3-3 3 3-3 3"/>',
    bolt:'<path d="M14 2 4 14h7l-1 8 10-12h-7z" fill="currentColor"/>'
  };
  const icon = key => `<svg class="mi" aria-hidden="true" viewBox="0 0 24 24">${icons[key]}</svg>`;
  const step = n => `<button class="step" data-step="${n}" aria-label="${n<0?'Vorig':'Volgend'} spel">${icon(n<0?'prev':'next')}</button>`;
  const heart = g => `<button class="save" aria-label="Favoriet · ${g.title}" data-save="${g.id}" aria-pressed="${favorites.has(g.id)}">${icon('fav')}</button>`;
  const actions = g => `<div class="game-actions"><button class="go" data-play="${g.id}">${icon('play')}Spelen</button>${heart(g)}</div>`;
  const shuffle = `<button class="random" data-random>${icon('shuffle')}Verras me</button>`;
  const topicArt = id => `<svg aria-hidden="true" viewBox="0 0 96 84">${categories[id][1]}</svg>`;
  const art = id => {
    if(show)return Spotlight.art(id);
    if(id==='tijdbom')return '<img src="layouts/tijdbom.webp" alt="">';
    if(id==='minigolf')return '<img class="course" src="layouts/minigolf.webp" alt="">';
    if(id==='tekenen'||id==='zeeslag'||id==='wieZou'||id==='kwartet'||id==='tekenketting'||id==='emojiQuiz')
      return `<img src="layouts/${id}.svg" alt="">`;
    return GAME_ART[id] || topicArt('arcade');
  };

  // Bestaande knoppen behouden hun luisteraars, kamertoestand en sneltoetsen.
  hub.dataset.menu = layout;
  const head = hub.querySelector('.top-bar');
  head.className = 'menu-head';
  const home = $('btn-home');
  home.className = 'menu-logo';
  home.innerHTML = '<img src="assets/ready.svg" alt=""><span>ARE YOU<strong>READY<b>?</b></strong></span>';
  const people = $('players-btn'), qr = $('qr-status-btn');
  people.innerHTML = icon('players')+'<span>Spelers</span>';
  qr.innerHTML = icon('qr')+'<span>QR koppelen</span>';
  people.setAttribute('aria-label','Spelers');
  qr.setAttribute('aria-label','QR koppelen');
  const mode = $('global-mode-toggle-btn'), sound = $('sound-toggle-btn'), leave = $('hub-leave-room-btn');
  head.replaceChildren(home);
  head.insertAdjacentHTML('beforeend',`
    <a class="layout-link" href="../KIES LAYOUT.html" aria-label="Layouts vergelijken">${icon('layouts')}<span>Layouts</span></a>
    <div class="menu-buttons"><button popovertarget="menu-options" aria-label="Instellingen">${icon('options')}</button></div>
    <div id="menu-options" popover>
      <label>Geluid</label><label>Spelmodus</label>
      <button data-info>18+ · Spelinfo en privacy</button>
    </div>`);
  head.querySelector('.menu-buttons').prepend(leave,people,qr);
  if(location.protocol!=='file:')head.querySelector('.layout-link').remove();
  const options = $('menu-options');
  options.querySelectorAll('label')[0].append(sound);
  options.querySelectorAll('label')[1].append(mode);
  options.querySelector('[data-info]').onclick=()=>{
    options.hidePopover();
    document.querySelector('.ready-foot [data-about]').click();
  };
  wrapper.onclick = null;
  wrapper.classList.remove('library');
  main.className='menu-main';
  main.replaceChildren();
  $('carousel-dots').replaceChildren();

  const features=['minigolf','tijdbom','tekenen'];
  const order=['tijdbom','tekenen','minigolf','zeeslag','wieZou','kwartet','tekenketting','emojiQuiz','plinko','domino'];
  const reels=[...order.map(game),...all.filter(g=>!order.includes(g.id))];
  const colors = ['#ff6378','#a374ff','#42d1a5','#449bff','#ffba49','#ff7b32','#f56ec1','#26cee4','#9567ff','#61b6ee'];
  const tint = id => show?Spotlight.color(id):colors[order.indexOf(id)] || game(id).color;
  let index=0, category='all', page='', list=all;
  function paintFeature(){
    const g=game(features[index]);
    $('feature').dataset.feature=g.id;
    $('feature').innerHTML=`<div class="hero-copy">
      <div class="hero-label">${icon('star')}Uitgelicht</div>
      <h1>${g.title}</h1><p>${g.sub}</p>${actions(g)}</div>
      ${index?`<div class="feature-art" aria-hidden="true">${art(g.id)}</div>`:''}`;
    $('feature-controls').querySelectorAll('i').forEach((el,k)=>el.classList.toggle('on',k===index));
  }

  function paintBoard(){
    page='topics';
    const shades=['#ff9bba','#80e4c4','#bbabff','#ffc263','#84cfff','#ffe76c','#8be3ed','#ffa38a'];
    main.innerHTML=`<section class="board">
      <h1><span>Wat spelen we?</span></h1>
      <nav class="boards" aria-label="Categorieën">${topics.map(([id,title],i)=>`
        <button data-topic="${id}" style="--paper:${shades[i]};--turn:${[-7,6,-5,9,6,-9,-6,5][i]}deg">
          <small>${gamesIn(id).length} spellen</small><span class="sticker">${topicArt(id)}</span>
          <strong>${title}</strong>${icon('arrow')}
        </button>`).join('')}</nav>
      <div class="board-tools">${tags.filter(t=>!t[2]).map(([id,title])=>`
        <button data-topic="${id}">${icon(id)}${title}</button>`).join('')}${shuffle}</div>
    </section>`;
    wrapper.scrollTop=0;
    list=all;
  }

  function paintCatalog(id='all'){
    page='catalog';
    category=id;
    const back=board||show;
    main.innerHTML=`${back?'':`<section class="feature-wrap">
        <div id="feature" aria-live="polite"></div>
        <div id="feature-controls">${step(-1)}<span>${features.map(()=>'<i></i>').join('')}</span>${step(1)}</div>
      </section>`}
      <section class="catalog">
        <div class="catalog-line">
          ${back?`<button class="back" data-back aria-label="${board?'Terug naar categorieën':'Terug naar Spotlight'}">${icon('back')}</button>`:''}
          <h2 tabindex="-1">${board?tags.find(t=>t[0]===category)[1]:'Spellen'} <small id="found" aria-live="polite"></small></h2>
          <label class="find">${icon('search')}<input type="search" autocomplete="off" placeholder="Zoeken" aria-label="Zoek een spel"></label>
          ${shuffle}
        </div>
        ${board?'':`<nav class="filters" aria-label="Filter spellen">
          ${tags.map(([key,title,ids])=>`<button data-cat="${key}" aria-pressed="${key===category}" aria-label="${title}">
            ${ids?'':icon(key)}<span>${key==='all'?'Alles':title}</span></button>`).join('')}
          <select aria-label="Categorie">
            <option value="" disabled>Categorie</option>
            ${topics.map(([key,title])=>`<option value="${key}">${title}</option>`).join('')}
          </select>
        </nav>`}
        <div class="results"></div>
      </section>`;
    if(!back)paintFeature();
    main.querySelector('input').oninput=paintResults;
    if(!board){
      const chooser=main.querySelector('select');
      chooser.value='';
      chooser.onchange=()=>filterBy(chooser.value);
    }
    wrapper.scrollTop=0;
    paintResults();
  }
  function filterBy(id){
    category=id;
    main.querySelectorAll('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cat===id)));
    main.querySelector('select').value=categories[id]?id:'';
    paintResults();
  }
  function paintResults(){
    list=gamesIn(category,main.querySelector('input').value);
    $('found').textContent=list.length;
    main.querySelector('.random').disabled=!list.length;
    main.querySelector('.results').innerHTML=list.map(g=>`<article style="--tint:${tint(g.id)}">
        <button class="tile" data-choose="${g.id}">
          <span class="cover" aria-hidden="true">${art(g.id)}</span>
          <strong>${g.title}</strong>
        </button>${heart(g)}</article>`).join('') || `<div class="nothing">
        <strong>${category==='fav'&&!favorites.size?'Nog geen favorieten':'Geen spellen gevonden'}</strong>
        <p>${category==='fav'&&!favorites.size?'Tik op het hartje bij een spel om het hier te bewaren.':'Probeer een andere zoekterm of bekijk alle spellen.'}</p>
        <button data-topic="all">Alle spellen</button></div>`;
  }

  function paintShow(){
    page='reel';
    list=reels;
    main.innerHTML=`<section class="showcase">
      <div id="on-stage" aria-live="polite"></div>
      <section class="pick">
        <div class="pick-head"><button data-topic="all">${icon('all')}Alle spellen</button>
          <span id="position"></span>${shuffle}</div>
        <div class="controls">${step(-1)}
          <div class="reel">${reels.map(g=>`<button data-select="${g.id}" style="--tint:${tint(g.id)}" aria-label="${g.title}" title="${g.title}">
            <span class="cover" aria-hidden="true">${art(g.id)}</span></button>`).join('')}</div>
          ${step(1)}</div>
      </section>
    </section>`;
    let x,y;
    const stage=$('on-stage');
    stage.addEventListener('touchstart',e=>{
      x=e.touches[0].clientX;
      y=e.touches[0].clientY;
    },{passive:true});
    stage.addEventListener('touchend',e=>{
      const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
      if(Math.abs(dx)>Math.max(50,Math.abs(dy)*1.5))move(dx>0?-1:1);
    },{passive:true});
    wrapper.scrollTop=0;
    paintStage();
  }
  function paintStage(){
    const g=reels[index];
    const kind=topics.find(([,,ids])=>ids.split(' ').includes(g.id));
    const words=g.title.split(' ');
    const title=words.length>1&&g.title.length<=17&&words.at(-1).length<=7
      ?words.slice(0,-1).join(' ')+' <em>'+words.at(-1)+'</em>':g.title;
    hub.style.setProperty('--beam',tint(g.id));
    $('on-stage').innerHTML=`<div class="star-art" aria-hidden="true">${art(g.id)}</div>
      <div class="show-copy"><div class="show-label">${icon('bolt')}${[...new Set([kind?.[1],g.badge].filter(Boolean))].join(' · ')}</div>
        <h1 class="${g.title.length>18?'long':''}">${title}</h1><p>${g.sub}</p>${actions(g)}</div>`;
    $('position').textContent=`${String(index+1).padStart(2,'0')} / ${reels.length}`;
    const rail=main.querySelector('.reel');
    rail.querySelector('[aria-current]')?.removeAttribute('aria-current');
    const chosen=rail.children[index];
    chosen.setAttribute('aria-current','true');
    centerSelection();
  }
  function centerSelection(){
    const rail=main.querySelector('.reel');
    if(!rail?.clientWidth)return;
    const chosen=rail.children[index];
    rail.scrollLeft=chosen.offsetLeft-(rail.clientWidth-chosen.offsetWidth)/2;
  }
  if(show)new ResizeObserver(centerSelection).observe(hub);
  function move(delta){
    const size=show?reels.length:features.length;
    index=(index+size+delta)%size;
    if(show)paintStage();else paintFeature();
  }
  function select(id){
    if(!show)return openSetup(id);
    index=reels.findIndex(g=>g.id===id);
    if(page==='reel')paintStage();else paintShow();
  }

  main.onclick=e=>{
    const button=e.target.closest('button');
    if(!button)return;
    const d=button.dataset;
    if(d.play)return openSetup(d.play);
    if(d.choose||d.select)return select(d.choose||d.select);
    if(d.step)return move(Number(d.step));
    if('random' in d && list.length){
      const pool=show&&list.length>1?list.filter(g=>g!==reels[index]):list;
      return select(pool[Math.floor(Math.random()*pool.length)].id);
    }
    if(d.topic){
      paintCatalog(d.topic);
      main.querySelector('h2').focus({preventScroll:true});
    }
    if('back' in d){
      if(board)paintBoard();else paintShow();
      main.querySelector(`[data-topic="${category}"]`)?.focus({preventScroll:true});
    }
    if(d.cat)filterBy(d.cat);
    if(d.save){
      toggleFavorite(d.save);
      main.querySelectorAll(`[data-save="${d.save}"]`).forEach(b=>b.setAttribute('aria-pressed',String(favorites.has(d.save))));
      if(page==='catalog'&&category==='fav')paintResults();
    }
  };
  document.addEventListener('keydown',e=>{
    if(!hub.classList.contains('active') || document.querySelector('dialog[open],.modal-backdrop.open,:popover-open') ||
      e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,textarea'))return;
    if(e.key==='Escape')main.querySelector('[data-back]')?.click();
    if(page==='reel' && (e.key==='ArrowRight'||e.key==='ArrowLeft')){
      e.preventDefault();
      move(e.key==='ArrowRight'?1:-1);
      if(e.target.closest('.reel'))main.querySelector('[aria-current]').focus({preventScroll:true});
    }
  });
  const query=new URLSearchParams(location.search);
  if(query.has('layout')&&location.protocol==='file:'&&!query.has('r')){
    document.title=`${layout[0].toUpperCase()+layout.slice(1)} · Are You Ready?`;
    showScreen('hub-screen');
  }
  if(show)Spotlight.onSelect=id=>{
    index=reels.findIndex(g=>g.id===id);
    if(index<0)index=0;
    if(page==='reel')paintStage();
  };
  if(board)paintBoard();else if(show)paintShow();else paintCatalog();
};
