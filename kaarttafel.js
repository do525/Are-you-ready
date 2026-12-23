/* Beide kaartspellen delen de tafel, de afgeschermde overdracht en de handbewegingen. */
window.Kaarttafel=(()=>{
  const {act,btn,esc,finish,name,person,range,register,render,shuffle}=Festival;
  const suits={H:['♥','Harten'],D:['♦','Ruiten'],S:['♠','Schoppen'],C:['♣','Klaveren']};
  const suit=s=>`<span class="ct-suit ${s==='H'||s==='D'?'red':''}">${suits[s][0]} ${suits[s][1]}</span>`;
  const effects={2:'Twee pakken',7:'Twee pakken',8:'Beurt overslaan',11:'Kies de soort',14:'Draai de richting om'};
  const legal=(d,c)=>!d.pendingSuit&&(d.pendingDraw?[2,7].includes(c.val):c.val===11||c.suit===d.suit||c.val===d.top.val);
  const back='<span class="ct-card ct-back" aria-hidden="true"><i>★</i></span>';
  const fan=`<span class="ct-backs" aria-hidden="true">${back.repeat(3)}</span>`;
  const count=n=>n+(n===1?' kaart':' kaarten');
  const label=c=>c.suitName+' '+c.txt;
  const pips={
    2:[[2,1],[2,5]],3:[[2,1],[2,3],[2,5]],
    4:[[1,1],[3,1],[1,5],[3,5]],6:[[1,1],[3,1],[1,3],[3,3],[1,5],[3,5]],
    9:[[1,1],[3,1],[1,2.3],[3,2.3],[1,3.7],[3,3.7],[1,5],[3,5],[2,3]]
  };
  pips[5]=[...pips[4],[2,3]];pips[7]=[...pips[6],[2,2]];pips[8]=[...pips[7],[2,4]];
  pips[10]=[...pips[9].slice(0,8),[2,1.7],[2,4.3]];
  function face(c){
    const corner=`<span class="ct-rank">${c.txt}<b>${c.sym}</b></span>`;
    const center=pips[c.val]?pips[c.val].map(([x,y])=>`<i style="left:${x*21+8}%;top:${y*16+2}%;${y>3?'transform:rotate(180deg)':''}">${c.sym}</i>`).join(''):
      `<b class="ct-court">${c.val===14?c.sym:['♞','♛','♚'][c.val-11]}${c.val===14?'':`<small>${c.sym}</small>`}</b>`;
    return `<span class="ct-face ${c.color}" aria-hidden="true">${corner}${center}${corner}</span>`;
  }
  const qname=(g,k)=>g[k>>2][1+k%4].split(' ')[1];
  const art=k=>`<span aria-hidden="true" class="ct-art atlas${1+(k>>4)}" style="background-position:${(k%4)*100/3}% ${((k>>2)%4)*100/3}%"></span>`;
  const groupTints=['#00855f','#d93751','#4b4ccb','#c76408','#156da5','#007b96','#9d3489','#b03c19'];
  function illustration(groups,k){
    const j=k>>2;
    return `<span class="ct-illustration" style="--ink:${groupTints[j]}">
      <b>${String.fromCharCode(65+j)}${1+k%4}</b><small>${groups[j][0]}</small>
      ${art(k)}<strong>${qname(groups,k)}</strong><span>${range(4).map(n=>n===k%4?'●':'○').join(' ')}</span></span>`;
  }
  function others(d,t){
    return `<div class="ct-others">${d.counts.map((n,i)=>{
      if(i===d.turn)return '';
      const tag=d.sets?' · '+d.sets[i].length+' ★':'';
      const info=`${fan}<span>${name(i)}<small>${count(n)}${tag}</small></span>`;
      return d.sets&&n?`<button type="button" class="${i===t.target?'ct-target':''}" data-target="${i}" aria-pressed="${i===t.target}">${info}</button>`:`<span>${info}</span>`;
    }).join('')}</div>`;
  }
  function pile(d,can){
    const open=`<span class="ct-card ct-top" aria-label="Bovenste kaart, ${label(d.top)}">${face(d.top)}</span>`;
    return `<div class="ct-piles">
      <div>${can?`<button class="ct-draw" data-op="draw" aria-label="Pak ${count(d.pendingDraw||1)}">${back}</button>`:back}
      <small>${can?'Pak '+(d.pendingDraw||1):'Trekstapel'}</small></div>
      <div>${open}<small>${suit(d.suit)}</small></div>
    </div>`;
  }
  function cover(d,wait){
    const stock=d.stockCount?' · '+d.stockCount+' in de pot':'';
    return `<div class="ct-cover">
      ${d.sets?`<div class="ct-dealt">${fan}</div>`:pile(d,false)}
      <div><h2>${person(d.turn)}</h2>
      <div class="ct-status">${count(d.counts[d.turn])}${d.sets?stock+' · '+d.sets[d.turn].length+' ★':''}</div>
      ${d.message?`<div class="ct-caption">${esc(d.message)}</div>`:''}</div>
      <div class="ct-gate">${wait?`<p role="status">${wait}</p>`:
        `<p>Geef het scherm aan ${name(d.turn)}.</p>${btn('Toon mijn kaarten','show','','main')}`}</div>
    </div>`;
  }
  function hand(d,cards,t,groups){
    const n=cards.length;
    return `<div class="ct-player"><div class="ct-line"><b>Jouw hand · ${n}</b>
      ${groups?`<span>${d.sets[d.turn].length} ★${d.stockCount?' · Pot '+d.stockCount:''}</span>`:''}
      <button data-op="spread" aria-pressed="${!!t.spread}">${t.spread?'Waaier':'Alle kaarten'}</button>
      </div>
      <div class="ct-scroll${t.spread?' ct-spread':''}"><div class="ct-hand" style="--n:${n}">
      ${cards.map((c,i)=>{
        const id=groups?c:i, selected=t.selected===id, ok=groups||legal(d,c);
        const pos=(2*i-n+1)/Math.max(1,n-1);
        const desc=groups?groups[c>>2][0]+', '+qname(groups,c):label(c)+(effects[c.val]?', '+effects[c.val]:'');
        return `<button type="button" class="ct-card" data-op="${groups?'group':'pick'}" data-v="${id}" aria-label="${desc}" aria-pressed="${selected}"
          ${ok?'':'disabled'} style="--angle:${pos*11}deg;--arc:${pos*pos*12}px;--i:${i}">
          ${groups?illustration(groups,c):face(c)}</button>`;
      }).join('')}</div></div></div>`;
  }
  function quartet(d,p,t,groups){
    if(d.result)return `<div class="fp-chips">${d.sets.map((a,i)=>`<span>${person(i)} · ${a.length} ★ ${a.join(', ')}</span>`).join('')}</div>`;
    t.selected??=p.hand[0];t.group??=t.selected>>2;
    t.target??=d.counts.findIndex((n,i)=>n&&i!==d.turn);
    const missing=range(4).map(n=>4*t.group+n).filter(k=>!p.hand.includes(k));
    return `<div class="ct-table">
      <div class="ct-board">${others(d,t)}
      <div class="ct-question"><label>Vraag aan <select aria-label="Vraag aan">${d.counts.map((n,i)=>i===d.turn||!n?'':`<option value="${i}" ${i===t.target?'selected':''}>${name(i)} · ${count(n)}</option>`).join('')}</select></label>
      <h3>${groups[t.group][0]} · ${4-missing.length}/4</h3>
      <div class="ct-missing">${missing.map(k=>`<button type="button" data-op="ask" data-v="${k}" aria-label="Vraag om ${qname(groups,k)}">${art(k)}${qname(groups,k)}</button>`).join('')}</div></div>
      <div class="ct-caption" role="status">${esc(d.message||'Tik op de kaart die je wilt vragen.')}</div></div>
      <div class="ct-seat">${hand(d,p.hand,t,groups)}<div class="ct-help">Tik op je hand om een groep te kiezen.</div></div>
    </div>`;
  }
  function pesten(d,p,t){
    if(d.result)return pile(d,false);
    const selected=p.hand[t.selected];
    const caption=d.pendingDraw?'Stapel met een 2 of 7, of pak '+d.pendingDraw+'.':
      selected?effects[selected.val]||'Leg deze kaart op de stapel.':
      p.hand.some(c=>legal(d,c))?t.spread?'Tik op de kaart die je wilt spelen.':'Tik op een kaart of schuif hem omhoog.':'Geen zet mogelijk. Pak een kaart.';
    return `<div class="ct-table">
      <div class="ct-board">${others(d)}${pile(d,!d.pendingSuit)}
      <div class="ct-caption" role="status">${d.pendingSuit?'Boer gespeeld. Kies de nieuwe soort.':caption}</div></div>
      <div class="ct-seat">${d.pendingSuit?
        `<div class="ct-suits">${Object.keys(suits).map(s=>btn(suit(s),'suit',s)).join('')}</div>`:
        `${hand(d,p.hand,t)}<div class="ct-controls">
        ${btn('Pak '+count(d.pendingDraw||1),'draw','','',false)}
        ${btn(selected?'Speel '+selected.txt+selected.sym:'Speel kaart','confirm','','main',!selected)}</div>`}
      </div></div>`;
  }
  function refresh(t,root){
    t.scroll=root.querySelector('.ct-scroll').scrollLeft;
    t.focus=document.activeElement?.dataset.op;
    render();
  }
  function toggle(t,root,op){
    if(op==='spread'){t.spread=!t.spread;refresh(t,root);}
  }
  function mount(d,p,t,can,root){
    if(!can)return;
    const picker=root.querySelector('select');
    if(picker){
      const seats=root.querySelector('.ct-others');
      picker.onchange=()=>{
        t.target=Number(picker.value);
        seats.querySelectorAll('button').forEach(b=>{
          const selected=Number(b.dataset.target)===t.target;
          b.classList.toggle('ct-target',selected);
          b.setAttribute('aria-pressed',String(selected));
          if(selected)seats.scrollLeft=b.offsetLeft-seats.offsetLeft;
        });
      };
      seats.onclick=e=>{
        const target=e.target.closest('button');
        if(target){picker.value=target.dataset.target;picker.onchange();}
      };
    }
    const rail=root.querySelector('.ct-scroll');
    if(!rail)return;
    rail.scrollLeft=t.scroll||0;
    const picked=rail.querySelector('[aria-pressed=true]');
    if(picked&&!t.spread){
      const delta=picked.getBoundingClientRect().left-rail.getBoundingClientRect().left;
      if(delta<6)rail.scrollLeft+=delta-8;
      if(delta+picked.offsetWidth>rail.clientWidth-6)rail.scrollLeft+=delta+picked.offsetWidth-rail.clientWidth+8;
    }
    if(t.focus)(t.focus==='spread'?root.querySelector('[data-op=spread]'):picked)?.focus({preventScroll:true});
    if(d.sets)return;
    // De kaart volgt de vinger buiten de scrollstrook. De kopie verdwijnt ook bij een beurtwissel.
    let floating;
    const discard=root.querySelector('.ct-top');
    const clear=()=>{
      floating?.remove();floating=null;
      discard.classList.remove('ct-accept');
      rail.querySelector('.ct-moving')?.classList.remove('ct-moving');
    };
    rail.onpointerdown=e=>{
      const b=e.target.closest('button:not(:disabled)');
      if(!b||e.button!==0||!e.isPrimary||t.spread)return;
      const x=e.clientX,y=e.clientY,start=b.getBoundingClientRect();
      const committed=ev=>y-ev.clientY>48&&Math.abs(ev.clientX-x)<(y-ev.clientY)*1.5;
      b.setPointerCapture(e.pointerId);
      b.onpointermove=ev=>{
        if(ev.pointerId!==e.pointerId)return;
        if(!floating){
          if(y-ev.clientY<10||Math.abs(ev.clientX-x)>y-ev.clientY)return;
          floating=document.createElement('span');
          floating.className='ct-card ct-floating';
          floating.setAttribute('aria-hidden','true');
          floating.style.left=start.left+'px';floating.style.top=start.top+'px';
          floating.innerHTML=b.innerHTML;
          root.append(floating);
          b.classList.add('ct-moving');
        }
        floating.style.transform=`translate3d(${ev.clientX-x}px,${ev.clientY-y}px,0) rotate(-4deg) scale(1.05)`;
        discard.classList.toggle('ct-accept',committed(ev));
      };
      b.onpointerup=b.onpointercancel=b.onlostpointercapture=ev=>{
        if(ev.pointerId!==e.pointerId)return;
        b.onpointermove=b.onpointerup=b.onpointercancel=b.onlostpointercapture=null;
        if(!floating)return;
        clear();
        if(ev.type==='pointerup'){
          // Een losgelaten veeg mag niet ook nog als tik worden afgehandeld.
          const swallow=click=>click.stopPropagation();
          b.addEventListener('click',swallow,{once:true});
          setTimeout(()=>b.removeEventListener('click',swallow),350);
          if(committed(ev)){
            Playfield.cue('card');
            act('play',Number(b.dataset.v));
          }
        }
      };
    };
    return clear;
  }

  function update(d,s){
    d.counts=s.seats.map(p=>p.hand.length);
    d.top=s.discard.at(-1);
    d.stockCount=s.stock.length;
    d.label=d.pendingDraw?'Pak '+d.pendingDraw+' of stapel':(d.direction===1?'↻ ':'↺ ')+'Ronde '+d.round;
  }
  function draw(s,hand,n){
    let taken=0;
    while(taken<n){
      if(!s.stock.length)s.stock=shuffle(s.discard.splice(0,s.discard.length-1));
      if(!s.stock.length)break;
      hand.push(s.stock.pop());taken++;
    }
    return taken;
  }
  register('pesten',{
    cover,view:pesten,mount,
    init(d,s){
      d.cover=true;d.direction=1;d.pendingDraw=0;d.pendingSuit=false;d.passes=0;
      const packs=Math.ceil((7*d.n+2)/52);
      s.stock=shuffle(range(packs).flatMap(()=>createDeck52()));
      s.discard=s.stock.splice(s.stock.findIndex(c=>!effects[c.val]),1);
      s.seats=range(d.n).map(()=>({hand:s.stock.splice(0,7)}));
      d.suit=s.discard[0].suit;update(d,s);
    },
    local(d,p,t,op,v,root){
      if(op==='pick'){
        if(t.selected===+v)act('play',+v);
        else{t.selected=+v;refresh(t,root);}
      }else if(op==='confirm')act('play',t.selected);
      else if(op==='spread')toggle(t,root,op);
      else return false;
      return true;
    },
    play(d,s,op,v){
      const hand=s.seats[d.turn].hand;
      let step=1;
      if(d.pendingSuit){
        if(op!=='suit'||typeof v!=='string'||!Object.hasOwn(suits,v))return;
        d.suit=v;d.pendingSuit=false;d.message='De nieuwe soort is '+suits[v][1]+'.';
      }else if(op==='draw'){
        const n=draw(s,hand,d.pendingDraw||1);
        d.passes=n?0:d.passes+1;
        d.message=n?count(n)+' gepakt.':'De stapel is leeg.';
        d.pendingDraw=0;
        if(d.passes>=d.n&&!s.seats.some(p=>p.hand.some(c=>legal(d,c)))){
          finish(d,[],'Gelijkspel','Niemand kan nog een kaart leggen.');return true;
        }
      }else if(op==='play'){
        if(!Number.isInteger(v)||v<0||!hand[v]||!legal(d,hand[v]))return;
        const [c]=hand.splice(v,1);
        s.discard.push(c);d.suit=c.suit;d.passes=0;
        d.message=label(c)+' gespeeld.';
        if(!hand.length){
          update(d,s);finish(d,[d.turn],'Gewonnen!','De laatste kaart is gespeeld.');return true;
        }
        if([2,7].includes(c.val)){
          d.pendingDraw+=2;d.message='Pak '+d.pendingDraw+' of stapel met een 2 of 7.';
        }
        if(c.val===8){step=2;d.message='Acht! Eén speler overgeslagen.';}
        if(c.val===14){d.direction*=-1;d.message='Aas! De richting is omgedraaid.';}
        if(c.val===11){d.pendingSuit=true;step=0;d.message='Kies een nieuwe soort.';}
      }else return;
      d.turn=(d.turn+step*d.direction+d.n)%d.n;
      update(d,s);
      return true;
    }
  });
  return {cover,quartet,mount,refresh,toggle,face};
})();
