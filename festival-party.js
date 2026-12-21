(() => {
  const {register,btn,esc,person,name,range,shuffle,finish,render,act,advance,host,room}=Festival;
  const lists={
    wieZou:'Wie zou per ongeluk op de verkeerde bruiloft belanden?|Wie zou beroemd worden met een gekke uitvinding?|Wie zou een maand zonder telefoon kunnen?|Wie zou de camping verlaten met een nieuwe beste vriend?|Wie zou een geheime tunnel in huis bouwen?|Wie zou tijdens karaoke de microfoon niet meer afgeven?|Wie zou een verjaardag een maand te vroeg vieren?|Wie zou de groep redden op een onbewoond eiland?|Wie zou een daverend applaus krijgen voor een smoes?|Wie zou in een trein naar het verkeerde land stappen?|Wie zou een huisdier een eigen feest geven?|Wie zou als eerste een wereldreis boeken?|Wie zou een grap een jaar lang volhouden?|Wie zou het beste kunnen spioneren?|Wie zou een dansje beginnen in de supermarkt?|Wie zou per ongeluk een spoiler verklappen?|Wie zou als eerste in de attractieparkrij staan?|Wie zou de laatste pizza aan een ander geven?|Wie zou vannacht het langst wakker blijven?|Wie zou een bedrijf beginnen met vrienden?',
    rangschik:'Wie overleeft het langst in de jungle?|Wie vertelt de beste grappen?|Wie pakt de grootste koffer voor één nachtje weg?|Wie kent de meeste songteksten?|Wie kan het beste een verrassing geheimhouden?|Wie heeft het meeste geluk?|Wie is de grootste nachtbraker?|Wie maakt de lekkerste snacks?|Wie raakt het snelst verdwaald?|Wie is het meest competitief?|Wie kan het beste onderhandelen?|Wie zou de beste burgemeester zijn?',
    wieSchreef:'Wat is je vreemdste gewoonte?|Welke bijnaam zou je jezelf geven?|Wat koop je als eerste na het winnen van de loterij?|Wat is je meest nutteloze talent?|Hoe zou jouw autobiografie heten?|Waar zou je vannacht naartoe willen vliegen?|Wat zou je willen kunnen zonder te oefenen?|Waar kun je onverwacht boos om worden?|Wat is je ultieme troosteten?|Welk liedje zing je hard mee onder de douche?|Wat wilde je vroeger worden?|Wat zou jij meenemen naar een onbewoond eiland?',
    tijdbom:'Een dier met vier poten|Iets wat je in de koelkast vindt|Een stad in Europa|Een jongensnaam|Een meisjesnaam|Een beroep|Een sport|Een ijsmaak|Een land|Een pizza-ingrediënt|Een kledingstuk|Iets met wielen|Een muziekinstrument|Een fruitsoort|Een film|Een woord dat begint met S|Een automerk|Een hoofdstad|Iets wat geluid maakt|Een voorwerp op school|Een bekende zanger of zangeres|Iets wat in een koffer past|Iets dat kan vliegen|Een kleur'
  };
  const pools={};
  function prompt(id){
    if(!pools[id]?.length)pools[id]=shuffle(lists[id].split('|'));
    return pools[id].pop();
  }
  const clean=(v,n=130)=>typeof v==='string'?v.trim().slice(0,n):'';
  const field=(hint,n=130)=>`<input class="fp-input" maxlength="${n}" placeholder="${hint}" aria-label="${hint}" autocomplete="off">`;
  const choices=(n,op)=>`<div class="fp-options">${range(n).map(i=>btn(person(i),op,i)).join('')}</div>`;
  const textInput=(root)=>root.querySelector('input').value.trim();
  const names=a=>a.map(person).join(', ');
  function tally(d,values,unit,title){
    d.standings=range(d.n).sort((a,b)=>values[b]-values[a]);
    d.values=values;d.unit=unit;
    finish(d,d.standings.filter(i=>values[i]===values[d.standings[0]]),title);
  }
  const summary=d=>`<div class="fp-list">${d.standings.map(i=>`<div>${person(i)}<b>${d.values[i]} ${d.unit}</b></div>`).join('')}</div>`;
  for(const id of ['wieZou','rangschik']){
    const rank=id==='rangschik';
    register(id,{
      init(d,s){d.cover=true;d.question=prompt(id);s.counts=range(d.n).map(()=>0);},
      view(d,p,t){
        const q=`<h2>${esc(d.question)}</h2>`;
        if(d.result)return q+summary(d);
        if(!rank)return q+'<p>Stem op één speler. Ook je eigen naam mag.</p>'+choices(d.n,'vote');
        t.order??=range(d.n);
        return q+`<p>Zet de beste match bovenaan.</p><div class="fp-list">${t.order.map((i,j)=>
          `<div><span>${j+1}. ${person(i)}</span><aside>${btn('↑','up',j,'',!j)}${btn('↓','down',j,'',j===d.n-1)}</aside></div>`).join('')}</div>${btn('Bewaar ranglijst','save','','main')}`;
      },
      local(d,p,t,op,v){
        if(!rank)return;
        if(op==='save'){act('rank',t.order);return true;}
        const i=+v,j=i+(op==='up'?-1:1);
        [t.order[i],t.order[j]]=[t.order[j],t.order[i]];render();return true;
      },
      play(d,s,op,v){
        if(rank){
          if(op!=='rank'||!Array.isArray(v)||v.length!==d.n||!range(d.n).every(i=>v.includes(i)))return;
          v.forEach((i,j)=>s.counts[i]+=d.n-j);
        }else{
          if(op!=='vote'||!range(d.n).includes(+v))return;
          s.counts[+v]++;
        }
        if(d.turn+1<d.n)d.turn++;
        else tally(d,s.counts,rank?'pt':'×',rank?'Bovenaan de lijst':'Meeste stemmen');
        return true;
      }
    });
  }
  register('tweeWaarheden',{
    init(d,s){d.turn=d.writer=(d.round-1)%d.n;d.cover=true;s.correct=[];},
    view(d){
      if(!d.lines)return `<h2>Welke is verzonnen?</h2><p>Vul drie uitspraken in en tik op het nummer van de leugen.</p>
        <div class="fp-lines">${range(3).map(i=>`<label><input type="radio" name="lie" value="${i}"><b>${i+1}</b>${field('Uitspraak '+(i+1))}</label>`).join('')}</div>${btn('Laat de groep raden','write','','main')}`;
      if(d.result)return `<h2>Dit was de leugen</h2><blockquote>${esc(d.lines[d.lie])}</blockquote><p>${person(d.writer)} was de verteller.</p>`;
      return `<h2>Waarover bluft ${name(d.writer)}?</h2>${d.lines.map((l,i)=>btn(esc(l),'guess',i)).join('')}`;
    },
    local(d,p,t,op,v,root){
      if(op!=='write')return;
      const lines=[...root.querySelectorAll('.fp-input')].map(e=>e.value.trim());
      const lie=root.querySelector(':checked');
      if(!lie||lines.includes('')||new Set(lines.map(l=>l.toLowerCase())).size!==3)showToast('Vul drie verschillende uitspraken in en markeer de leugen.');
      else act('write',{lines,lie:+lie.value});
      return true;
    },
    play(d,s,op,v){
      if(!d.lines){
        if(op!=='write'||!Array.isArray(v?.lines)||v.lines.length!==3||!v.lines.every(l=>clean(l))||![0,1,2].includes(v.lie))return;
        d.lines=v.lines.map(l=>clean(l));s.lie=v.lie;
      }else{
        if(op!=='guess'||![0,1,2].includes(+v))return;
        if(+v===s.lie)s.correct.push(d.turn);
      }
      d.turn=(d.turn+1)%d.n;
      if(d.turn===d.writer){d.lie=s.lie;finish(d,s.correct.length?s.correct:[d.writer],s.correct.length?'Goed geraden!':'Iedereen gefopt!');}
      return true;
    }
  });
  register('wieSchreef',{
    init(d,s){d.question=prompt(d.id);d.cover=true;s.answers=[];s.points=range(d.n).map(()=>0);},
    view(d){
      if(d.result)return `<h2>Dit schreven jullie</h2><div class="fp-list">${d.entries.map((text,i)=>`<div><strong>${person(i)} · ${d.values[i]} goed</strong><span>${esc(text)}</span></div>`).join('')}</div>`;
      return `<h2>${esc(d.question)}</h2>`+(d.answer?
        `<blockquote>${esc(d.answer)}</blockquote><p>Wie schreef dit? Kies jezelf als dit jouw antwoord is.</p>${choices(d.n,'guess')}`:
        `<p>Geef je antwoord zonder je naam te noemen.</p>${field('Jouw antwoord')}${btn('Anoniem insturen','write','','main')}`);
    },
    local(d,p,t,op,v,root){
      if(op!=='write')return;
      const text=textInput(root);if(text)act('write',text);else showToast('Vul een antwoord in.');return true;
    },
    play(d,s,op,v){
      if(!d.answer){
        if(op!=='write'||!clean(v))return;
        s.answers.push(clean(v));d.turn=(d.turn+1)%d.n;
        if(!d.turn){s.order=shuffle(range(d.n));d.answer=s.answers[s.order[0]];d.label='Antwoord 1 / '+d.n;}
      }else{
        if(op!=='guess'||!range(d.n).includes(+v))return;
        if(d.turn!==s.order[0]&&+v===s.order[0])s.points[d.turn]++;
        d.turn=(d.turn+1)%d.n;
        if(!d.turn){
          s.order.shift();
          if(s.order.length){d.answer=s.answers[s.order[0]];d.label=`Antwoord ${d.n-s.order.length+1} / ${d.n}`;}
          else{d.entries=s.answers;tally(d,s.points,'goed','Beste speurneus');}
        }
      }
      return true;
    }
  });
  let deadline=0;
  register('tijdbom',{
    init(d){deadline=0;d.turn=(d.round-1)%d.n;d.passes=0;},
    view(d){
      if(d.result)return `<div class="fp-hero">💥</div><h2>BOEM!</h2><p>${person(d.turn)} hield de bom vast.</p>`;
      return `<div class="fp-hero ${d.running?'ticking':''}">💣</div><h2>${esc(d.question||'Durf jij te beginnen?')}</h2>
        <p>${d.running?'Noem iets en speel snel door.':'De bom gaat af na 15 tot 40 seconden.'}</p>
        ${d.running?btn('Door naar '+name((d.turn+1)%d.n),'pass','','main'):btn('Start de klok','ignite','','main')}`;
    },
    mount(d,p,t,can,root){
      if(!d.running||d.result)return;
      const tick=setInterval(()=>playTone(360,'triangle',.04,.07),720);
      const timer=host()?setInterval(()=>{if(Date.now()>=deadline)advance('time');},180):null;
      return ()=>{clearInterval(tick);clearInterval(timer);};
    },
    play(d,s,op){
      if(op==='ignite'&&!d.running){d.running=true;deadline=Date.now()+15000+Math.random()*25000;d.question=prompt(d.id);}
      else if(d.running&&Date.now()>=deadline){
        playExplosionSound();finish(d,range(d.n).filter(i=>i!==d.turn),'Tijd voorbij',d.passes+' keer doorgegeven');
      }else if(op==='pass'&&d.running){d.turn=(d.turn+1)%d.n;d.passes++;d.question=prompt(d.id);d.label=d.passes+'× doorgegeven';}
      else return;
      return true;
    }
  });
  const missions='Laat iemand spontaan een liedje zingen.|Laat twee spelers van plek wisselen.|Laat iemand je een bijnaam geven.|Zorg dat iemand een dier nadoet.|Laat iemand precies drie keer klappen.|Laat een ander over zijn eerste baan vertellen.|Krijg een high five van twee mensen.|Laat iemand je de tijd vertellen.|Laat de groep een rondje applaudisseren.|Laat iemand een woord achterstevoren zeggen.|Laat een ander een foto van een huisdier laten zien.|Krijg iemand zover een mop te vertellen.|Laat iemand beschrijven hoe je een taart bakt.|Laat iemand een danspas voordoen.|Zorg dat iemand het woord ananas zegt.|Laat een ander een zin in het Frans zeggen.|Laat iemand een vliegtuigje vouwen.|Laat iemand de naam van een planeet zeggen.|Laat iemand een wens doen.|Zorg dat iemand een tongbreker probeert.|Laat iemand zijn favoriete film uitbeelden.|Laat iemand afspreken waar jullie volgend jaar naartoe gaan.|Laat iemand aftellen van vijf naar nul.|Laat iemand je schoenen complimenteren.'.split('|');
  let ongoing=null;
  function roster(){return JSON.stringify(state.players.map(x=>[x.name,x.uid]));}
  register('geheimeMissie',{
    init(d,s){
      if(ongoing?.roster===roster()){s.seats=ongoing.seats;d.phase='active';}
      else{const pool=shuffle(missions);s.seats=range(d.n).map(i=>({mission:pool[i%pool.length]}));d.phase='deal';d.cover=true;}
      s.won=[];
    },
    view(d,p){
      if(d.result)return '<h2>Missies afgerond</h2>';
      if(d.phase==='active')return `<div class="fp-hero">🕵️</div><h2>Missies zijn actief</h2><p>Speel gerust een ander spel. Open Geheime missie later met dezelfde groep om de uitslag te bepalen. Houd deze pagina open.</p>
        ${btn('Missies beoordelen','review','','main')}${btn('Missies opnieuw bekijken','read')}`;
      return `<small>MISSIE VAN ${name(d.turn)}</small><h2>${esc(p.mission)}</h2>`+
        (d.phase==='deal'?btn('Onthouden en verbergen','ready','','main'):
          `<p>Is de missie gelukt?</p><div class="fp-options">${btn('Ja','mark',1,'main')}${btn('Nee','mark',0)}</div>`);
    },
    play(d,s,op,v){
      if(d.phase==='active'&&['read','review'].includes(op)){d.phase=op==='read'?'deal':'review';d.cover=true;}
      else if(d.phase==='deal'&&op==='ready'){
        d.turn=(d.turn+1)%d.n;if(!d.turn){ongoing={roster:roster(),seats:s.seats};d.cover=false;d.phase='active';}
      }else if(d.phase==='review'&&op==='mark'){
        if(+v===1)s.won.push(d.turn);d.turn=(d.turn+1)%d.n;
        if(!d.turn){finish(d,s.won,s.won.length?'Missie geslaagd!':'Niemand geslaagd');ongoing=null;}
      }else return;
      return true;
    }
  });
  const puzzles=[
    ['🐱👜','Kat in de zak'],['🐘🦟','Van een mug een olifant maken'],['🍎🌳','De appel valt niet ver van de boom'],['🐶🍲','De hond in de pot vinden'],
    ['🐒👕','De aap komt uit de mouw'],['🧂🐌','Op alle slakken zout leggen'],['🐄🫎🤲','De koe bij de horens vatten'],['🪡🌾','Een speld in een hooiberg'],
    ['☔🐶🐱','Het regent katten en honden'],['🐦✋🔟🌤️','Beter één vogel in de hand dan tien in de lucht'],['👀🫃🍽️','Grote ogen hebben'],['🐺🐑🧥','Een wolf in schaapskleren'],
    ['🦁👑','De Leeuwenkoning'],['🚢🧊💔','Titanic'],['🦖🏝️','Jurassic Park'],['👻🚫','Ghostbusters'],['🐼🥋','Kung Fu Panda'],['🏠🎈☁️','Up'],
    ['🍫🏭','Sjakie en de chocoladefabriek'],['👽🚲🌕','E.T.'],['🏠👦🎄','Home Alone'],['🕷️🧑🏙️','Spider-Man'],['❄️👭⛄','Frozen'],['🐟🔍🌊','Finding Nemo'],
    ['☀️👓','Zonnebril'],['🐝🏠','Bijenkorf'],['🌧️🌈','Regenboog'],['🍎🥧','Appeltaart'],['🧀🍞','Kaasbrood'],['📚🐛','Boekenwurm'],
    ['🚲🔑','Fietssleutel'],['🌊⭐','Zeester'],['🦷🪥','Tandenborstel'],['🐴👟','Hoefijzer'],['🕰️💣','Tijdbom'],['🍌🍞','Bananenbrood'],
    ['🎧🎶','Koptelefoon'],['🎄⚽','Kerstbal'],['🌧️🧥','Regenjas'],['🛁🦆','Badeend'],['🌙🚶','Maanwandeling'],['🧊☕','IJskoffie']
  ];
  let deck=[];
  function question(d,s){
    if(!deck.length)deck=shuffle(range(puzzles.length));
    const i=deck.pop(),[emoji,answer]=puzzles[i];
    const others=shuffle(puzzles.filter((x,j)=>j!==i&&(i<12?j<12:i<24?j>=12&&j<24:j>=24)));
    d.emoji=emoji;d.options=shuffle([answer,...others.slice(0,3).map(x=>x[1])]);s.correct=d.options.indexOf(answer);
    d.label=`Vraag ${d.index+1} / ${d.n*3}`;delete d.correct;
  }
  register('emojiQuiz',{
    min:1,
    init(d,s){d.points=range(d.n).map(()=>0);d.index=0;question(d,s);},
    view(d){
      if(d.result)return summary(d);
      return `<div class="fp-emoji">${d.emoji}</div><h2>Wat stellen deze emoji’s voor?</h2><div class="fp-options">
        ${d.options.map((o,i)=>btn(esc(o),'answer',i,i===d.correct?'main':d.correct!==undefined&&i===d.choice?'wrong':'',d.correct!==undefined)).join('')}</div>
        ${d.correct!==undefined?`<p>${d.choice===d.correct?'Goed geraden!':'Het was '+esc(d.options[d.correct])+'.'}</p>${btn('Verder →','next','','main')}`:''}`;
    },
    play(d,s,op,v){
      if(op==='answer'&&d.correct===undefined&&[0,1,2,3].includes(+v)){d.choice=+v;d.correct=s.correct;if(+v===s.correct)d.points[d.turn]++;}
      else if(op==='next'&&d.correct!==undefined){
        d.index++;if(d.index>=d.n*3){
          if(d.points.some(Boolean))tally(d,d.points,'goed','Emoji-expert');
          else{d.standings=range(d.n);d.values=d.points;d.unit='goed';finish(d,[],'Geen juiste antwoorden');}
        }else{d.turn=(d.turn+1)%d.n;question(d,s);}
      }else return;
      return true;
    }
  });
})();
