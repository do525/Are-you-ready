(function quizGame(){
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const selected=new Set();
  window.renderQuizThemeGrid=()=>{
    const grid=document.getElementById('quiz-theme-grid');if(!grid)return;
    const search=(document.getElementById('quiz-theme-search')?.value||'').trim().toLowerCase();
    const themes=window.QUIZ_THEMES||[];
    grid.innerHTML=themes.filter(t=>(t.name+' '+t.group).toLowerCase().includes(search)).map(t=>
      `<button type="button" class="quiz-theme ${selected.has(t.id)?'selected':''}" aria-pressed="${selected.has(t.id)}" onclick="toggleQuizTheme('${t.id}')"><span>${t.icon}</span>${escape(t.name)}</button>`).join('');
    const count=document.getElementById('quiz-theme-count');
    if(count)count.textContent=selected.size?`${selected.size} thema’s · maximaal ${Math.min(12,selected.size*3)} vragen`:`${themes.length} thema’s · 12 gemengde vragen`;
    document.getElementById('quiz-all-themes')?.classList.toggle('selected',!selected.size);
  };
  window.toggleQuizTheme=id=>{if(selected.has(id))selected.delete(id);else selected.add(id);window.renderQuizThemeGrid();};
  window.selectAllQuizThemes=()=>{selected.clear();window.renderQuizThemeGrid();};
  window.renderQuizThemePicker=()=>{window.renderQuizThemeGrid();};
  const icons=[{emoji:'🦊',color:'#b32960'},{emoji:'🚀',color:'#245cbd'},{emoji:'🍋',color:'#a26708'},{emoji:'🐸',color:'#087552'}];
  const playerId=()=>window.roomEngine?.authUid;
  const isHost=()=>Boolean(window.roomEngine?.connected && window.roomSession?.isHost);
  const canVote=()=>Boolean(window.roomEngine?.connected && (isHost()?window.roomSession.hostParticipates:window.roomSession.myParticipates!==false));
  const uidOf=p=>p.uid||((isHost()&&p.name===window.roomSession.hostName)?playerId():null);
  function standings(h){
    return state.players.map(p=>({uid:uidOf(p),name:p.name,avatar:p.avatar||'🦁',score:h.scores[uidOf(p)]||0}))
      .filter(p=>p.uid).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,'nl'));
  }
  function publicState(h){
    const q=h.questions[h.index],phase=h.phase;
    const result={run:h.run,round:h.run+'_'+(h.index+1),index:h.index,total:h.questions.length,phase};
    if(phase==='question'||phase==='answer'){
      result.question={text:q.q,options:q.options,theme:q.theme,icon:q.icon};
      if(phase==='answer')result.correct=q.correct;
    }
    if(phase==='standings'||phase==='finished'||phase==='answer')result.standings=standings(h);
    return result;
  }
  function publish(h,resetVotes=false){
    const quiz=publicState(h);
    window.roomSession.quiz=quiz;
    if(resetVotes)window.roomSession.quizVotes={};
    h.busy=true;h.failed=false;h.lastReset=resetVotes;window.renderKahoot();
    const room=window.roomEngine;
    const payload={quiz};
    if(resetVotes)payload.quizVotes=null;
    h.queue=(h.queue||Promise.resolve()).catch(()=>{}).then(async()=>{
      if(!room.connected||window.quizHost!==h)return;
      await room.write(payload);
      if(quiz.phase==='answer')await room.publishPlayers();
    }).catch(error=>{console.error('Quiz delen mislukt',error);showToast('⚠️ Quizstatus delen mislukt. Probeer opnieuw.');h.failed=true;})
      .finally(()=>{h.busy=false;if(window.quizHost===h)window.renderKahoot();});
  }
  window.retryQuizSync=()=>{const h=window.quizHost;if(isHost()&&h&&!h.busy)publish(h,Boolean(h.lastReset));};
  window.initQuizGame=()=>{
    if(!isHost()){document.getElementById('game-stage').innerHTML='<div class="prompt-card">Maak eerst een QR-kamer voor Quiz.</div>';return;}
    const questions=window.makeQuizQuestions([...selected],12);
    if(!questions.length){showToast('Kies minstens één thema.');return;}
    const h={run:Date.now().toString(36)+Math.random().toString(36).slice(2,7),questions,index:0,phase:'question',scores:{},busy:false,queue:Promise.resolve()};
    window.quizHost=h;window._quizPendingChoice=null;window.roomSession.quizVotes={};window.roomSession.quiz=publicState(h);
    window.renderKahoot();
  };
  window.receiveQuizVotes=session=>{
    if(!session?.quiz || !window.quizHost || session.quiz.run!==window.quizHost.run)return;
    const votes=session.quizVotes||{};
    if(JSON.stringify(window.roomSession.quizVotes||{})===JSON.stringify(votes))return;
    window.roomSession.quizVotes=votes;
    if(state.currentGameId==='kahoot')window.renderKahoot();
  };
  window.submitQuizChoice=async choice=>{
    const quiz=window.roomSession.quiz,uid=playerId();
    if(!canVote()||!uid||quiz?.phase!=='question'||!Number.isInteger(choice)||choice<0||choice>3)return;
    const previous=window.roomSession.quizVotes?.[uid];
    if(previous?.round===quiz.round||window._quizPendingChoice?.round===quiz.round)return;
    const pending={round:quiz.round,choice};window._quizPendingChoice=pending;window._quizVotePending=true;
    if(isHost())window.roomSession.quizVotes={...(window.roomSession.quizVotes||{}),[uid]:pending};
    window.renderKahoot();
    try{await window.roomEngine.writeSessionChild('quizVotes/'+encodeURIComponent(uid),pending);}
    catch(error){
      if(window._quizPendingChoice===pending)window._quizPendingChoice=null;
      if(isHost())delete window.roomSession.quizVotes[uid];
      showToast('⚠️ Stem versturen is mislukt. Probeer opnieuw.');
    } finally {window._quizVotePending=false;window.renderKahoot();}
  };
  window.revealQuizAnswer=()=>{
    const h=window.quizHost,quiz=window.roomSession.quiz;
    if(!isHost()||!h||h.busy||h.failed||window._quizVotePending||h.phase!=='question')return;
    const votes=window.roomSession.quizVotes||{},valid=Object.entries(votes).filter(([uid,v])=>v?.round===quiz.round&&Number.isInteger(v.choice)&&v.choice>=0&&v.choice<4&&state.players.some(p=>uidOf(p)===uid));
    if(!valid.length||(canVote()&&!valid.some(([uid])=>uid===playerId()))){showToast('Stem eerst zelf of wacht op een antwoord.');return;}
    const correct=h.questions[h.index].correct;
    valid.forEach(([uid,v])=>{if(v.choice===correct){h.scores[uid]=(h.scores[uid]||0)+1;const p=state.players.find(x=>uidOf(x)===uid);if(p)p.score=(Number(p.score)||0)+1;}});
    h.phase='answer';publish(h);
  };
  window.advanceQuiz=()=>{
    const h=window.quizHost;if(!isHost()||!h||h.busy||h.failed)return;
    if(h.phase==='answer'){
      if(h.index+1>=h.questions.length){h.phase='finished';publish(h);return;}
      if((h.index+1)%3===0){h.phase='standings';publish(h);return;}
    }else if(h.phase!=='standings')return;
    h.index++;h.phase='question';window._quizPendingChoice=null;publish(h,true);
  };
  window.renderKahoot=()=>{
    const stage=document.getElementById('game-stage');if(!stage)return;
    const quiz=window.roomSession?.quiz;
    if(!quiz){stage.innerHTML='<div class="prompt-card">⏳ Quiz wordt opgehaald…</div>';return;}
    const host=isHost(),h=host?window.quizHost:null,uid=playerId(),votes=window.roomSession.quizVotes||{};
    const own=votes[uid]?.round===quiz.round?votes[uid].choice:
      window._quizPendingChoice?.round===quiz.round?window._quizPendingChoice.choice:null;
    const count=Object.values(votes).filter(v=>v?.round===quiz.round).length;
    const progress=Math.min(100,Math.round((quiz.index+1)/quiz.total*100));
    const retry=host&&h?.failed?'<button class="sub-btn" onclick="retryQuizSync()">🔄 Quiz opnieuw synchroniseren</button>':'';
    const header=retry+`<div class="quiz-header"><div><small>🎯 LIVE QUIZ</small><strong>Vraag ${quiz.index+1} / ${quiz.total}</strong></div><div class="quiz-progress"><i style="width:${progress}%"></i></div></div>`;
    if(quiz.phase==='standings'||quiz.phase==='finished'){
      stage.innerHTML=header+`<section class="quiz-standings"><div class="quiz-trophy end-medal">${Spotlight.art('prijs')}</div><h2>${quiz.phase==='finished'?'Eindstand':'Tussenstand'}</h2>
        ${(quiz.standings||[]).map((p,i)=>`<div class="quiz-rank"><b>${['🥇','🥈','🥉'][i]||'#'+(i+1)}</b><span>${escape(p.avatar)} ${escape(p.name)}</span><strong>${Number(p.score)||0} p</strong></div>`).join('')}</section>`+
        (host&&quiz.phase==='standings'?`<button class="primary-btn cyan" onclick="advanceQuiz()" ${(h?.busy||h?.failed)?'disabled':''}>Volgende 3 vragen →</button>`:'<div class="vk-status-bar">'+(quiz.phase==='finished'?'Quiz afgelopen!':'Wacht op de volgende vragen.')+'</div>');
      return;
    }
    const q=quiz.question;if(!q)return;
    const revealed=quiz.phase==='answer',locked=revealed||own!==null||!canVote()||Boolean(h?.busy||h?.failed);
    stage.innerHTML=header+`<section class="quiz-question"><div class="quiz-category">${escape(q.icon)} ${escape(q.theme)}</div><h2>${escape(q.text)}</h2></section>
      <div class="quiz-answers">${q.options.map((opt,i)=>{
        const correct=revealed&&quiz.correct===i,chosen=own===i;
        return `<button type="button" class="quiz-answer ${correct?'correct':''} ${chosen?'chosen':''}" style="--answer-color:${icons[i].color}" ${locked?'disabled':''} onclick="submitQuizChoice(${i})">
          <span class="quiz-emoji">${icons[i].emoji}</span><span>${escape(opt)}</span>${correct?'<b>✓</b>':chosen?'<b>✓</b>':''}</button>`;
      }).join('')}</div>
      <div class="vk-status-bar">${revealed?(own===null?'Het juiste antwoord is gemarkeerd.':own===quiz.correct?'✅ Goed! Je krijgt 1 punt.':'Het juiste antwoord is gemarkeerd.'):
        own!==null?'✅ Je stem is verstuurd.':canVote()?'Kies een antwoord.':'👀 Je kijkt mee.'}</div>`+
      (host?`<div class="quiz-host-controls"><small>${count} van ${state.players.length} stemmen binnen</small>
        ${revealed?`<button class="primary-btn cyan" onclick="advanceQuiz()" ${(h?.busy||h?.failed)?'disabled':''}>Verder →</button>`:
        `<button class="sub-btn" onclick="revealQuizAnswer()" ${h?.busy||h?.failed||window._quizVotePending||!count||(canVote()&&own===null)?'disabled':''}>Toon antwoord</button>`}</div>`:'');
  };
})();
