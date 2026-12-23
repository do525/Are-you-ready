(() => {
  const {register,btn,esc,person,name,range,shuffle,act,finish,render}=Festival;
  const colors=['#171b34','#ea3561','#2866d7','#098055','#ff9e1b','#8b4fea','#ffffff'];
  const words='luchtballon|koelkast|achtbaan|strandstoel|vuurtoren|pinguïn|fietsbel|hangmat|vulkaan|regenboog|sneeuwpop|verrekijker|broodrooster|rugzak|schommel|bloempot|papegaai|tandarts|brandweerauto|helikopter|strandbal|spinnenweb|koffiezetapparaat|robot|kangoeroe|raket|vliegtuig|octopus|watermeloen|ijskasteel|zeemeermin|schaap|kasteel|trekker|kikker|pannenkoek|piramide|kampeerbus|molen|giraffe|paddenstoel|goudvis|waterval|tandpasta|duikboot|ruimteschip|brandblusser|motorfiets|sushi|paraplu|dolfijn|zonnebloem|regenjas|olifant|politieauto|schildpad|vlieger|flamingo|zwembad|trompet'.split('|');
  let deck=[];
  function pick(){if(!deck.length)deck=shuffle(words);return deck.pop();}
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/^(het|de|een)\s+/,'').replace(/[^a-z0-9]/g,'');
  const valid=lines=>Array.isArray(lines)&&lines.length>0&&lines.length<=240&&JSON.stringify(lines).length<50000&&lines.every(a=>
    Array.isArray(a)&&a.length>=4&&a.length%2===0&&colors[a[0]]&&[5,12,25].includes(a[1])&&a.every((x,i)=>Number.isInteger(x)&&x>=0&&x<=(i%2?420:700)));
  const sketch=lines=>`<svg class="fp-sketch" role="img" aria-label="Tekening" viewBox="0 0 700 420">
    ${lines.map(([ink,width,...pts])=>`<polyline points="${[...pts.slice(0,2),...pts].join(' ')}" fill="none" stroke="${colors[ink]}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}</svg>`;
  function pad(t){
    t.lines??=[];t.ink??=0;t.size??=5;
    return `<canvas class="fp-pad" width="700" height="420" aria-label="Teken hier met je vinger of muis"></canvas>
      <div class="fp-paints">${colors.map((c,i)=>btn(i===6?'◩':'','ink',i,'paint'+(t.ink===i?' picked':'')).replace('data-op',`style="--paint:${c}" aria-label="${['Zwart','Rood','Blauw','Groen','Oranje','Paars','Gum'][i]}" data-op`)).join('')}</div>
      <div class="fp-tools">${btn('↶ Terug','undo')}${btn(t.size===5?'Dikker ⬤':'Dunner ●','size')}${btn('Verstuur →','send','','main')}</div>`;
  }
  function mount(d,p,t,can,root){
    const c=root.querySelector('canvas');if(!can||!c)return;
    const g=c.getContext('2d');let active=null,stroke;
    g.lineCap='round';g.lineJoin='round';
    function line(a){
      g.strokeStyle=colors[a[0]];g.lineWidth=a[1];g.beginPath();g.moveTo(a[2],a[3]);
      for(let j=2;j<a.length;j+=2)g.lineTo(a[j],a[j+1]);g.stroke();
    }
    t.lines.forEach(line);
    function point(e){
      const b=c.getBoundingClientRect();
      const x=Math.min(700,Math.max(0,Math.round((e.clientX-b.left)*700/b.width)));
      const y=Math.min(420,Math.max(0,Math.round((e.clientY-b.top)*420/b.height)));
      if(stroke.length>2&&Math.hypot(stroke.at(-2)-x,stroke.at(-1)-y)<3)return;
      if(t.lines.reduce((n,a)=>n+a.length,0)>11000){active=null;showToast('Tekening vol. Verstuur of ga een stap terug.');return;}
      stroke.push(x,y);line([stroke[0],stroke[1],...stroke.slice(stroke.length>4?-4:-2)]);
    }
    c.onpointerdown=e=>{
      if(active!==null||!e.isPrimary)return;
      if(t.lines.length>=240||t.lines.reduce((n,a)=>n+a.length,0)>11000)return showToast('Tekening vol. Verstuur of ga een stap terug.');
      active=e.pointerId;c.setPointerCapture(active);stroke=[t.ink,t.ink===6?25:t.size];t.lines.push(stroke);point(e);
    };
    c.onpointermove=e=>{if(active===e.pointerId)point(e);};
    c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{if(e.pointerId===active)active=null;};
  }
  function local(d,p,t,op,v,root){
    if(op==='undo')t.lines.pop();
    else if(op==='ink')t.ink=+v;
    else if(op==='size')t.size=t.size===5?12:5;
    else if(op==='send'){
      if(!valid(t.lines)||t.lines.every(a=>a[0]===6))showToast('Teken eerst iets op het bord.');
      else act('draw',t.lines);
      return true;
    }else if(op==='submit'){
      const value=root.querySelector('input').value.trim();
      if(!value)showToast('Typ eerst je antwoord.');else act('guess',value);
      return true;
    }else return;
    render();return true;
  }
  for(const id of ['tekenen','tekenketting']){
    const chain=id==='tekenketting';
    register(id,{
      init(d,s){
        d.cover=true;d.turn=d.artist=(d.round-1)%d.n;d.step=0;d.draw=true;
        s.word=pick();s.story=[{text:s.word}];s.seats[d.turn]={text:s.word};s.answers=[];
        d.label=chain?'Stap 1':'Tekenen';
      },
      view(d,p,t){
        if(d.result){
          if(chain)return `<h2>Van woord tot tekening</h2><div class="fp-story">${d.story.map((item,i)=>`<figure><figcaption>${i?person(item.player):'Startwoord'}</figcaption>${item.lines?sketch(item.lines):`<b>${esc(item.text)}</b>`}</figure>`).join('')}</div>`;
          return `<h2>${esc(d.word)}</h2>${sketch(d.lines)}<div class="fp-list">${d.answers.map(a=>`<div><span>${person(a.player)}</span><b>${esc(a.text)} ${a.ok?'✓':''}</b></div>`).join('')}</div>`;
        }
        if(d.draw)return `<h2>Teken “${esc(p.text)}”</h2>${pad(t)}`;
        return `<h2>${chain?'Beschrijf wat je ziet':'Welk woord is getekend?'}</h2>${sketch(chain?p.lines:d.lines)}
          <div class="fp-tools"><input class="fp-input" maxlength="70" placeholder="Jouw antwoord" aria-label="Jouw antwoord" autocomplete="off">${btn('Verstuur','submit','','main')}</div>`;
      },
      local,mount,
      play(d,s,op,v){
        const previous=d.turn;
        if(d.draw){
          if(op!=='draw'||!valid(v))return;
          if(chain)s.story.push({player:previous,lines:v});else d.lines=v;
        }else{
          if(op!=='guess'||typeof v!=='string'||!v.trim()||v.length>70)return;
          if(chain)s.story.push({player:previous,text:v.trim()});
          else s.answers.push({player:previous,text:v.trim(),ok:normalize(v)===normalize(s.word)});
        }
        d.turn=(previous+1)%d.n;d.step++;
        if(chain){
          const steps=Math.max(4,d.n+(d.n%2));
          if(d.step>=steps){
            d.story=s.story;finish(d,[],'Einde van de ketting','Bekijk hoe het woord per beurt veranderde.');
          }else{
            d.draw=!d.draw;d.label=`Stap ${d.step+1} / ${steps}`;
            s.seats[d.turn]=s.story.at(-1);
          }
        }else{
          d.draw=false;d.label='Raden';
          if(d.turn===d.artist){
            d.answers=s.answers;d.word=s.word;
            const winners=s.answers.filter(a=>a.ok).map(a=>a.player);
            finish(d,winners.length?[d.artist,...winners]:[],winners.length?'Goed getekend!':'Niemand raadde het woord');
          }
        }
        return true;
      }
    });
  }
})();
