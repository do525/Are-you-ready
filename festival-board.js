(() => {
  const {register,btn,esc,person,name,range,shuffle,act,advance,finish,render,room}=Festival;
  const tie=indices=>indices.length>1?'Gedeelde winst':'Gewonnen!';
  const other=i=>1-i;
  const coord=(r,c,n)=>r>=0&&c>=0&&r<n&&c<n?r*n+c:-1;
  const fleet=[4,3,3,2];
  function ship(start,len,vertical){
    const r=Math.floor(start/8),c=start%8;
    return range(len).map(j=>coord(r+(vertical?j:0),c+(vertical?0:j),8));
  }
  function randomFleet(){
    const ships=[];
    for(const len of fleet){
      const picks=shuffle(range(128)).map(i=>ship(i%64,len,i>=64));
      ships.push(picks.find(a=>!a.includes(-1)&&!a.some(x=>ships.flat().includes(x))));
    }
    return ships;
  }
  function validFleet(ships){
    if(!Array.isArray(ships)||ships.length!==4||new Set(ships.flat()).size!==12)return false;
    return ships.every((a,i)=>Array.isArray(a)&&a.length===fleet[i]&&a.every(k=>Number.isInteger(k)&&k>=0&&k<64)&&
      [true,false].some(dir=>ship(a[0],fleet[i],dir).every((x,j)=>x===a[j])));
  }
  function ocean(ships,shots,placing=false,locked=false){
    return `<div class="fp-ocean">${range(64).map(i=>{
      const hit=shots[i],occupied=ships.flat().includes(i);
      return `<button aria-label="${String.fromCharCode(65+i%8)}${1+Math.floor(i/8)} ${hit===1?'mis':hit===2?'raak':occupied?'schip':''}" data-op="${placing?'place':'fire'}" data-v="${i}" class="${hit===2?'hit':hit?'splash':occupied?'vessel':''}" ${locked||hit?'disabled':''}>${hit===2?'✹':hit?'•':occupied?'▰':''}</button>`;
    }).join('')}</div>`;
  }
  register('zeeslag',{
    limit:2,
    init(d,s){
      d.cover=true;d.phase='deploy';d.label='Vloot plaatsen';
      s.seats=[{ships:[]},{ships:[]}];d.shots=[{},{}];d.hits=[0,0];
    },
    view(d,p,t){
      if(d.phase==='deploy'){
        t.ships??=randomFleet();
        return `<p>${t.ships.length===4?'Vloot klaar. Bevestig of plaats je eigen schepen.':`Plaats een schip van ${fleet[t.ships.length]} vakken vanaf het gekozen vak.`}</p>
          ${ocean(t.ships,{},true)}<div class="fp-tools">${btn('Mix','mix')}${btn('Leeg','clear')}${btn(t.vertical?'↓ Omlaag':'→ Rechts','rotate')}</div>
          ${btn('Vloot bevestigen','ready','','main',t.ships.length!==4)}`;
      }
      const i=d.turn;
      return `<p>${esc(d.message||'Kies waar je wilt schieten.')}</p>
        <div class="fp-tools">${btn('Doelen · '+d.hits[i]+'/12','targets','',!t.own?'main':'')}${btn('Mijn vloot · '+(12-d.hits[1-i])+'/12','own','',t.own?'main':'')}</div>
        ${ocean(t.own?p.ships:[],d.shots[t.own?1-i:i],false,t.own||d.result)}
        <p>✹ Raak　 • Mis　 ▰ Schip</p>`;
    },
    local(d,p,t,op,v){
      if(op==='fire')return;
      if(op==='mix')t.ships=randomFleet();
      if(op==='clear')t.ships=[];
      if(op==='rotate')t.vertical=!t.vertical;
      if(op==='place'){
        const index=t.ships.findIndex(a=>a.includes(+v));
        if(index!==-1)t.ships=t.ships.slice(0,index);
        else if(t.ships.length<4){
          const a=ship(+v,fleet[t.ships.length],t.vertical);
          if(a.includes(-1)||a.some(x=>t.ships.flat().includes(x)))showToast('Geen ruimte. Draai of kies een ander vak.');
          else t.ships.push(a);
        }else showToast('Tik op een schip om het opnieuw te plaatsen.');
      }
      if(op==='ready'){act('deploy',t.ships);return true;}
      if(op==='own'||op==='targets')t.own=op==='own';
      render();return true;
    },
    play(d,s,op,v){
      const i=d.turn,j=1-i;
      if(d.phase==='deploy'){
        if(op!=='deploy'||!validFleet(v))return;
        s.seats[i].ships=v;
        if(i===1){d.phase='play';d.label='Zeeslag';}
        d.turn=j;
      }else{
        const k=+v;if(op!=='fire'||!range(64).includes(k)||d.shots[i][k])return;
        const vessel=s.seats[j].ships.find(a=>a.includes(k));
        d.shots[i][k]=vessel?2:1;
        const cell=String.fromCharCode(65+k%8)+(1+Math.floor(k/8));
        if(vessel){
          d.hits[i]++;d.message=cell+(vessel.every(x=>d.shots[i][x])?' · Gezonken!':' · Raak!')+' Schiet opnieuw.';
          if(d.hits[i]===12){d.message=cell+' · Laatste treffer';finish(d,[i],'Vloot gezonken!');}
        }else{d.message=cell+' · Mis. De beurt wisselt.';d.turn=j;}
      }
      return true;
    }
  });

  // Dammen op 100 velden. Geslagen stenen blokkeren tot de volledige slag af is.
  const dirs=[[-1,-1],[-1,1],[1,-1],[1,1]];
  function moves(board,side){
    const sign=side===0?1:-1,quiet=[],captures=[];
    let most=0;
    function search(origin,k,piece,path,taken){
      const row=Math.floor(k/10),col=k%10,king=Math.abs(piece)===2;
      for(const [dy,dx] of dirs){
        let victim=-1;
        for(let l=1;l<10;l++){
          const to=coord(row+dy*l,col+dx*l,10);
          if(to<0)break;
          const val=to===origin?0:board[to];
          if(val){
            if(victim>=0||val*sign>0||taken.includes(to))break;
            victim=to;continue;
          }
          if(victim>=0){
            const route=[...path,to],hits=[...taken,victim];
            if(hits.length>most){captures.length=0;most=hits.length;}
            if(hits.length===most)captures.push({from:origin,path:route,taken:hits});
            search(origin,to,piece,route,hits);
          }else if(!path.length&&(king||dy===-sign))quiet.push({from:origin,path:[to],taken:[]});
          if(!king)break;
        }
      }
    }
    board.forEach((v,k)=>{if(v*sign>0)search(k,k,v,[],[]);});
    return most?captures:quiet;
  }
  function moved(board,m){
    const b=[...board],to=m.path.at(-1),v=b[m.from];
    b[m.from]=0;m.taken.forEach(k=>b[k]=0);
    b[to]=(v===1&&to<10)||(v===-1&&to>=90)?2*v:v;
    return b;
  }
  function bot(board){
    let best=-Infinity,choice;
    for(const m of shuffle(moves(board,1))){
      const next=moved(board,m),responses=moves(next,0);
      const score=!responses.length?999:Math.min(...responses.map(reply=>moved(next,reply).reduce((sum,v,i)=>
        sum-(Math.abs(v)===2?v*1.7:v)+(v===-1?Math.floor(i/10)*.02:0),0)));
      if(score>best){best=score;choice=m;}
    }
    return choice;
  }
  register('dammen',{
    limit:2,
    init(d,s){
      d.ai=!room()&&state.vsAiMode!=='pvp';d.label='Wit begint';d.steps=0;d.quiet=0;s.position={};
      d.board=range(100).map(i=>(Math.floor(i/10)+i)%2?(i<40?-1:i>=60?1:0):0);
    },
    view(d,p,t,can){
      const all=d.result?[]:moves(d.board,d.turn);
      t.path??=[];
      const selected=t.from!==undefined;
      const options=selected?all.filter(m=>m.from===t.from&&t.path.every((v,i)=>m.path[i]===v)):all;
      const targets=options.map(m=>selected?m.path[t.path.length]:m.from);
      const b=[...d.board];
      if(t.path.length){b[t.path.at(-1)]=b[t.from];b[t.from]=0;}
      return `<div class="fp-draughts">${b.map((v,k)=>{
        const dark=(Math.floor(k/10)+k)%2,active=targets.includes(k);
        return `<button class="${dark?'dark':''} ${active?'option':''} ${k===(t.path.at(-1)??t.from)?'selected':''}" data-op="square" data-v="${k}" aria-label="Vak ${k+1}${v>0?' wit':v<0?' zwart':''}" ${!dark||!can?'disabled':''}>${v?`<span class="${v>0?'white':'black'}">${Math.abs(v)===2?'♛':''}</span>`:''}</button>`;
      }).join('')}</div><p>${d.result?'Einde van de partij':selected?'Kies een gemarkeerd vak.':all[0]?.taken.length?`Slaan verplicht · ${all[0].taken.length} stenen`:'Kies een gemarkeerde steen.'}</p>`;
    },
    local(d,p,t,op,v){
      if(op!=='square')return;
      const k=+v,all=moves(d.board,d.turn);
      const options=all.filter(m=>m.from===t.from&&t.path.every((x,j)=>m.path[j]===x)&&m.path[t.path.length]===k);
      if(options.length){
        t.path.push(k);if(t.path.length===options[0].path.length){act('move',options[0]);return true;}
      }else{t.from=all.some(m=>m.from===k)?k:undefined;t.path=[];}
      render();return true;
    },
    mount(d){
      if(!d.ai||d.turn!==1||d.result)return;
      const id=setTimeout(()=>advance('move',bot(d.board)),470);
      return ()=>clearTimeout(id);
    },
    play(d,s,op,v){
      if(op!=='move'||!Array.isArray(v?.path))return;
      const match=moves(d.board,d.turn).find(m=>m.from===v.from&&JSON.stringify(m.path)===JSON.stringify(v.path));
      if(!match)return;
      d.quiet=match.taken.length||Math.abs(d.board[match.from])===1?0:d.quiet+1;
      d.board=moved(d.board,match);d.turn=1-d.turn;d.steps++;
      d.label=(d.turn?'Zwart':'Wit')+' · zet '+(d.steps+1);
      const key=d.turn+'|'+d.board.join(',');
      s.position[key]=(s.position[key]||0)+1;
      if(!moves(d.board,d.turn).length){
        const winner=1-d.turn;finish(d,d.ai&&winner?[]:[winner],d.ai&&winner?'De computer wint':(winner?'Zwart':'Wit')+' wint');
      }else if(s.position[key]>=3||d.quiet>=50)finish(d,[],'Remise');
      return true;
    }
  });

  const dots=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
  const pip=n=>`<span class="fp-pip" aria-label="${n}">${dots[n].map(i=>`<i style="grid-area:${1+Math.floor(i/3)}/${1+i%3}"></i>`).join('')}</span>`;
  const tile=a=>`<span class="fp-domino">${a.map(pip).join('')}</span>`;
  function fits(row,t,left){
    return !row.length||t.includes(left?row[0][0]:row.at(-1)[1]);
  }
  function playable(hand,row){return hand.some(a=>fits(row,a,true)||fits(row,a,false));}
  function stocks(d,s){d.counts=s.seats.map(p=>p.hand.length);d.label='Pot · '+s.stock.length;}
  const counts=d=>`<div class="fp-chips">${d.counts.map((n,i)=>`<span>${person(i)} · ${n}</span>`).join('')}</div>`;
  register('domino',{
    max:4,
    init(d,s){
      s.stock=shuffle(range(7).flatMap(a=>range(a+1).map(b=>[a,b])));
      s.seats=range(d.n).map(()=>({hand:s.stock.splice(0,d.n<=2?7:5)}));
      d.row=[];d.cover=true;d.passes=0;stocks(d,s);
    },
    view(d,p,t){
      const row=`<div class="fp-chain">${d.row.length?d.row.map(tile).join(''):'Leg de eerste steen.'}</div>`;
      if(d.result)return counts(d)+row;
      const hand=p.hand,stone=hand[t.pick];
      return counts(d)+row+`<p>${d.row.length?`Links ${d.row[0][0]} · rechts ${d.row.at(-1)[1]}`:'Kies een steen'}</p>
      <div class="fp-hand">${hand.map((a,i)=>btn(tile(a),'pick',i,t.pick===i?'main':'',!fits(d.row,a,true)&&!fits(d.row,a,false))).join('')}</div>`+
        (playable(hand,d.row)?`<div class="fp-options">${btn('← Links','left',t.pick,'',!stone||!fits(d.row,stone,true))}${btn('Rechts →','right',t.pick,'',!stone||!fits(d.row,stone,false))}</div>`:
          btn(d.label==='Pot · 0'?'Pas':'Pak tot je kunt spelen','draw','','main'));
    },
    local(d,p,t,op,v){if(op==='pick'){t.pick=+v;render();return true;}},
    play(d,s,op,v){
      const hand=s.seats[d.turn].hand,row=d.row;
      if(op==='draw'){
        if(playable(hand,row))return;
        while(s.stock.length&&!playable(hand,row))hand.push(s.stock.pop());
        stocks(d,s);if(playable(hand,row))return true;
        d.passes++;
        if(d.passes>=d.n){
          const totals=s.seats.map(p=>p.hand.flat().reduce((a,b)=>a+b,0));
          const win=range(d.n).filter(i=>totals[i]===Math.min(...totals));
          finish(d,win,tie(win),'Laagste aantal ogen · '+Math.min(...totals));return true;
        }
      }else{
        if(!['left','right'].includes(op)||!Number.isInteger(+v)||!hand[+v])return;
        const a=hand[+v],left=op==='left';
        if(!fits(row,a,left))return;
        if(row.length&&(left?a[1]!==row[0][0]:a[0]!==row.at(-1)[1]))a.reverse();
        hand.splice(+v,1);if(left)row.unshift(a);else row.push(a);
        d.passes=0;stocks(d,s);if(!hand.length){finish(d,[d.turn],'Alle stenen gelegd!');return true;}
      }
      d.turn=(d.turn+1)%d.n;return true;
    }
  });
  const groups=['Jungle|🦁 Leeuw|🐒 Aap|🐯 Tijger|🦜 Papegaai','Fruit|🍎 Appel|🍇 Druif|🍓 Aardbei|🍐 Peer','Ruimte|🌙 Maan|🪐 Saturnus|⭐ Ster|☄️ Komeet','Sport|⚽ Voetbal|🏀 Basketbal|🎾 Tennis|🏈 Football','Verkeer|🚂 Trein|🚲 Fiets|🚕 Taxi|✈️ Vliegtuig','Onder water|🐠 Vis|🐳 Walvis|🐬 Dolfijn|🦈 Haai','Muziek|🎸 Gitaar|🎺 Trompet|🥁 Drum|🎹 Piano','Snack|🍟 Friet|🍕 Pizza|🍿 Popcorn|🍔 Burger'].map(x=>x.split('|'));
  const group=k=>Math.floor(k/4),card=k=>groups[group(k)][1+k%4];
  function collect(d,s){
    s.seats.forEach(({hand},i)=>{
      groups.forEach((g,j)=>{
        if(hand.filter(k=>group(k)===j).length===4){
          d.sets[i].push(g[0]);s.seats[i].hand=s.seats[i].hand.filter(k=>group(k)!==j);
        }
      });
      s.seats[i].hand.sort((a,b)=>a-b);
    });
    d.counts=s.seats.map(a=>a.hand.length);
    if(!d.counts.some(Boolean)){
      const best=Math.max(...d.sets.map(a=>a.length)),win=range(d.n).filter(i=>d.sets[i].length===best);
      finish(d,win,tie(win),best+' kwartetten');
    }else while(!d.counts[d.turn])d.turn=(d.turn+1)%d.n;
  }
  register('kwartet',{
    max:6,
    init(d,s){
      d.cover=true;d.sets=range(d.n).map(()=>[]);s.seats=range(d.n).map(()=>({hand:[]}));
      shuffle(range(32)).forEach((k,i)=>s.seats[i%d.n].hand.push(k));collect(d,s);
    },
    view(d,p,t){
      const scores=`<div class="fp-chips">${d.sets.map((a,i)=>`<span>${person(i)} · ${a.length}🏅 ${a.join(', ')}</span>`).join('')}</div>`;
      if(d.result)return scores;
      const hand=p.hand,owned=[...new Set(hand.map(group))];
      t.group??=owned[0];t.target??=d.counts.findIndex((n,i)=>n&&i!==d.turn);
      return `<div class="fp-quartet">
        <div class="fp-collection"><h3>Jouw hand · ${hand.length}</h3>
          <div class="fp-groups">${owned.map(j=>btn(`<b>${groups[j][0]}</b> ${hand.filter(k=>group(k)===j).map(k=>card(k).split(' ')[0]).join(' ')}`,'group',j,j===t.group?'main':'')).join('')}</div>
        </div><div class="fp-request">
          <p>${esc(d.message||'Kies een groep en vraag een kaart.')}</p>
          <label>Vraag aan <select aria-label="Vraag aan">${d.counts.map((n,i)=>i===d.turn||!n?'':`<option value="${i}" ${i===t.target?'selected':''}>${name(i)} · ${n} kaarten</option>`).join('')}</select></label>
          <div class="fp-tools">${range(4).map(n=>4*t.group+n).filter(k=>!hand.includes(k)).map(k=>btn(card(k),'ask',k)).join('')}</div>
          <details><summary>Kwartetten · ${d.sets.flat().length} / 8</summary>${scores}</details>
        </div></div>`;
    },
    mount(d,p,t,can,root){
      const target=root.querySelector('select');
      if(target)target.onchange=()=>{t.target=Number(target.value);};
    },
    local(d,p,t,op,v){
      if(op==='ask')act('request',[t.target,+v]);
      else if(op==='group'){t.group=+v;render();}
      return true;
    },
    play(d,s,op,v){
      if(op!=='request'||!Array.isArray(v))return;
      const [j,k]=v,i=d.turn,hand=s.seats[i].hand;
      if(!range(d.n).includes(j)||i===j||!d.counts[j]||!range(32).includes(k)||hand.includes(k)||!hand.some(x=>group(x)===group(k)))return;
      const other=s.seats[j].hand,index=other.indexOf(k);
      if(index===-1){d.turn=j;d.message='Geen '+card(k)+'. De beurt wisselt.';}
      else{hand.push(other.splice(index,1)[0]);d.message='Gevonden · '+card(k)+'! Vraag verder.';}
      collect(d,s);return true;
    }
  });
})();
