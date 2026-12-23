/* Slokkenrit deelt de bedrukte kaarten met Pesten. De gedekte kaarten blijven bij de spelleider. */
window.Slokkenrit=(()=>{
  const esc=Festival.esc;
  const rows=[[0,1,2,3],[4,5,6],[7,8],[9]];
  const label=c=>c.suitName+' '+c.txt;
  const card=c=>c
    ?`<span class="ct-card" role="img" aria-label="${label(c)}">${Kaarttafel.face(c)}</span>`
    :'<span class="ct-card ct-back" aria-hidden="true"><i>★</i></span>';
  const sips=n=>n+(n===1?' slok':' slokken');
  const many=n=>n>4?'many':'few';
  function hands(players,{active=-1,target=null,mayPlay=()=>false}={}){
    const prelim=target===null;
    const seat=(p,i)=>{
      const matches=!prelim&&mayPlay(i);
      const items=p.cards.map((c,j)=>{
        const match=matches&&c.val===target;
        const face=`<b>${c.txt}</b><span>${c.sym}</span>`;
        const attr=`class="sr-mini ${c.color}${match?' sr-match':''}" aria-label="${esc(p.name)}, ${label(c)}${match?', past op de piramide':''}"`;
        return prelim?`<span ${attr}>${face}</span>`:
          `<button ${attr} data-sr-player="${i}" data-sr-index="${j}" data-op="place" ${match?`onclick="srMove('play',${i},${j})"`:'aria-disabled="true"'}>${face}</button>`;
      });
      if(prelim)while(items.length<4)items.push('<span class="sr-mini sr-slot"></span>');
      return `<article class="sr-seat${matches?' sr-ready':''}${active===i?' sr-active':''}">
        <div class="sr-person"><span>${esc(p.avatar)}</span><strong>${esc(p.name)}</strong></div>
        <div class="sr-miniatures">${items.join('')||'<span class="sr-out">✓ Uitgespeeld</span>'}</div>
      </article>`;
    };
    const seats=players.map(seat),mid=Math.ceil(players.length/2);
    return `<div class="sr-hands ${many(players.length)}" aria-label="Kaarten per speler">
      <div class="sr-bank">${seats.slice(0,mid).join('')}</div>
      <div class="sr-bank">${seats.slice(mid).join('')}</div>
    </div>`;
  }

  function table(players,pile,goToBus,firstNote=''){
    const revealed=new Set(),passed=new Set(),played=pile.map(()=>[]);
    const remote=!!window.roomEngine?.connected;
    const stage=document.getElementById('game-stage');
    let latest=-1, pending=null, note=firstNote, fresh=false;
    const rank=()=>pile[latest]?.val;
    const row=idx=>rows.findIndex(r=>r.includes(idx));
    const level=()=>rows.findIndex(r=>r.some(idx=>!revealed.has(idx)));
    const hasMatch=(p,i)=>!passed.has(i)&&p.cards.some(c=>c.val===rank());
    const nextMatch=()=>players.findIndex(hasMatch);
    const mayPlay=i=>hasMatch(players[i],i)&&(!remote||i===state.turnIndex);
    const finished=()=>revealed.size===pile.length&&!pending&&nextMatch()<0;
    const canTurn=idx=>!pending&&nextMatch()<0&&!revealed.has(idx)&&level()>=0&&row(idx)===level();
    function sync(){
      if(remote){
        const owner=nextMatch();
        state.turnIndex=owner<0?revealed.size%players.length:owner;
      }
      render();
      if(remote&&roomSession.isHost){
        enforceMyTurnOnStage();
        roomEngine.publishTurn().catch(()=>showToast('Beurt delen mislukt.'));
      }
    }
    function slot(idx){
      const c=pile[idx],open=revealed.has(idx),current=latest===idx,ready=canTurn(idx);
      const stack=played[idx],top=stack.at(-1);
      const message=open?label(c):`Draai kaart ${rows[row(idx)].indexOf(idx)+1} van rij ${row(idx)+1} om`;
      return `<button class="sr-pile${current?' sr-current':''}${fresh&&current?' sr-flip':''}${ready?' sr-turn':''}"
        data-sr-pile="${idx}" data-op="reveal" aria-label="${message}${stack.length?', '+stack.length+' afgelegd':''}"
        ${ready?`onclick="srMove('flip',${idx})"`:'disabled'}>
          ${open?card(c):card()}
          ${top?`<span class="sr-played">${card(top)}<small>+${stack.length}</small></span>`:''}
      </button>`;
    }
    function gift(){
      if(!pending)return '';
      const {owner,index}=pending,p=players[owner],c=p.cards[index];
      return `<div class="sr-shade"><section class="sr-gift" role="dialog" aria-modal="true" aria-label="Kies een ontvanger">
        <div class="sr-pair">${card(pile[latest])}${card(c)}</div>
        <h2>Wie krijgt ${sips(row(latest)+1)}?</h2>
        <p>${esc(p.avatar)} ${esc(p.name)} legt ${c.txt}${c.sym} af</p>
        <div class="sr-names">${players.map((pl,i)=>`<button onclick="srMove('give',${i})">${esc(pl.avatar)} ${esc(pl.name)}</button>`).join('')}</div>
        <button class="sr-cancel" onclick="srMove('cancel')">Kaart terugnemen</button>
      </section></div>`;
    }
    function render(){
      const match=nextMatch()>=0,done=finished(),last=pile[latest];
      const hint=match?`Sleep een ${last.txt} naar de piramide`:done?'De piramide is compleet!':
        revealed.size===0?'Tik op een kaart van de onderste rij':`Tik op een kaart met een gouden rand`;
      const bank=hands(players,{target:rank()??-1,mayPlay});
      const report=note||(!match&&last?`Geen ${last.txt} in de handen.`:'');
      stage.innerHTML=`<section class="sr-table ${many(players.length)}" data-sr-open="${revealed.size}">
        <header><h2>De piramide</h2><strong>${revealed.size} / 10</strong></header>
        <div class="sr-zone" aria-label="Piramide">
          <div class="sr-stack">
          ${[3,2,1,0].map(r=>`<div class="sr-row"><span aria-label="${sips(r+1)}">${r+1}×</span>${rows[r].map(slot).join('')}</div>`).join('')}
          </div>
        </div>
        <div class="sr-note" role="status">
          <div><strong>${hint}</strong>${report?`<small>${esc(report)}</small>`:''}</div>
          ${match?`<button onclick="srMove('pass')">${remote?'Pas':'Overslaan'}</button>`:''}
          ${done?`<button onclick="srMove('bus')">Naar de bus →</button>`:''}
        </div>
        ${bank}
        ${gift()}
      </section>`;
      if(pending){
        const board=stage.querySelector('.sr-table');
        for(const child of board.children)if(!child.classList.contains('sr-shade'))child.inert=true;
      }
      fresh=false;
    }
    window.srMove=(op,a,b)=>{
      if(state.currentGameId!=='bussen'||!stage.querySelector('.sr-table'))return;
      if(pending){
        if(op==='cancel'){pending=null;sync();return;}
        if(op!=='give'||!players[a])return;
        const {owner,index}=pending,p=players[owner];
        if(!mayPlay(owner)||p.cards[index]?.val!==rank())return;
        const c=p.cards.splice(index,1)[0];
        played[latest].push(c);
        note=`${p.name} geeft ${sips(row(latest)+1)} aan ${players[a].name}.`;
        pending=null;
        Playfield.cue('goal');
      }else if(op==='flip'&&canTurn(a)){
        latest=a;revealed.add(a);passed.clear();fresh=true;note='';
      }else if(op==='play'&&players[a]&&mayPlay(a)&&players[a].cards[b]?.val===rank()){
        pending={owner:a,index:b};
      }else if(op==='pass'&&nextMatch()>=0){
        if(remote)passed.add(state.turnIndex);
        else players.forEach((p,i)=>passed.add(i));
        note=nextMatch()<0?'Geen kaarten meer afgelegd.':'';
      }else if(op==='bus'&&finished()){
        goToBus();return;
      }else return;
      sync();
    };
    return {render,finished};
  }

  // De gast gebruikt hetzelfde klikpad als bij een gewone tik. Alleen de host verplaatst de kaart.
  let drag=null,ignore=null;
  function reset(){
    if(!drag)return;
    drag.ghost?.remove();
    drag=null;
    document.body.classList.remove('sr-dragging','sr-over');
  }
  function inside(e){
    const r=drag.zone.getBoundingClientRect();
    return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
  }
  window.addEventListener('pointerdown',e=>{
    if(drag||e.button!==0)return;
    ignore=null;
    const source=e.target.closest?.('button.sr-mini');
    if(!source||source.closest('[data-turn-locked=true],[data-action-pending=true],[inert]')||source.closest('.sr-table')?.querySelector('.sr-shade'))return;
    const zone=source.closest('.sr-table')?.querySelector('.sr-zone');
    if(!zone)return;
    drag={source,zone,id:e.pointerId,x:e.clientX,y:e.clientY};
    source.setPointerCapture(e.pointerId);
  });
  window.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(!drag.source.isConnected){reset();return;}
    if(!drag.ghost){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
      const ghost=document.createElement('span');
      ghost.className=drag.source.className+' sr-ghost';
      ghost.setAttribute('aria-hidden','true');
      ghost.innerHTML=drag.source.innerHTML;
      document.body.append(ghost);drag.ghost=ghost;
      document.body.classList.add('sr-dragging');
    }
    drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
    document.body.classList.toggle('sr-over',inside(e)&&drag.source.classList.contains('sr-match'));
  });
  window.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const {source,ghost}=drag,drop=inside(e);
    reset();
    if(!ghost)return;
    ignore=source;
    if(drop&&source.isConnected)source.click();
  });
  for(const name of ['pointercancel','lostpointercapture'])window.addEventListener(name,e=>{if(e.pointerId===drag?.id)reset();});
  window.addEventListener('blur',reset);
  window.addEventListener('click',e=>{
    const source=e.target.closest?.('button.sr-mini');
    if(!source)return;
    if(source.closest('.sr-table')?.querySelector('.sr-shade')){e.stopImmediatePropagation();return;}
    if(e.detail&&source===ignore){
      e.preventDefault();e.stopImmediatePropagation();ignore=null;return;
    }
    if(!source.classList.contains('sr-match')){
      e.preventDefault();e.stopImmediatePropagation();
      showToast(source.closest('.sr-table').querySelector('.sr-current')?'Kies een kaart met dezelfde waarde.':'Draai eerst een piramidekaart om.');
    }
  },true);
  return {table,hands,card};
})();
