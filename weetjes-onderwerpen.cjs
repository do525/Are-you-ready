/* Zet de kennis uit de bestaande quiz om in extra, leesbare weetjescategorieën. */
const vm=require('vm'),fs=require('fs');
function quizThemes(){
  const c={window:{}};vm.runInNewContext(fs.readFileSync('quiz-themas.js','utf8'),c);return c.window.QUIZ_THEMES;
}
function makeTopicFacts(){
  const prefixes={dieren:'Dieren',planeten:'Planeten',elementen:'Scheikunde',muziek:'Muziekinstrumenten',gerechten:'Gerechten',teamsport:'Teamsport',spellen:'Bord- en kaartspellen'};
  const ord=['','eerste','tweede','derde','vierde','vijfde','zesde','zevende','achtste'];
  const article=(v)=>'een '+v.replace('ander niet-metaal','niet-metaal').replace('overgangsmetaal','overgangsmetaal');
  const out=[];
  for(const t of quizThemes()){
    if(!prefixes[t.group])continue;
    const q=t.questions,n=t.name,low=n.toLocaleLowerCase('nl'),cat=prefixes[t.group]+' · '+n;
    let facts=[];
    if(t.group==='dieren'){
      const count=Number(q[1].answer),group=q[0].answer;
      facts=[
        ['Een '+low+' is '+article(group)+'.',null],
        ['Een '+low+' heeft '+(count===0?'geen poten':count+' poten')+'.','Een '+low+' heeft '+(count===0?'vier poten':count===2?'zes poten':'twee poten')+'.'],
        ['Een '+low+' '+q[2].q.replace(/^Welk dier /,'').replace(/\?$/,'')+'.',null]
      ];
    }else if(t.group==='planeten'){
      const number=Number(q[0].answer);
      const after=q[2].q.match(/na (.+)\?$/),before=q[2].q.match(/voor (.+)\?$/);
      facts=[
        [n+' is de '+ord[number]+' planeet vanaf de zon.',n+' is de '+ord[number===8?1:number+1]+' planeet vanaf de zon.'],
        [n+' '+q[1].q.replace(/^Welke planeet /,'').replace(/\?$/,'')+'.',null],
        [after?after[1]+' wordt vanaf de zon direct gevolgd door '+q[2].answer+'.':before?q[2].answer+' staat direct voor '+before[1]+' vanaf de zon.':null,null]
      ];
    }else if(t.group==='elementen'){
      const symbol=q[0].answer,atomic=q[1].answer,group=q[2].answer;
      facts=[
        ['Het chemische symbool voor '+low+' is '+symbol+'.',null],
        [n+' heeft atoomnummer '+atomic+'.',n+' heeft atoomnummer '+(Number(atomic)+1)+'.'],
        [n+' is '+article(group)+'.',null]
      ];
    }else if(t.group==='muziek'){
      facts=[
        ['De '+low+' is '+article(q[0].answer)+'.',null],
        ['Bij het bespelen van de '+low+' gebruik je doorgaans '+({strijkstok:'een strijkstok',plectrum:'een plectrum'}[q[1].answer]||q[1].answer)+'.',null],
        ['De '+low+' '+q[2].q.replace(/^Welk instrument /,'').replace(/\?$/,'')+'.',null]
      ];
    }else if(t.group==='gerechten'){
      facts=[
        [n+' wordt vaak met '+q[0].answer+' geassocieerd.',null],
        ['Een typisch ingrediënt van '+low+' is '+q[1].answer+'.',null],
        [n+' is '+q[2].q.replace(/^Welk gerecht past bij deze omschrijving: /,'').replace(/\?$/,'')+'.',null]
      ];
    }else if(t.group==='teamsport'){
      let desc=q[1].q.match(/^Welke term bij .+ betekent (.+)\?$/),desc2=q[2].q.match(/^Welke term bij .+ betekent (.+)\?$/);
      if(q[1].answer==='buitenspel')desc=[null,'een overtreding wanneer een aanvaller in buitenspelpositie actief bij het spel betrokken raakt'];
      facts=[
        ['Bij '+low+' staan normaal '+q[0].answer+' spelers per team in het veld.',null],
        [desc?q[1].answer.charAt(0).toUpperCase()+q[1].answer.slice(1)+' betekent bij '+low+' '+desc[1]+'.':null,null],
        [desc2?q[2].answer.charAt(0).toUpperCase()+q[2].answer.slice(1)+' betekent bij '+low+' '+desc2[1]+'.':null,null]
      ];
    }else if(t.group==='spellen'){
      facts=[
        ['Bij '+low+' gebruik je '+q[1].answer+'.',null],
        ['Het doel van '+low+' is '+q[2].answer+'.',null]
      ];
    }
    facts.forEach(([text,falseText],i)=>{if(text)out.push({id:'quiz-'+t.id+'-'+i,category:cat,text,...(falseText?{falseText}:{})});});
  }
  return out;
}
module.exports={makeTopicFacts};
