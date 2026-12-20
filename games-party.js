function syncBooimitVariantUI() {
  const sCard = document.getElementById('bi-var-snel');
  const wCard = document.getElementById('bi-var-wie');
  if (!sCard || !wCard) return;
  const isSnel = state.booimitVariant === 'snelOpnoemen';
  sCard.classList.toggle('selected', isSnel);
  wCard.classList.toggle('selected', !isSnel);
  sCard.style.borderColor = isSnel ? 'var(--neon-cyan)' : 'rgba(255,255,255,0.12)';
  sCard.style.background = isSnel ? 'rgba(0,245,212,0.12)' : 'rgba(255,255,255,0.04)';
  wCard.style.borderColor = !isSnel ? 'var(--neon-cyan)' : 'rgba(255,255,255,0.12)';
  wCard.style.background = !isSnel ? 'rgba(0,245,212,0.12)' : 'rgba(255,255,255,0.04)';
}

window.selectBooimitVariant = (v) => {
  state.booimitVariant = v;
  playTone(580, 'sine', 0.07);
  syncBooimitVariantUI();
};

function bombEmblemRightTopHtml(explodedNow = false) {
  return `
    <div style="position:absolute;top:10px;right:12px;z-index:4;pointer-events:none;">
      <svg viewBox="0 0 88 88" style="width:68px;height:68px;overflow:visible;filter:drop-shadow(0 6px 14px rgba(0,0,0,0.65));">
        <path d="M52 18 Q68 6 76 14" fill="none" stroke="#facc15" stroke-width="5.5" stroke-linecap="round"/>
        <circle cx="77" cy="14" r="5.5" fill="${explodedNow ? '#ff2a85' : '#ff2a85'}"/>
        <circle cx="44" cy="48" r="31" fill="#181c2e" stroke="#ff6b35" stroke-width="5.5"/>
        <line x1="44" y1="48" x2="35" y2="28" stroke="#00f5d4" stroke-width="4.2" stroke-linecap="round"/>
        <circle cx="44" cy="48" r="4.5" fill="#ffffff"/>
      </svg>
    </div>
  `;
}


window.selectBooimitVariant = (v) => {
  state.booimitVariant = v;
  playTone(580, 'sine', 0.07);
  syncBooimitVariantUI();
};

function syncVerbodenDiffUI() {
  const nCard = document.getElementById('vw-diff-normaal');
  const eCard = document.getElementById('vw-diff-extreem');
  if (!nCard || !eCard) return;
  nCard.classList.toggle('selected', state.verbodenDiff === 'normaal');
  eCard.classList.toggle('selected', state.verbodenDiff === 'extreem');
}

window.selectVerbodenDiff = (diff) => {
  state.verbodenDiff = diff;
  playTone(580, 'sine', 0.07);
  syncVerbodenDiffUI();
};

function renderPlayingCardHtml(card) {
  if (!card) {
    return `<div class="playing-card" style="background:repeating-linear-gradient(45deg,#1e1b4b 0 10px,#312e81 10px 20px);border-color:var(--neon-cyan);align-items:center;justify-content:center;"><span style="font-size:3rem;">🃏</span></div>`;
  }
  return `
    <div class="playing-card ${card.color}">
      <div class="playing-card-corner"><span>${card.txt}</span><span>${card.sym}</span></div>
      <div class="playing-card-center">${card.sym}</div>
      <div class="playing-card-corner bot"><span>${card.txt}</span><span>${card.sym}</span></div>
    </div>
  `;
}

function createDeck52(excludeAces = false) {
  const suits = [
    { id: 'H', sym: '♥', color: 'red', name: 'Harten' },
    { id: 'D', sym: '♦', color: 'red', name: 'Ruiten' },
    { id: 'S', sym: '♠', color: 'black', name: 'Schoppen' },
    { id: 'C', sym: '♣', color: 'black', name: 'Klaveren' }
  ];
  const labels = [
    { val: 2, txt: '2' }, { val: 3, txt: '3' }, { val: 4, txt: '4' },
    { val: 5, txt: '5' }, { val: 6, txt: '6' }, { val: 7, txt: '7' },
    { val: 8, txt: '8' }, { val: 9, txt: '9' }, { val: 10, txt: '10' },
    { val: 11, txt: 'B' }, { val: 12, txt: 'V' }, { val: 13, txt: 'K' },
    { val: 14, txt: 'A' }
  ];
  const deck = [];
  suits.forEach(s => {
    labels.forEach(l => {
      if (excludeAces && l.val === 14) return;
      deck.push({ suit: s.id, sym: s.sym, color: s.color, suitName: s.name, val: l.val, txt: l.txt });
    });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/* =========================
   js/games-party.js
   Party-, woord-, dobbel- & kaartspellen
   ========================= */
function headerPillHtml() {
  const p = currentPlayer();
  return `<div class="turn-pill"><span>${p.avatar}</span><span>Aan de beurt: <strong style="color:var(--neon-yellow);">${p.name}</strong></span><span class="mode-tag ${state.mode}">${state.mode === 'punten' ? '🏆 NORMAAL' : '🍻 DRANK'}</span></div>`;
}

function pointActionButtonHtml() {
  const p = currentPlayer();
  return state.mode === 'punten'
    ? `<button class="primary-btn green" onclick="awardAndAdvanceQuestion()">🏆 +1 Punt voor ${p.name}</button>`
    : `<button class="primary-btn" onclick="awardAndAdvanceQuestion()">🍻 Deel 2 Slokken Uit</button>`;
}

function renderPimpampet() {
  let rot = 0;
  let letter = '?';
  let spinning = false;

  const baseCats = (DATA_POOLS && Array.isArray(DATA_POOLS.pimpampetCats) && DATA_POOLS.pimpampetCats.length > 0)
    ? DATA_POOLS.pimpampetCats
    : ['Land of Stad', 'Beroep', 'Dier', 'Eten of Drinken', 'Beroemdheid', 'Merknaam', 'Sport of Hobby', 'Film of Serie'];

  const extraCats = [
    'Een beroemde film of serie',
    'Iets wat je vindt op een festival',
    'Een snack uit de frituur',
    'Iets wat je meeneemt op vakantie',
    'Een app op je telefoon',
    'Een kleur',
    'Een merk van schoenen of kleding',
    'Een Nederlands gerecht',
    'Iets wat je doet als je dronken bent',
    'Een bekend TV-programma',
    'Iets wat in een tas zit',
    'Een dier in de dierentuin',
    'Een drankje met of zonder alcohol',
    'Een liedje of hit',
    'Iets wat je vindt op een camping',
    'Een lichaamsdeel'
  ];

  const pppPool = Array.from(new Set([...baseCats, ...extraCats]));

  function pickPppCat() {
    return drawUnique('pimpampetCats', pppPool);
  }

  let cat = pickPppCat();
  if (!cat) return endQuestionGame();

  function render() {
    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card" onclick="resetKettingForNext()" style="gap:14px;padding:18px;cursor:pointer;">
        <div class="prompt-category" style="margin-bottom:2px;">CATEGORIE: ${cat}</div>
        <div class="wheel-stage" onclick="spinPpp()" title="Tik op het rad om te draaien" style="width:230px;height:230px;cursor:${spinning ? 'default' : 'pointer'};">
          <div class="wheel-pointer">▼</div>
          <div id="ppp-disc" class="wheel-disc" style="transform:rotate(${rot.toFixed(2)}deg);transition:none;will-change:transform;">
            <div id="ppp-letter-box" class="wheel-letter-center" style="transform:rotate(${(-rot).toFixed(2)}deg);transition:none;">${letter}</div>
          </div>
        </div>
        <div style="font-size:0.78rem;color:var(--neon-cyan);font-weight:800;">
          ${spinning ? '🎡 Het rad draait...' : '👆 Tik op het rad om een letter te draaien'}
        </div>
      </div>
      <button class="primary-btn cyan" ${spinning ? 'disabled style="opacity:0.55;"' : ''} onclick="changePppCat()">VERANDER CATEGORIE 🔄</button>
    `;
  }

  window.changePppCat = () => {
    if (spinning) return;
    cat = pickPppCat();
    if (!cat) return endQuestionGame();
    playTone(540, 'sine', 0.07);
    render();
  };

  window.spinPpp = () => {
    if (spinning) return;
    spinning = true;
    clearActiveTimers();

    const letters = 'ABCDEFGHIJKLMNOPRSTUVWZ'.split('');
    const chosenIdx = Math.floor(Math.random() * letters.length);
    const chosenLetter = letters[chosenIdx];

    const startRot = rot;
    const totalDelta = 1080 + Math.floor(Math.random() * 720);
    const duration = 2400;
    const startTime = performance.now();
    let lastTick = 0;

    playTone(520, 'triangle', 0.12);

    function frame(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      rot = startRot + totalDelta * eased;

      if (progress < 0.92) {
        const cycleIdx = (chosenIdx + Math.floor(progress * 38)) % letters.length;
        letter = letters[cycleIdx];
      } else {
        letter = chosenLetter;
      }

      const disc = document.getElementById('ppp-disc');
      const box = document.getElementById('ppp-letter-box');
      if (disc) disc.style.transform = `rotate(${rot.toFixed(2)}deg)`;
      if (box) {
        box.style.transform = `rotate(${(-rot).toFixed(2)}deg)`;
        box.textContent = letter;
      }

      const tickStep = Math.floor((rot - startRot) / 60);
      if (tickStep > lastTick) {
        lastTick = tickStep;
        playTone(460 + (1 - progress) * 260, 'sine', 0.04, 0.07);
      }

      if (progress < 1) {
        requestTrackedAnimationFrame(frame);
      } else {
        rot = startRot + totalDelta;
        letter = chosenLetter;
        spinning = false;
        playAlarmBellSound();
        nextTurn();
        render();
      }
    }

    requestTrackedAnimationFrame(frame);
  };

  render();
}

function renderTruthOrDare() {
  const pool = (DATA_POOLS && Array.isArray(DATA_POOLS.truthOrDare) && DATA_POOLS.truthOrDare.length > 0)
    ? DATA_POOLS.truthOrDare
    : [
        { type: 'TRUTH', text: 'Wat is je grootste geheim?' },
        { type: 'DARE', text: 'Doe 10 push-ups!' }
      ];

  const truths = pool.filter(x => x && x.type === 'TRUTH');
  const dares = pool.filter(x => x && x.type === 'DARE');
  let activeChoice = null; // null = moet nog kiezen tussen TRUTH of DARE
  let currentCard = null;

  function pickByType(chosenType) {
    const subPool = chosenType === 'TRUTH'
      ? (truths.length ? truths : [{ type: 'TRUTH', text: 'Wat is het stoutste appje dat je ooit hebt gestuurd?' }])
      : (dares.length ? dares : [{ type: 'DARE', text: 'Geef de persoon links van je een compliment van 10 seconden!' }]);

    const poolKey = 'tod_' + chosenType;
    return drawUnique(poolKey, subPool);
  }

  window.chooseTodType = (chosenType) => {
    activeChoice = chosenType;
    currentCard = pickByType(chosenType);
    if (!currentCard) return endQuestionGame();
    playTone(chosenType === 'TRUTH' ? 660 : 760, 'triangle', 0.12);
    render();
  };

  window.todCompleted = () => {
    addPointsToCurrent(state.mode === 'punten' ? 1 : 2);
    nextTurn();
    activeChoice = null;
    currentCard = null;
    render();
  };

  window.todForfeit = () => {
    const p = currentPlayer();
    playExplosionSound();
    if (state.mode === 'punten') {
      p.score = Math.max(0, p.score - 1);
      showToast(`❌ ${p.name} weigert en krijgt -1 punt!`);
    } else {
      showToast(`🍻 ${p.name} weigert en neemt 3 slokken!`);
    }
    nextTurn();
    activeChoice = null;
    currentCard = null;
    render();
  };

  function render() {
    const p = currentPlayer();

    if (!activeChoice || !currentCard) {
      document.getElementById('game-stage').innerHTML = `
        ${headerPillHtml()}
        <div class="prompt-card" style="gap:16px;">
          <div style="font-size:3rem;">🎭</div>
          <div class="prompt-category" style="color:var(--neon-yellow);">MAAK JE KEUZE</div>
          <div class="prompt-text" style="font-size:1.5rem;">${p.avatar} ${p.name}, kies je voor Truth of Dare?</div>
          <p style="font-size:0.82rem;color:var(--text-muted);">Je moet eerst kiezen voordat de opdracht of vraag verschijnt!</p>
          <div class="btn-row" style="margin-top:6px;">
            <button
              onclick="chooseTodType('TRUTH')"
              style="padding:18px 12px;border-radius:18px;border:2px solid #00f5d4;background:rgba(0,245,212,0.16);color:#00f5d4;font-family:'Fredoka',sans-serif;font-size:1.25rem;font-weight:700;cursor:pointer;box-shadow:0 0 20px rgba(0,245,212,0.22);"
            >
              🤔 TRUTH
            </button>
            <button
              onclick="chooseTodType('DARE')"
              style="padding:18px 12px;border-radius:18px;border:2px solid #ff2a85;background:rgba(255,42,133,0.18);color:#ff70ad;font-family:'Fredoka',sans-serif;font-size:1.25rem;font-weight:700;cursor:pointer;box-shadow:0 0 20px rgba(255,42,133,0.25);"
            >
              🔥 DARE
            </button>
          </div>
        </div>
      `;
      return;
    }

    const col = activeChoice === 'TRUTH' ? '#00f5d4' : '#ff2a85';
    const doneLabel = state.mode === 'punten' ? '✅ Voltooid (+1 pt)' : '✅ Voltooid (Deel 2 uit)';
    const skipLabel = state.mode === 'punten' ? '❌ Weigeren (-1 pt)' : '🍻 Weigeren (3 slokken)';

    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card" style="border-color:${col}66;gap:10px;">
        <div class="prompt-category" style="color:${col};font-size:0.9rem;">${activeChoice === 'TRUTH' ? '🤔 TRUTH' : '🔥 DARE'}</div>
        <div class="prompt-text">${currentCard.text}</div>
        <button class="preset-chip" style="margin-top:8px;" onclick="activeChoice=null;currentCard=null;render();">Andere keuze maken ↩️</button>
      </div>
      <div class="btn-row">
        <button class="sub-btn" style="border-color:rgba(255,42,133,0.5);color:#ff85b8;" onclick="todForfeit()">${skipLabel}</button>
        <button class="primary-btn green" onclick="todCompleted()">${doneLabel}</button>
      </div>
    `;
  }

  render();
}

function renderVraagMaarRaak() {
  const activeCatsWithCards = state.vmrSelectedCats.filter(catId => {
    const basePool = VMR_POOL[catId] || [];
    const extraPool = (state.customQuestions && state.customQuestions[catId]) ? state.customQuestions[catId] : [];
    const nhioExtra = (catId === 'nooitHebIkOoit' && state.customNooitHebIkOoit) ? state.customNooitHebIkOoit : [];
    const fullPool = [...basePool, ...extraPool, ...nhioExtra];
    return hasUnusedQuestion('vmr_' + catId, fullPool);
  });

  if (!activeCatsWithCards.length) return endQuestionGame();

  const chosenCatId = activeCatsWithCards[Math.floor(Math.random() * activeCatsWithCards.length)];
  const catMeta = VMR_CATEGORIES.find(c => c.id === chosenCatId) || VMR_CATEGORIES[0];
  const basePool = VMR_POOL[chosenCatId] || [];
  const extraPool = (state.customQuestions && state.customQuestions[chosenCatId]) ? state.customQuestions[chosenCatId] : [];
  const nhioExtra = (chosenCatId === 'nooitHebIkOoit' && state.customNooitHebIkOoit) ? state.customNooitHebIkOoit : [];
  const combinedPool = [...basePool, ...extraPool, ...nhioExtra];
  const text = drawUnique('vmr_' + chosenCatId, combinedPool);
  if (!text) return endQuestionGame();

  let lieVoteOpen = false;
  let lieVotes = {};
  let lieOutcomeMsg = '';

  function formatStatement(raw) {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^nooit heb ik ooit/i.test(trimmed)) return trimmed;
    return `Nooit heb ik ooit ${trimmed.charAt(0).toLowerCase() + trimmed.slice(1)}`;
  }

  function renderCardView() {
    const isNhio = chosenCatId === 'nooitHebIkOoit';
    const voters = state.players.filter((_, idx) => idx !== (state.turnIndex % state.players.length));
    const votesCastCount = Object.keys(lieVotes).length;

    const topLieBarHtml = isNhio ? `
      <div style="display:flex;flex-direction:column;gap:6px;flex-shrink:0;">
        <button
          onclick="toggleLieVotePanel()"
          style="width:100%;padding:9px 12px;border-radius:14px;border:1.5px solid ${lieVoteOpen ? '#ff2a85' : 'rgba(255,42,133,0.65)'};background:${lieVoteOpen ? 'rgba(255,42,133,0.25)' : 'rgba(255,42,133,0.13)'};color:#fff;font-family:'Fredoka',sans-serif;font-size:0.86rem;letter-spacing:0.3px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;"
        >
          <span>🕵️ Liegt ${currentPlayer().name}? Stem nu!</span>
        </button>

        ${lieVoteOpen ? `
          <div style="background:rgba(16,18,32,0.96);border:1.5px solid rgba(255,42,133,0.5);border-radius:16px;padding:9px 10px;display:flex;flex-direction:column;gap:6px;">
            <div style="font-size:0.72rem;font-weight:900;color:#ff85b8;text-transform:uppercase;letter-spacing:0.7px;text-align:center;">
              Stem per speler: liegt ${currentPlayer().name}?
            </div>
            <div style="display:flex;flex-direction:column;gap:5px;">
              ${voters.map((vp) => {
                const origIdx = state.players.indexOf(vp);
                const vChoice = lieVotes[origIdx];
                return `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;background:rgba(255,255,255,0.04);padding:5px 8px;border-radius:11px;">
                    <span style="font-size:0.78rem;font-weight:800;">${vp.avatar} ${vp.name}</span>
                    <div style="display:flex;gap:5px;">
                      <button
                        onclick="castLieVote(${origIdx}, 'lie')"
                        style="padding:4px 9px;border-radius:9px;border:1px solid ${vChoice === 'lie' ? '#ff2a85' : 'rgba(255,255,255,0.16)'};background:${vChoice === 'lie' ? '#ff2a85' : 'rgba(255,255,255,0.06)'};color:#fff;font-size:0.72rem;font-weight:900;cursor:pointer;"
                      >🤥 Liegt</button>
                      <button
                        onclick="castLieVote(${origIdx}, 'truth')"
                        style="padding:4px 9px;border-radius:9px;border:1px solid ${vChoice === 'truth' ? '#00e676' : 'rgba(255,255,255,0.16)'};background:${vChoice === 'truth' ? '#00e676' : 'rgba(255,255,255,0.06)'};color:${vChoice === 'truth' ? '#09090f' : '#fff'};font-size:0.72rem;font-weight:900;cursor:pointer;"
                      >✅ Eerlijk</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
            <button
              onclick="resolveLieVote()"
              style="width:100%;padding:8px;border-radius:12px;border:none;background:linear-gradient(90deg,#ff2a85,#f59e0b);color:#09090f;font-family:'Fredoka',sans-serif;font-size:0.84rem;font-weight:700;cursor:pointer;"
            >
              Bekendmaken (${votesCastCount}/${voters.length} gestemd) 📣
            </button>
          </div>
        ` : ''}

        ${lieOutcomeMsg ? `
          <div style="background:rgba(254,228,64,0.14);border:1.5px solid rgba(254,228,64,0.6);border-radius:14px;padding:7px 10px;font-size:0.78rem;font-weight:800;color:#fef08a;text-align:center;">
            ${lieOutcomeMsg}
          </div>
        ` : ''}
      </div>
    ` : '';

    const customStatementBoxHtml = isNhio ? `
      <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.14);border-radius:16px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;flex-shrink:0;">
        <div style="font-size:0.68rem;font-weight:900;color:var(--neon-cyan);text-transform:uppercase;letter-spacing:0.8px;">
          ✍️ Eigen "Nooit heb ik ooit..." stelling voor volgende ronde
        </div>
        <div style="display:flex;gap:6px;">
          <input
            id="nhio-custom-input"
            class="text-input"
            style="padding:7px 10px;font-size:0.8rem;border-radius:11px;"
            type="text"
            placeholder="bijv. in slaap gevallen tijdens een date..."
            maxlength="110"
          />
          <button
            onclick="addCustomNhioStatement()"
            style="padding:0 12px;border-radius:11px;border:none;background:var(--neon-cyan);color:#09090f;font-family:'Fredoka',sans-serif;font-size:0.82rem;font-weight:700;cursor:pointer;white-space:nowrap;"
          >+ Toevoegen</button>
        </div>
      </div>
    ` : '';

    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      ${topLieBarHtml}
      <div class="prompt-card" onclick="nextVmrCardFromTap()" style="border-color:${catMeta.color}66;padding:16px;cursor:pointer;gap:12px;">
        <div class="prompt-category" style="color:${catMeta.color};">${catMeta.emoji} ${catMeta.name}</div>
        <div class="prompt-text" style="font-size:clamp(1.15rem,4.6vw,1.55rem);">${text}</div>
        <div style="font-size:0.75rem;color:var(--neon-cyan);font-weight:800;margin-top:6px;">
          👆 Tik op de kaart voor de volgende kaart
        </div>
      </div>
      ${customStatementBoxHtml}
      ${pointActionButtonHtml()}
    `;
  }

  window.nextVmrCardFromTap = () => {
    playTone(620, 'sine', 0.08);
    nextTurn();
    renderVraagMaarRaak();
  };

  window.toggleLieVotePanel = () => {
    lieVoteOpen = !lieVoteOpen;
    playTone(620, 'sine', 0.08);
    renderCardView();
  };

  window.castLieVote = (voterIdx, choice) => {
    lieVotes[voterIdx] = choice;
    playTone(choice === 'lie' ? 460 : 720, 'triangle', 0.07);
    renderCardView();
  };

  window.resolveLieVote = () => {
    const lieCount = Object.values(lieVotes).filter(v => v === 'lie').length;
    const truthCount = Object.values(lieVotes).filter(v => v === 'truth').length;
    const target = currentPlayer();
    lieVoteOpen = false;
    playAlarmBellSound();

    if (lieCount > truthCount) {
      if (state.mode === 'drank') {
        lieOutcomeMsg = `🤥 Meerderheid (${lieCount}x Liegt)! ${target.avatar} ${target.name} neemt 2 slokken!`;
      } else {
        lieOutcomeMsg = `🤥 Meerderheid (${lieCount}x Liegt)! ${target.avatar} ${target.name} krijgt -1 strafpunt!`;
        target.score = Math.max(0, target.score - 1);
      }
    } else if (truthCount > lieCount) {
      if (state.mode === 'drank') {
        lieOutcomeMsg = `✅ Meerderheid gelooft ${target.name}! Beschuldigers nemen 1 slok!`;
      } else {
        target.score += 1;
        lieOutcomeMsg = `✅ Meerderheid gelooft ${target.name}! +1 punt voor ${target.name}!`;
      }
    } else {
      lieOutcomeMsg = `⚖️ Gelijkspel (${lieCount} tegen ${truthCount})! Iedereen beslist samen verder.`;
    }
    renderCardView();
  };

  window.addCustomNhioStatement = () => {
    const inp = document.getElementById('nhio-custom-input');
    if (!inp) return;
    const formatted = formatStatement(inp.value);
    if (!formatted) {
      showToast('⚠️ Typ eerst een stelling in!');
      return;
    }
    state.customNooitHebIkOoit.push(formatted);
    inp.value = '';
    playTone(760, 'triangle', 0.12);
    showToast(`✍️ Stelling toegevoegd (${state.customNooitHebIkOoit.length} eigen)`);
  };

  renderCardView();
}

function renderPromptDeck(poolKey, label, color) {
  const pool = (DATA_POOLS && Array.isArray(DATA_POOLS[poolKey]) && DATA_POOLS[poolKey].length > 0)
    ? DATA_POOLS[poolKey]
    : ['Een koe melken', 'Op een gladde ijsbaan schaatsen'];
  const text = drawUnique(poolKey, pool);
  if (!text) return endQuestionGame();
  window.publishRoomPrivatePrompt?.('charades', [text]);
  document.getElementById('game-stage').innerHTML = `
    ${headerPillHtml()}
    <div class="prompt-card">
      <div class="prompt-category" style="color:${color};">${label}</div>
      <div class="prompt-text" data-room-private-text="0">${window.roomPromptText(text)}</div>
    </div>
    <div class="btn-row">
      ${pointActionButtonHtml()}
      <button class="primary-btn cyan" onclick="nextTurn();renderPromptDeck('${poolKey}','${label}','${color}');">Volgende →</button>
    </div>
  `;
}

function renderWieBenIk() {
  const room = window.roomEngine;
  if (room?.connected && window.roomSession?.isHost) return renderRoomWieBenIk();

  const pool = (DATA_POOLS && Array.isArray(DATA_POOLS.wieBenIk) && DATA_POOLS.wieBenIk.length > 0)
    ? DATA_POOLS.wieBenIk
    : ['Lionel Messi', 'Beyoncé', 'SpongeBob'];
  const name = drawUnique('wieBenIk', pool);
  if (!name) return endQuestionGame();
  let revealed = false;
  const renderCard = () => {
    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <button type="button" class="wiebenik-card ${revealed ? 'revealed' : ''}" onclick="window.toggleWieBenIkCard()" aria-label="${revealed ? 'Naam verbergen' : 'Kaart openen'}">
        <span class="wiebenik-card-icon">${revealed ? '✨' : '🙈'}</span>
        <span class="wiebenik-card-label">${revealed ? 'WIE STAAT ER OP JOUW KAART?' : 'HOUD OP JE VOORHOOFD'}</span>
        <span class="wiebenik-card-name">${revealed ? name : 'Tik om je kaart te openen'}</span>
        <span class="wiebenik-card-hint">${revealed ? 'Tik om de naam weer te verbergen' : 'Open de kaart pas als je klaar bent'}</span>
      </button>
      <div class="btn-row">
        ${pointActionButtonHtml()}
        <button class="primary-btn cyan" onclick="nextTurn();renderWieBenIk();">Volgende Naam →</button>
      </div>
    `;
  };
  window.toggleWieBenIkCard = () => { revealed = !revealed; renderCard(); };
  renderCard();
}

function renderVerbodenWoord() {
  clearActiveTimers();
  const diff = state.verbodenDiff || 'normaal';
  let running = true;
  let cardOpened = false;
  let timeLeft = 60;
  let currentItem = null;

  function drawNextVwItem() {
    const pool = diff === 'normaal' ? DATA_POOLS.verbodenNormaal : DATA_POOLS.verbodenExtreem;
    return drawUnique('vw_' + diff, pool);
  }

  function start60Clock() {
    clearActiveTimers();
    const tickTimer = setInterval(() => {
      if (!running) { clearInterval(tickTimer); return; }
      timeLeft--;
      const clockEl = document.getElementById('vw-clock-display');
      if (clockEl) {
        clockEl.textContent = `⏰ ${timeLeft}s`;
        clockEl.style.color = timeLeft <= 10 ? 'var(--neon-pink)' : 'var(--neon-yellow)';
      }
      if (timeLeft <= 0) {
        running = false;
        clearInterval(tickTimer);
        playAlarmBellSound();
        const loser = currentPlayer();
        document.getElementById('game-stage').innerHTML = `
          <div class="prompt-card" style="border-color:var(--neon-pink);">
            <div style="font-size:4rem;">⏰💥</div>
            <div class="prompt-text" style="color:var(--neon-pink);">TRINGGG! 60 SEC OM!</div>
            <p style="margin-top:8px;font-weight:800;">${loser.avatar} ${loser.name} had de telefoon vast!</p>
          </div>
          <div class="btn-row">
            <button class="sub-btn" onclick="openSetup('verbodenWoord');">⚙️ Moeilijkheid</button>
            <button class="primary-btn cyan" onclick="renderVerbodenWoord()">Nieuwe Ronde 🔄</button>
          </div>
        `;
      } else {
        playTone(timeLeft <= 10 ? 780 : 520, 'sine', 0.04, 0.06);
      }
    }, 1000);
    activeTimers.push(tickTimer);
  }

  function render() {
    const diffLabel = diff === 'normaal' ? 'Normaal (1 woord)' : 'Extreem (4 woorden)';
    if (cardOpened && currentItem) window.publishRoomPrivatePrompt?.('verbodenWoord', [currentItem.word, ...currentItem.forbidden]);
    if (!cardOpened) {
      document.getElementById('game-stage').innerHTML = `
        ${headerPillHtml()}
        <div class="prompt-card" onclick="openVerbodenCard()" style="gap:14px;cursor:pointer;">
          <div style="font-size:3.6rem;">⏰🃏</div>
          <div class="prompt-category">${diffLabel.toUpperCase()}</div>
          <div class="prompt-text" style="font-size:1.45rem;color:var(--neon-yellow);">Tik op de kaart om het woord te zien</div>
          <p style="font-size:0.82rem;color:var(--text-muted);max-width:270px;">
            Zodra je op de kaart klikt verschijnt het woord en begint de tikkende klok van 60 seconden te lopen!
          </p>
        </div>
      `;
      return;
    }

    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card" style="gap:12px;">
        <div id="vw-clock-display" style="font-family:'Fredoka',sans-serif;font-size:2.2rem;color:${timeLeft <= 10 ? 'var(--neon-pink)' : 'var(--neon-yellow)'};">
          ⏰ ${timeLeft}s
        </div>
        <div class="prompt-category">${diffLabel.toUpperCase()}</div>
        <div class="prompt-text" data-room-private-text="0" style="color:var(--neon-yellow);font-size:2.1rem;">${window.roomPromptText(currentItem.word)}</div>
        <div style="font-size:0.78rem;color:var(--neon-pink);font-weight:900;">VERBODEN WOORDEN:</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;">
          ${currentItem.forbidden.map((f, i) => `<span class="player-chip" style="border-color:var(--neon-pink);color:#ff85b8;">🚫 <span data-room-private-text="${i + 1}">${window.roomPromptText(f)}</span></span>`).join('')}
        </div>
      </div>
      <div class="btn-row">
        <button class="sub-btn" onclick="running=false;clearActiveTimers();openSetup('verbodenWoord');">⚙️ Moeilijkheid</button>
        <button class="primary-btn green" onclick="vwGuessed()">GERADEN! DOOR →</button>
      </div>
    `;
  }

  window.openVerbodenCard = () => {
    if (cardOpened) return;
    cardOpened = true;
    currentItem = drawNextVwItem();
    if (!currentItem) return endQuestionGame();
    playTone(680, 'triangle', 0.12);
    render();
    start60Clock();
  };

  window.vwGuessed = () => {
    if (!running || !cardOpened) return;
    playTone(740, 'triangle', 0.1);
    nextTurn();
    currentItem = drawNextVwItem();
    if (!currentItem) return endQuestionGame();
    render();
  };

  render();
}

function renderThirtySeconds() {
  clearActiveTimers();
  const words = drawUnique('thirtySeconds', DATA_POOLS.thirtySeconds);
  if (!words) return endQuestionGame();
  const checked = [false, false, false, false, false];
  let timeLeft = 60;
  let started = false;
  let cardOpened = false;

  function finish30Round() {
    clearActiveTimers();
    const pts = checked.filter(Boolean).length;
    showToast(pts > 0 ? `✅ ${pts} goed geraden!` : '0 geraden!');
    nextTurn();
    renderThirtySeconds();
  }

  function start60Timer() {
    if (started) return;
    started = true;
    const t = setInterval(() => {
      timeLeft--;
      if (timeLeft <= 0) {
        clearInterval(t);
        playAlarmBellSound();
        finish30Round();
      } else {
        playTone(timeLeft <= 10 ? 780 : 520, 'sine', 0.04, 0.06);
        render();
      }
    }, 1000);
    activeTimers.push(t);
  }

  window.openThirtyCard = () => {
    if (cardOpened) return;
    cardOpened = true;
    playTone(680, 'triangle', 0.12);
    start60Timer();
    render();
  };

  window.toggle30 = (i) => {
    if (!started) return;
    checked[i] = !checked[i];
    playTone(620, 'sine', 0.08);
    render();
  };

  window.finish30Round = finish30Round;

  function render() {
    window.publishRoomPrivatePrompt?.('thirtySeconds', words);
    if (!cardOpened) {
      document.getElementById('game-stage').innerHTML = `
        ${headerPillHtml()}
        <div class="prompt-card" style="gap:14px;cursor:pointer;" onclick="openThirtyCard()">
          <div style="font-size:3.6rem;">⏰🃏</div>
          <div class="prompt-category">30 SECONDS KAART</div>
          <div class="prompt-text" style="font-size:1.45rem;color:var(--neon-yellow);">Tik op de kaart om het woord te zien</div>
          <p style="font-size:0.82rem;color:var(--text-muted);max-width:270px;">
            Pas zodra je op de kaart klikt verschijnen de 5 begrippen en begint de tikkende klok van 60 seconden te lopen!
          </p>
        </div>
      `;
      return;
    }

    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card" style="justify-content:flex-start;padding:16px;">
        <div style="font-family:'Fredoka',sans-serif;font-size:2.2rem;color:${timeLeft <= 10 ? 'var(--neon-pink)' : 'var(--neon-yellow)'};">
          ⏰ ${timeLeft}s
        </div>
        <div class="thirty-list">
          ${words.map((w, i) => `
            <div class="thirty-item ${checked[i] ? 'checked' : ''}" onclick="toggle30(${i})">
              <span data-room-private-text="${i}">${window.roomPromptText(w)}</span>
              <span>${checked[i] ? '✅' : '⬜'}</span>
            </div>
          `).join('')}
        </div>
      </div>
      <button class="primary-btn green" onclick="finish30Round()">AFRONDEN (${checked.filter(Boolean).length} goed)</button>
    `;
  }

  render();
}

function renderBooimit() {
  clearActiveTimers();
  let bombStarted = false;
  let exploded = false;
  let promptText = '';
  let promptLabel = '';

  function nextBooimitCard() {
    if (state.booimitVariant === 'wieZouHetSnelst') {
      promptLabel = '👀 WIE ZOU HET SNELST...';
      promptText = drawUnique('booimitWieSnelst', DATA_POOLS.booimitWieSnelst);
    } else {
      promptLabel = '💬 NOEM EEN WOORD MET:';
      promptText = drawUnique('booimit', DATA_POOLS.booimit);
    }
    return Boolean(promptText);
  }

  function triggerBoom() {
    if (exploded) return;
    exploded = true;
    clearActiveTimers();
    playExplosionSound();
    const loser = currentPlayer();
    if (state.mode === 'punten') {
      loser.score = Math.max(0, loser.score - 1);
    }

    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card" onclick="renderBooimit()" style="position:relative;gap:12px;border-color:var(--neon-orange);cursor:pointer;">
        ${bombEmblemRightTopHtml(true)}
        <div style="font-size:4.2rem;">💣💥</div>
        <div class="prompt-text" style="color:var(--neon-orange);font-size:2.1rem;">BOEM!!</div>
        <p style="font-size:0.96rem;font-weight:800;color:#fff;">
          ${loser.avatar} ${loser.name} had de telefoon vast toen de bom afging!
        </p>
        <p style="font-size:0.86rem;font-weight:900;color:var(--neon-pink);">
          ${state.mode === 'drank' ? '🍻 Neem nu je slok / adje!' : '🏆 -1 punt voor het scorebord!'}
        </p>
        <p style="font-size:0.76rem;color:#9ca3af;font-weight:800;margin-top:4px;">
          Tik op de kaart voor een nieuwe bom
        </p>
      </div>
    `;
  }

  function renderReadyView() {
    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card" onclick="startHiddenBomb()" style="position:relative;gap:10px;background:linear-gradient(160deg,#181929,#10111d);cursor:pointer;">
        ${bombEmblemRightTopHtml(false)}
        <div class="prompt-text" style="font-size:1.75rem;color:#ffffff;">Tik op de kaart om te beginnen!</div>
        <p style="font-size:0.86rem;color:#9ca3af;font-weight:700;">
          Onzichtbare timer tussen 45 en 60 seconden!
        </p>
      </div>
    `;
  }

  function renderActiveBombView() {
    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card" onclick="passHiddenBomb()" style="position:relative;gap:14px;background:linear-gradient(160deg,#181929,#10111d);cursor:pointer;">
        ${bombEmblemRightTopHtml(false)}
        <div class="prompt-category" style="color:var(--neon-orange);margin-top:8px;">${promptLabel}</div>
        <div class="prompt-text" style="font-size:${state.booimitVariant === 'wieZouHetSnelst' ? '1.45rem' : '3.2rem'};color:var(--neon-yellow);max-width:92%;">
          ${promptText}
        </div>
        <p style="font-size:0.78rem;color:#00f5d4;font-weight:800;">
          Tik op de kaart om door te geven &amp; nieuwe kaart te pakken
        </p>
      </div>
    `;
  }

  window.startHiddenBomb = () => {
    if (bombStarted || exploded) return;
    bombStarted = true;
    if (!nextBooimitCard()) return endQuestionGame();
    playTone(680, 'triangle', 0.14);
    renderActiveBombView();

    const hiddenFuseMs = 45000 + Math.floor(Math.random() * 15001);
    const startTs = Date.now();

    const fuseTimer = setTimeout(() => {
      triggerBoom();
    }, hiddenFuseMs);
    activeTimers.push(fuseTimer);

    const tickInterval = setInterval(() => {
      if (exploded) {
        clearInterval(tickInterval);
        return;
      }
      const elapsed = Date.now() - startTs;
      const ratio = Math.min(1, elapsed / hiddenFuseMs);
      const tickDelay = ratio > 0.75 ? 180 : (ratio > 0.45 ? 360 : 620);
      if (Math.floor(elapsed / tickDelay) !== Math.floor((elapsed - 100) / tickDelay)) {
        playTone(ratio > 0.75 ? 920 : 540, 'sine', 0.04, 0.05);
      }
    }, 100);
    activeTimers.push(tickInterval);
  };

  window.passHiddenBomb = () => {
    if (!bombStarted || exploded) return;
    playTone(760, 'triangle', 0.1);
    nextTurn();
    if (!nextBooimitCard()) return endQuestionGame();
    renderActiveBombView();
  };

  renderReadyView();
}

function renderRaadjeSetup() {
  const catGrid = document.getElementById('raadje-cat-grid');
  const slotsWrap = document.getElementById('raadje-slots-inputs');
  if (!catGrid || !slotsWrap) return;

  catGrid.innerHTML = RAADJE_CATEGORIES.map(c => {
    const active = state.raadjeCatId === c.id;
    return `
      <div class="vmr-cat-chip ${active ? 'active' : ''}" onclick="selectRaadjeCat('${c.id}')">
        <span>${c.emoji}</span>
        <span>${c.name}</span>
      </div>
    `;
  }).join('');

  slotsWrap.innerHTML = state.raadjeCustomSlots.map((val, idx) => `
    <input
      class="text-input"
      style="padding:8px 10px;font-size:0.8rem;border-radius:12px;"
      type="text"
      value="${val.replace(/"/g, '&quot;')}"
      placeholder="Vak ${idx + 1}..."
      maxlength="24"
      oninput="updateRaadjeSlot(${idx}, this.value)"
    />
  `).join('');
}

window.selectRaadjeCat = (catId) => {
  state.raadjeCatId = catId;
  const found = RAADJE_CATEGORIES.find(c => c.id === catId);
  if (found) {
    state.raadjeCustomSlots = [...found.slots];
  }
  playTone(580, 'sine', 0.07);
  renderRaadjeSetup();
};

window.makeCustomRaadje = () => {
  state.raadjeCatId = 'helemaalZelf';
  state.raadjeCustomSlots = ['', '', '', '', '', '', '', ''];
  playTone(640, 'triangle', 0.09);
  renderRaadjeSetup();
  showToast('✏️ Vul nu je eigen 8 vakken in!');
};

window.updateRaadjeSlot = (idx, val) => {
  state.raadjeCustomSlots[idx] = val;
};

document.addEventListener('DOMContentLoaded', () => {
  const fillBtn = document.getElementById('raadje-fill-preset-btn');
  if (fillBtn) {
    fillBtn.textContent = '✏️ Zelf radje maken';
    fillBtn.onclick = () => makeCustomRaadje();
  }
});

function renderRaadjeDraai() {
  const rawSlots = state.raadjeCustomSlots.map((s, i) => (s && s.trim()) ? s.trim() : `Optie ${i + 1}`);
  const sliceColors = ['#ff2a85', '#00f5d4', '#fee440', '#9d4edd', '#00e676', '#ff6b35', '#38bdf8', '#f472b6'];
  const catObj = RAADJE_CATEGORIES.find(c => c.id === state.raadjeCatId) || RAADJE_CATEGORIES[0];

  let rot = 0;
  let spinning = false;
  let result = 'Tik op het rad om te draaien!';

  function buildWheelSvg() {
    let paths = '';
    for (let i = 0; i < 8; i++) {
      const a1 = (i / 8) * Math.PI * 2 - Math.PI / 2 - Math.PI / 8;
      const a2 = a1 + Math.PI / 4;
      const x1 = 120 + Math.cos(a1) * 112;
      const y1 = 120 + Math.sin(a1) * 112;
      const x2 = 120 + Math.cos(a2) * 112;
      const y2 = 120 + Math.sin(a2) * 112;
      const midA = (a1 + a2) / 2;
      const tx = 120 + Math.cos(midA) * 68;
      const ty = 120 + Math.sin(midA) * 68;
      // Tekst langs de straal zodat lange woorden perfect leesbaar zijn
      let deg = (midA * 180) / Math.PI;
      if (deg > 90 && deg < 270) deg += 180;
      const label = rawSlots[i].length > 15 ? rawSlots[i].slice(0, 14) + '…' : rawSlots[i];
      const darkText = ['#00f5d4', '#fee440', '#00e676', '#38bdf8', '#f472b6'].includes(sliceColors[i]);

      paths += `
        <path d="M120 120 L${x1.toFixed(1)} ${y1.toFixed(1)} A112 112 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${sliceColors[i]}" stroke="#09090f" stroke-width="2.5"/>
        <text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="${darkText ? '#09090f' : '#ffffff'}" font-family="Nunito" font-size="8.2" font-weight="900" transform="rotate(${deg.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})">${label}</text>
      `;
    }
    return `
      <svg viewBox="0 0 240 240" style="width:100%;height:100%;border-radius:50%;box-shadow:0 0 30px rgba(255,42,133,0.35);">
        ${paths}
        <circle cx="120" cy="120" r="24" fill="#09090f" stroke="#ffffff" stroke-width="3"/>
        <text x="120" y="126" text-anchor="middle" font-size="16">🎡</text>
      </svg>
    `;
  }

  function render() {
    document.getElementById('game-stage').innerHTML = `
      <div class="turn-pill">
        <span>${catObj.emoji}</span>
        <span>Rad: <strong style="color:var(--neon-yellow);">${catObj.name}</strong></span>
      </div>

      <div class="prompt-card" style="gap:12px;">
        <div class="wheel-stage" onclick="spinDareWheel()" title="Tik op het rad om te draaien" style="width:275px;height:275px;cursor:${spinning ? 'default' : 'pointer'};">
          <div class="wheel-pointer">▼</div>
          <div id="raadje-spinner-disc" style="width:100%;height:100%;transform:rotate(${rot}deg);will-change:transform;">
            ${buildWheelSvg()}
          </div>
        </div>
        <div id="raadje-result-txt" class="prompt-text" style="font-size:1.3rem;color:var(--neon-yellow);">${result}</div>
        <div style="font-size:0.76rem;color:var(--neon-cyan);font-weight:800;">
          ${spinning ? '🎡 Het rad draait...' : '👆 Tik op het rad om te draaien'}
        </div>
      </div>

      <button class="sub-btn" onclick="openSetup('raadjeDraai')">🎡 Kies Ander Rad / Zelf Maken</button>
    `;
  }

  window.spinDareWheel = () => {
    if (spinning) return;
    spinning = true;
    clearActiveTimers();

    const chosenIdx = Math.floor(Math.random() * 8);
    const sliceDeg = 45;
    const baseTarget = (360 - chosenIdx * sliceDeg) % 360;
    const startRot = rot;
    const currentMod = ((startRot % 360) + 360) % 360;
    const delta = (baseTarget - currentMod + 360) % 360;
    const totalDelta = 720 + delta;
    const duration = 2500;
    const startTime = performance.now();

    result = '🎡 Het rad draait...';
    const resEl = document.getElementById('raadje-result-txt');
    if (resEl) resEl.textContent = result;

    let lastTickStep = 0;
    playTone(520, 'triangle', 0.12);

    function stepFrame(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      rot = startRot + totalDelta * eased;

      const disc = document.getElementById('raadje-spinner-disc');
      if (disc) {
        disc.style.transform = `rotate(${rot.toFixed(2)}deg)`;
      }

      const tickStep = Math.floor((rot - startRot) / 45);
      if (tickStep > lastTickStep) {
        lastTickStep = tickStep;
        playTone(460 + (1 - progress) * 280, 'sine', 0.04, 0.07);
      }

      if (progress < 1) {
        requestTrackedAnimationFrame(stepFrame);
      } else {
        rot = startRot + totalDelta;
        if (disc) disc.style.transform = `rotate(${rot.toFixed(2)}deg)`;
        result = rawSlots[chosenIdx];
        playAlarmBellSound();
        spinning = false;
        render();
      }
    }

    requestTrackedAnimationFrame(stepFrame);
  };

  render();
}

function renderGalgje() {
  const pool = (DATA_POOLS && Array.isArray(DATA_POOLS.galgje) && DATA_POOLS.galgje.length > 0)
    ? DATA_POOLS.galgje
    : ['FEESTJE', 'VRIENDEN', 'SPELLETJE', 'BORREL', 'PROOST', 'KAMPIOEN'];
  let word = drawUnique('galgje', window.GameLanguage?.wordList('galgje', pool) || pool);
  if (!word) return endQuestionGame();
  word = String(word).toUpperCase().replace(/[^A-Z]/g, '') || 'FEESTJE';
  const guessed = new Set();
  let wrong = 0;
  const maxWrong = 6;

  function renderVisualBox() {
    if (state.mode === 'drank') {
      // Beker loopt vol van 0/6 tot 6/6 (zoals image_644488.png)
      const fillRatio = Math.min(1, wrong / maxWrong);
      const maxLiquidH = 66;
      const liquidH = Math.round(fillRatio * maxLiquidH);
      const liquidY = 92 - liquidH;
      const overflow = wrong >= maxWrong;

      return `
        <svg viewBox="0 0 220 112" style="width:190px;height:96px;overflow:visible;">
          <defs>
            <clipPath id="mug-clip">
              <rect x="76" y="22" width="54" height="72" rx="8"/>
            </clipPath>
          </defs>
          <!-- Vloeistof in de beker -->
          <g clip-path="url(#mug-clip)">
            ${liquidH > 0 ? `<rect x="76" y="${liquidY}" width="54" height="${liquidH + 4}" fill="#fbbf24"/>` : ''}
            ${liquidH > 0 ? `<rect x="76" y="${liquidY}" width="54" height="7" fill="#ffffff" opacity="0.92"/>` : ''}
          </g>
          ${overflow ? `
            <!-- Overstromend schuim -->
            <path d="M72 22 Q86 10 103 18 Q120 10 134 22 Z" fill="#ffffff"/>
            <path d="M75 22 L75 56" stroke="#fbbf24" stroke-width="5" stroke-linecap="round"/>
            <path d="M131 22 L131 48" stroke="#fbbf24" stroke-width="5" stroke-linecap="round"/>
          ` : ''}
          <!-- Oor van de pul -->
          <path d="M130 36 H146 A10 10 0 0 1 156 46 V68 A10 10 0 0 1 146 78 H130" fill="none" stroke="#ffffff" stroke-width="5.5" stroke-linejoin="round"/>
          <!-- Witte beker omtrek -->
          <rect x="76" y="22" width="54" height="72" rx="9" fill="none" stroke="#ffffff" stroke-width="5.5"/>
        </svg>
        <div style="font-family:'Fredoka',sans-serif;font-size:0.95rem;color:#fee440;margin-top:4px;">
          ${overflow ? '💥 Fouten: 6/6 — Beker stroomt over! Drinken!' : `Fouten: ${wrong}/6 — Beker loopt vol!`}
        </div>
      `;
    } else {
      // Touwbrug boven krokodil van 0/6 tot 6/6 (zoals image_6444aa.png)
      const planks = [0, 1, 2, 3, 4, 5];
      const broken = wrong >= maxWrong;
      const crocX = 112 + wrong * 5;

      return `
        <svg viewBox="0 0 260 112" style="width:235px;height:98px;">
          <!-- Watergolf -->
          <path d="M48 86 Q88 76 130 86 T212 86" fill="none" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"/>
          <!-- Krokodil in het water -->
          <g transform="translate(${crocX}, 83)">
            <ellipse cx="18" cy="3" rx="22" ry="6.5" fill="#22c55e"/>
            <circle cx="5" cy="-2" r="3.5" fill="#fde047"/>
            <circle cx="4.5" cy="-2" r="1.6" fill="#09090f"/>
          </g>
          <!-- Rotsblokken links & rechts -->
          <rect x="20" y="54" width="32" height="44" rx="5" fill="#475569"/>
          <rect x="208" y="54" width="32" height="44" rx="5" fill="#475569"/>

          ${!broken ? `
            <!-- Touwen -->
            <path d="M52 58 Q130 63 208 58" fill="none" stroke="#d97706" stroke-width="2.5"/>
            <!-- 6 Oranje brugplanken (verdwijnen per fout) -->
            ${planks.map(idx => {
              const intact = idx >= wrong;
              const px = 58 + idx * 25;
              return intact
                ? `<rect x="${px}" y="58" width="20" height="6" rx="2" fill="#d97706"/>`
                : `<rect x="${px + 3}" y="72" width="16" height="5" rx="2" fill="#9a3412" opacity="0.45" transform="rotate(24 ${px + 11} 74)"/>`;
            }).join('')}
            <!-- Poppetje op de brug -->
            <g transform="translate(${130 + wrong * 4}, 18)">
              <circle cx="0" cy="7" r="7.5" fill="#fde047"/>
              <line x1="0" y1="15" x2="0" y2="30" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
              <line x1="-8" y1="21" x2="8" y2="21" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
              <line x1="0" y1="30" x2="-6" y2="40" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
              <line x1="0" y1="30" x2="6" y2="40" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
            </g>
          ` : `
            <!-- Ingestorte touwbrug -->
            <path d="M52 58 Q68 80 76 92" fill="none" stroke="#d97706" stroke-width="2.5"/>
            <path d="M208 58 Q192 80 184 92" fill="none" stroke="#d97706" stroke-width="2.5"/>
            <g transform="translate(130, 56) rotate(35)">
              <circle cx="0" cy="7" r="7.5" fill="#fde047"/>
              <line x1="0" y1="15" x2="0" y2="30" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
              <line x1="-8" y1="18" x2="8" y2="18" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
              <line x1="0" y1="30" x2="-6" y2="40" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
              <line x1="0" y1="30" x2="6" y2="40" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
            </g>
          `}
        </svg>
        <div style="font-family:'Fredoka',sans-serif;font-size:0.95rem;color:#fee440;margin-top:2px;">
          ${broken ? '🐊 Fouten: 6/6 — Touwbrug ingestort!' : `Fouten: ${wrong}/6 — Touwbrug stort in!`}
        </div>
      `;
    }
  }

  function render() {
    const won = word.split('').every(ch => guessed.has(ch));
    const lost = wrong >= maxWrong;
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    const p = currentPlayer();

    document.getElementById('game-stage').innerHTML = `
      <div class="turn-pill" style="border-color:rgba(255,255,255,0.16);">
        <span>${p.avatar}</span>
        <span>Beurt: <strong>${p.name}</strong></span>
        <span class="mode-tag ${state.mode}">${state.mode === 'punten' ? '🏆 PUNTEN' : '🍻 DRANK'}</span>
      </div>

      <!-- Visuele kaart (Beker of Touwbrug) -->
      <div style="background:#131424;border:1.5px solid rgba(255,255,255,0.12);border-radius:22px;padding:14px 12px;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 10px 26px rgba(0,0,0,0.45);">
        ${renderVisualBox()}
      </div>

      <!-- Woord-streepjes -->
      <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:0;">
        <div class="hangman-word" style="gap:6px;">
          ${word.split('').map(ch => `
            <div class="letter-slot" style="width:${word.length > 9 ? '22px' : '28px'};height:36px;border-bottom:3.5px solid #00f5d4;font-size:${word.length > 9 ? '1.25rem' : '1.45rem'};color:${lost && !guessed.has(ch) ? '#ff2a85' : '#ffffff'};">
              ${guessed.has(ch) || lost ? ch : ''}
            </div>
          `).join('')}
        </div>
        ${won ? `<div style="color:var(--neon-green);font-family:'Fredoka',sans-serif;font-size:1.05rem;">🎉 GERADEN! ${state.mode === 'punten' ? '+1 Punt!' : 'Deel 2 slokken uit!'}</div>` : ''}
        ${lost ? `<div style="color:var(--neon-pink);font-family:'Fredoka',sans-serif;font-size:1.05rem;">💀 VERLOREN! Het woord was ${word}</div>` : ''}
      </div>

      <!-- 7-koloms A-Z toetsenbord zoals in de screenshots -->
      ${won || lost
        ? `<button class="primary-btn cyan" onclick="nextTurn();renderGalgje();">Volgend Woord →</button>`
        : `<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;width:100%;">
            ${letters.map(l => {
              const isGood = guessed.has(l) && word.includes(l);
              const isBad = guessed.has(l) && !word.includes(l);
              let style = 'background:#1e1f29;border:1px solid rgba(255,255,255,0.08);color:#ffffff;';
              if (isGood) style = 'background:rgba(0,230,118,0.25);border:1.5px solid #00e676;color:#00e676;';
              else if (isBad) style = 'background:rgba(255,42,133,0.14);border:1px solid rgba(255,42,133,0.35);color:rgba(255,255,255,0.28);';
              return `<button style="${style}height:40px;border-radius:11px;font-family:'Fredoka',sans-serif;font-size:0.95rem;font-weight:700;cursor:pointer;" onclick="guessHangman('${l}')">${l}</button>`;
            }).join('')}
          </div>`
      }
    `;
  }

  window.guessHangman = (l) => {
    if (guessed.has(l)) return;
    guessed.add(l);
    if (!word.includes(l)) {
      wrong++;
      playTone(220, 'sawtooth', 0.14);
      if (wrong >= maxWrong) playExplosionSound();
    } else {
      playTone(680, 'triangle', 0.1);
      if (word.split('').every(ch => guessed.has(ch))) {
        playAlarmBellSound();
        addPointsToCurrent(state.mode === 'punten' ? 1 : 2);
      }
    }
    render();
  };

  render();
  setTimeout(applyGooseBoardThemeToStage, 40);
}

function renderKettingreactie() {
  clearActiveTimers();
  let promptItem = drawUnique('kettingPrompts', DATA_POOLS.kettingPrompts);
  if (!promptItem) return endQuestionGame();
  let timeLeft = 5.0;
  let started = false;
  let roundOver = false;
  let streak = 0;

  function startCountdown() {
    clearActiveTimers();
    timeLeft = 5.0;
    started = true;
    roundOver = false;
    const interval = setInterval(() => {
      if (roundOver) {
        clearInterval(interval);
        return;
      }
      timeLeft = Math.max(0, +(timeLeft - 0.1).toFixed(1));
      const numEl = document.getElementById('kr-timer-val');
      const barEl = document.getElementById('kr-timer-bar');
      if (numEl) {
        numEl.textContent = `${timeLeft.toFixed(1)}s`;
        numEl.style.color = timeLeft <= 1.5 ? '#ff2a85' : (timeLeft <= 3.0 ? '#fee440' : '#00f5d4');
      }
      if (barEl) {
        const pct = Math.max(0, (timeLeft / 5.0) * 100);
        barEl.style.width = `${pct}%`;
        barEl.style.background = timeLeft <= 1.5 ? '#ff2a85' : (timeLeft <= 3.0 ? '#fee440' : 'linear-gradient(90deg,#00f5d4,#00e676)');
      }
      if (timeLeft > 0 && Math.round(timeLeft * 10) % 10 === 0) {
        playTone(timeLeft <= 1.5 ? 820 : 540, 'sine', 0.04, 0.06);
      }
      if (timeLeft <= 0) {
        roundOver = true;
        clearInterval(interval);
        playExplosionSound();
        const loser = currentPlayer();
        if (state.mode === 'punten') {
          loser.score += 1;
        }
        render();
      }
    }, 100);
    activeTimers.push(interval);
  }

  function render() {
    const p = currentPlayer();
    const isLetter = promptItem.kind === 'STARTLETTER';
    const badgeText = isLetter ? `🔤 STARTLETTER: ${promptItem.value}` : `🏷️ THEMA: ${promptItem.value}`;
    const pct = Math.max(0, (timeLeft / 5.0) * 100);

    if (roundOver) {
      document.getElementById('game-stage').innerHTML = `
        ${headerPillHtml()}
        <div class="prompt-card" style="gap:12px;border-color:var(--neon-pink);">
          <div style="font-size:3.6rem;">⚡💥</div>
          <div class="prompt-category" style="color:var(--neon-pink);">${badgeText}</div>
          <div class="prompt-text" style="color:var(--neon-pink);font-size:1.7rem;">TIJD OP (0.0s)!</div>
          <p style="font-size:0.9rem;font-weight:800;color:#fff;">
            ${p.avatar} ${p.name} was te laat!
          </p>
          <p style="font-size:0.8rem;color:var(--text-muted);">
            ${state.mode === 'drank' ? '🍻 Neem 2 slokken om de ketting weer op te starten!' : '🏆 +1 strafpunt voor het scorebord!'}
          </p>
          <div style="font-size:0.78rem;color:var(--neon-cyan);font-weight:800;">Ketting lengte deze ronde: ${streak} woorden</div>
        </div>
        <div class="btn-row">
          <button class="sub-btn" onclick="newKettingPrompt()">Nieuw Thema/Letter 🔄</button>
          <button class="primary-btn cyan" onclick="restartKettingSamePrompt()">Doorgaan (5.0s) ⚡</button>
        </div>
      `;
      return;
    }

    if (!started) {
      document.getElementById('game-stage').innerHTML = `
        ${headerPillHtml()}
        <div class="prompt-card" onclick="startKettingByTap()" style="gap:14px;padding:18px;cursor:pointer;">
          <div style="font-size:3.4rem;">⚡🃏</div>
          <div class="prompt-category" style="color:var(--neon-cyan);">KETTINGREACTIE WOORDEN</div>
          <div class="prompt-text" style="font-size:1.5rem;color:var(--neon-yellow);">Tik op de kaart om te starten!</div>
          <p style="font-size:0.82rem;color:var(--text-muted);max-width:270px;">
            Zodra je op de kaart klikt verschijnt de letter of het thema en begint de timer van 5,0s te lopen!
          </p>
        </div>
      `;
      return;
    }

    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card" onclick="resetKettingForNext()" style="gap:14px;padding:18px;cursor:pointer;">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;">
          <span class="card-badge" style="background:rgba(0,245,212,0.16);color:#00f5d4;border:1px solid rgba(0,245,212,0.5);">
            ${isLetter ? '🔤 STARTLETTER' : '🏷️ THEMA'}
          </span>
          <span class="card-badge" style="background:rgba(254,228,64,0.14);color:#fee440;border:1px solid rgba(254,228,64,0.45);">
            🔗 Ketting: ${streak}
          </span>
        </div>

        <div class="prompt-text" style="font-size:${isLetter ? '3.4rem' : '1.9rem'};color:var(--neon-yellow);">
          ${promptItem.value}
        </div>

        <div style="width:100%;max-width:300px;display:flex;flex-direction:column;gap:6px;margin-top:4px;">
          <div id="kr-timer-val" style="font-family:'Fredoka',sans-serif;font-size:2.4rem;line-height:1;color:#00f5d4;">
            ${timeLeft.toFixed(1)}s
          </div>
          <div style="width:100%;height:10px;background:rgba(255,255,255,0.1);border-radius:999px;overflow:hidden;">
            <div id="kr-timer-bar" style="width:${pct}%;height:100%;background:linear-gradient(90deg,#00f5d4,#00e676);transition:width 0.1s linear;"></div>
          </div>
        </div>

        <button class="preset-chip" onclick="event.stopPropagation();newKettingPrompt()">Nieuwe letter / thema 🔄</button><div style="font-size:0.75rem;color:#00e676;font-weight:800;">👆 Tik op de kaart: woord gezegd • reset 5.0s</div>
      </div>


    `;
  }

  window.startKettingByTap = () => {
    if (started) return;
    playTone(680, 'triangle', 0.12);
    startCountdown();
    render();
  };

  window.resetKettingForNext = () => {
    if (!started || roundOver) return;
    streak++;
    playTone(760, 'triangle', 0.11);
    nextTurn();
    render();
    startCountdown();
  };

  window.newKettingPrompt = () => {
    promptItem = drawUnique('kettingPrompts', DATA_POOLS.kettingPrompts);
    if (!promptItem) return endQuestionGame();
    streak = 0;
    playTone(620, 'sine', 0.1);
    render();
    startCountdown();
  };

  window.restartKettingSamePrompt = () => {
    streak = 0;
    nextTurn();
    render();
    startCountdown();
  };

  render();
}

const WEETJES_RAAD = [
  [true, 'Een octopus heeft drie harten.', 'Twee harten pompen bloed naar de kieuwen en één naar de rest van het lichaam.'],
  [false, 'Een octopus heeft maar één hart.', 'Een octopus heeft drie harten.'],
  [true, 'Bananen zijn botanisch gezien bessen.', 'Aardbeien zijn botanisch gezien verzamelvruchten.'],
  [false, 'Aardbeien zijn botanisch gezien bessen.', 'Aardbeien zijn verzamelvruchten.'],
  [true, 'Vlinders proeven met hun pootjes.', 'Ze hebben smaakreceptoren op hun poten.'],
  [false, 'Vlinders proeven uitsluitend met hun tong.', 'Ook hun poten hebben smaakreceptoren.'],
  [true, 'Een lichtjaar is een afstand.', 'Het is de afstand die licht in één jaar aflegt.'],
  [false, 'Een lichtjaar is een tijdseenheid.', 'Een lichtjaar meet afstand.'],
  [true, 'De maan heeft veel minder zwaartekracht dan de aarde.', 'Aan het oppervlak is de zwaartekracht ongeveer een zesde van die op aarde.'],
  [false, 'Op de maan is de zwaartekracht even groot als op aarde.', 'De zwaartekracht op de maan is ongeveer een zesde van die op aarde.'],
  [true, 'Haaien bestonden al voordat de eerste bomen verschenen.', 'De oudste haai achtige fossielen zijn ouder dan de eerste bomen.'],
  [false, 'De eerste bomen verschenen vóór de eerste haaien.', 'Haai achtige dieren bestonden eerder.'],
  [true, 'De aarde draait om de zon.', 'Een omloop duurt ongeveer een jaar.'],
  [false, 'De zon draait in één jaar om de aarde.', 'De aarde draait om de zon.'],
  [true, 'Een volwassen mens heeft meestal 206 botten.', 'Het precieze aantal kan per persoon verschillen.'],
  [false, 'Een volwassen mens heeft meestal 400 botten.', 'Het gebruikelijke aantal is 206.'],
  [true, 'Geluid kan zich door water verplaatsen.', 'Geluid reist door trillingen van de watermoleculen.'],
  [false, 'Geluid kan zich alleen door lucht verplaatsen.', 'Geluid kan ook door water en vaste stoffen reizen.'],
  [true, 'De planeten van ons zonnestelsel draaien om de zon.', 'De maan draait op haar beurt om de aarde.'],
  [false, 'Mars draait om de aarde.', 'Mars draait om de zon.'],
  [true, 'Een jaar op Mars duurt langer dan een jaar op aarde.', 'Mars doet ongeveer 687 aardse dagen over een omloop.'],
  [false, 'Een jaar op Mars duurt korter dan een aardjaar.', 'Een Marsjaar duurt ongeveer 687 aardse dagen.'],
  [true, 'Water bevriest bij normale luchtdruk rond 0 graden Celsius.', 'Zuiver water heeft bij normale luchtdruk een vriespunt van 0 °C.'],
  [false, 'Zuiver water bevriest bij normale luchtdruk op 50 graden Celsius.', 'Het vriespunt ligt rond 0 °C.'],
  [true, 'Een spin heeft acht poten.', 'Spinnen behoren tot de spinachtigen.'],
  [false, 'Een spin heeft zes poten.', 'Spinnen hebben acht poten.'],
  [true, 'Een dag op aarde duurt ongeveer 24 uur.', 'Een zonnedag duurt gemiddeld ongeveer 24 uur.'],
  [false, 'Een dag op aarde duurt ongeveer 12 uur.', 'Een zonnedag duurt gemiddeld ongeveer 24 uur.']
];
function renderWeetjes300() {
  const stage = document.getElementById('game-stage');
  if (!state.weetjesMode) {
    stage.innerHTML = `
      <div class="turn-pill"><span>💡</span><strong>Leuke Weetjes</strong></div>
      <div class="prompt-card" style="gap:14px;">
        <div class="prompt-category">KIES JE SPEELWIJZE</div>
        <button class="primary-btn cyan" onclick="window.chooseWeetjesMode('read')">💡 Gewoon weetje</button>
        <p>Lees om de beurt een leuk feitje.</p>
        <button class="primary-btn gold" onclick="window.chooseWeetjesMode('quiz')">🧠 Raad het weetje</button>
        <p>Raad of de uitspraak waar of niet waar is.</p>
      </div>`;
    return;
  }
  if (state.weetjesMode === 'quiz') { renderWeetjesQuiz(); return; }
  const fact = drawUnique('weetjes300', WEETJES_300);
  if (!fact) return endQuestionGame();
  const used = state.usedItems.weetjes300;
  stage.innerHTML = `
    <div class="turn-pill"><span>💡</span><span>Weetje <strong>${used.length}</strong> van ${WEETJES_300.length}</span></div>
    <div class="prompt-card" onclick="nextWeetjeCard()" style="gap:14px;padding:22px;cursor:pointer;border-color:rgba(56,189,248,0.55);">
      <div style="font-size:3rem;">💡</div><div class="prompt-category" style="color:#38bdf8;">WIST JE DAT...</div>
      <div class="prompt-text" style="font-size:clamp(1.2rem,4.8vw,1.6rem);line-height:1.35;">${fact}</div>
      <div style="color:var(--neon-cyan);font-weight:800;">👆 Volgend weetje</div>
    </div>
    <button class="sub-btn" onclick="state.weetjesMode=null;renderWeetjes300()">Andere speelwijze</button>`;
}
window.chooseWeetjesMode = mode => {
  state.weetjesMode = mode;
  state.weetjesQuiz = { used: [], correct: 0, answered: null, index: null };
  renderWeetjes300();
};
function renderWeetjesQuiz() {
  const quiz = state.weetjesQuiz;
  if (!quiz) { state.weetjesMode = null; renderWeetjes300(); return; }
  if (quiz.index === null) {
    const card = drawUnique('weetjesQuiz', WEETJES_RAAD);
    if (!card) {
      document.getElementById('game-stage').innerHTML = `<div class="prompt-card"><div class="prompt-text">Klaar! ${quiz.correct} van ${quiz.used.length} goed.</div></div>
        <button class="primary-btn cyan" onclick="openSetup(state.currentGameId)">Nieuw potje</button>
        <button class="sub-btn" onclick="state.weetjesMode=null;renderWeetjes300()">Andere speelwijze</button>`;
      return;
    }
    quiz.index = WEETJES_RAAD.indexOf(card);
    quiz.used.push(quiz.index);
  }
  const [truth, statement, explanation] = WEETJES_RAAD[quiz.index];
  const answered = quiz.answered !== null;
  document.getElementById('game-stage').innerHTML = `
    <div class="turn-pill"><span>🧠</span><span>Vraag ${quiz.used.length} van ${WEETJES_RAAD.length} • ${quiz.correct} goed</span></div>
    <div class="prompt-card" style="gap:14px;">
      <div class="prompt-category">RAAD HET WEETJE</div><div class="prompt-text">${statement}</div>
      ${answered ? `<div class="prompt-category" style="color:var(--neon-cyan);">${quiz.answered === truth ? '✅ Goed geraden!' : '❌ Helaas, fout!'}</div>
        <strong>${truth ? 'Waar' : 'Niet waar'}</strong><p>${explanation}</p>` :
        `<div class="btn-row"><button class="primary-btn green" onclick="answerWeetje(true)">✅ Waar</button>
        <button class="primary-btn" onclick="answerWeetje(false)">❌ Niet waar</button></div>`}
    </div>
    ${answered ? '<button class="primary-btn cyan" onclick="nextWeetjeQuiz()">Volgende →</button>' : ''}
    <button class="sub-btn" onclick="state.weetjesMode=null;renderWeetjes300()">Andere speelwijze</button>`;
}
window.answerWeetje = answer => {
  const quiz = state.weetjesQuiz;
  if (!quiz || quiz.answered !== null) return;
  quiz.answered = answer;
  if (answer === WEETJES_RAAD[quiz.index][0]) quiz.correct++;
  playTone(680, 'triangle', 0.1);
  renderWeetjesQuiz();
};
window.nextWeetjeQuiz = () => {
  state.weetjesQuiz.index = null;
  state.weetjesQuiz.answered = null;
  if (state.players.length > 1) nextTurn();
  renderWeetjesQuiz();
};
window.nextWeetjeCard = () => {
  playTone(640, 'sine', 0.08);
  renderWeetjes300();
};
function initKingsen() {
  const RULES = {
    2: { title: '2 • Jij', desc: 'Kies iemand in de groep die 2 slokken moet nemen!' },
    3: { title: '3 • Ik', desc: 'Neem zelf 2 slokken!' },
    4: { title: '4 • Floor', desc: 'Iedereen legt zo snel mogelijk zijn hand op tafel. De laatste drinkt 2 slokken!' },
    5: { title: '5 • Mannen', desc: 'Alle mannen aan tafel nemen 2 slokken!' },
    6: { title: '6 • Vrouwen', desc: 'Alle vrouwen aan tafel nemen 2 slokken!' },
    7: { title: '7 • Heaven', desc: 'Steek je hand in de lucht! Wie als laatste wijst neemt 2 slokken.' },
    8: { title: '8 • Mate (Drinkbuddy)', desc: 'Kies een drinkbuddy: elke keer als jij drinkt, drinkt diegene mee!' },
    9: { title: '9 • Rijmwoord', desc: 'Noem een woord; om de beurt rijmen. Wie niet meer weet neemt 2 slokken!' },
    10: { title: '10 • Categorie', desc: 'Kies een categorie (bijv. biermerken). Wie blijft hangen drinkt 2 slokken!' },
    11: { title: 'Boer • Regel Verzinnen', desc: 'Verzin een nieuwe spelregel! Vul hem hieronder in zodat iedereen hem kan terugzien.' },
    12: { title: 'Vrouw • Vragenronde', desc: 'Stel een vraag aan iemand. Die mag alleen antwoorden met een nieuwe vraag!' },
    13: { title: "Koning • King's Cup!", desc: 'Schenk een scheut van je drankje in het midden! De 4e Koning drinkt hem leeg!' },
    14: { title: 'Aas • Waterval!', desc: 'Iedereen begint tegelijk te drinken. Niemand mag stoppen voordat de speler voor hem stopt!' }
  };

  let deck = createDeck52(false);
  let currentCard = null;
  let kingsDrawn = 0;
  let customRules = [];
  let kingsBuddies = [];

  window.openKingsenInfoModal = () => {
    const modal = document.getElementById('goose-action-modal');
    document.getElementById('goose-modal-icon').textContent = '👯📜';
    document.getElementById('goose-modal-title').textContent = 'Drinkbuddies & Nieuwe Regels';
    const bHtml = kingsBuddies.length
      ? kingsBuddies.map(b => `<div style="padding:6px 10px;border-radius:10px;background:rgba(192,132,252,0.16);margin-bottom:4px;">${b.from} 👯 ${b.to}</div>`).join('')
      : '<div style="color:var(--text-muted);font-size:0.8rem;">Nog geen drinkbuddies gekozen.</div>';
    const rHtml = customRules.length
      ? customRules.map((r, i) => `<div style="padding:6px 10px;border-radius:10px;background:rgba(0,245,212,0.12);margin-bottom:4px;">#${i + 1}: ${r}</div>`).join('')
      : '<div style="color:var(--text-muted);font-size:0.8rem;">Nog geen nieuwe regels verzonnen.</div>';
    document.getElementById('goose-modal-text').innerHTML = `
      <div style="text-align:left;margin-bottom:10px;"><strong style="color:#c084fc;">👯 Drinkbuddies:</strong>${bHtml}</div>
      <div style="text-align:left;"><strong style="color:#00f5d4;">📜 Verzonnen Regels:</strong>${rHtml}</div>
    `;
    document.getElementById('goose-modal-extra').innerHTML = '';
    document.getElementById('goose-modal-ok-btn').textContent = 'Sluiten';
    document.getElementById('goose-modal-ok-btn').onclick = () => modal.classList.remove('open');
    modal.classList.add('open');
  };

  window.pickKingsenMate = (mateName) => {
    const cur = currentPlayer();
    kingsBuddies.push({ from: `${cur.avatar} ${cur.name}`, to: mateName });
    playTone(720, 'triangle', 0.1);
    showToast(`👯 ${cur.name} koos ${mateName} als drinkbuddy!`);
    render();
  };

  window.saveKingsenCustomRule = () => {
    const inp = document.getElementById('kingsen-rule-input');
    if (!inp || !inp.value.trim()) return;
    customRules.push(inp.value.trim());
    inp.value = '';
    playTone(700, 'triangle', 0.1);
    showToast('📜 Nieuwe regel opgeslagen!');
    render();
  };

  function render() {
    const p = currentPlayer();
    const rule = currentCard ? RULES[currentCard.val] : null;
    const isFourthKing = currentCard && currentCard.val === 13 && kingsDrawn === 4;

    let extraInteractiveHtml = '';
    if (currentCard && currentCard.val === 8) {
      const others = state.players.filter((_, idx) => idx !== (state.turnIndex % state.players.length));
      extraInteractiveHtml = `
        <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;">
          ${others.map(o => `<button class="preset-chip" style="border-color:#c084fc;" onclick="event.stopPropagation();pickKingsenMate('${o.avatar} ${o.name}')">👯 ${o.avatar} ${o.name}</button>`).join('')}
        </div>
      `;
    } else if (currentCard && currentCard.val === 11) {
      extraInteractiveHtml = `
        <div style="margin-top:8px;display:flex;gap:6px;" onclick="event.stopPropagation()">
          <input id="kingsen-rule-input" class="text-input" style="padding:7px 10px;font-size:0.8rem;" placeholder="Typ nieuwe regel..." maxlength="70" />
          <button class="add-btn" style="font-size:0.85rem;padding:0 12px;" onclick="saveKingsenCustomRule()">Opslaan</button>
        </div>
      `;
    }

    document.getElementById('game-stage').innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
        <div class="turn-pill">
          <span>${p.avatar}</span>
          <span>Beurt: <strong>${p.name}</strong></span>
          <span style="color:var(--neon-yellow);">• 👑 ${kingsDrawn}/4</span>
        </div>
        <button class="preset-chip" style="border-color:#c084fc;" onclick="openKingsenInfoModal()">👯 Buddies &amp; Regels</button>
      </div>

      <div onclick="drawKingsenCard()" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;min-height:0;cursor:pointer;">
        <div>
          ${renderPlayingCardHtml(currentCard)}
        </div>

        <div style="width:100%;background:var(--bg-card);border:1.5px solid ${isFourthKing ? '#ff3b30' : 'rgba(254,228,64,0.35)'};border-radius:18px;padding:12px;text-align:center;">
          <div style="font-family:'Fredoka',sans-serif;font-size:1.15rem;color:${isFourthKing ? '#ff453a' : 'var(--neon-yellow)'};">
            ${rule ? rule.title : 'Tik op de kaart om te trekken'}
          </div>
          <div style="font-size:0.84rem;color:#e2e8f0;margin-top:4px;">
            ${rule ? rule.desc : 'Klik direct op de kaart voor de volgende kaart!'}
          </div>
          ${extraInteractiveHtml}
        </div>
        <div style="font-size:0.75rem;color:var(--neon-cyan);font-weight:800;">👆 Tik op de kaart voor een nieuwe kaart</div>
      </div>
    `;
  }

  window.drawKingsenCard = () => {
    if (deck.length === 0) {
      deck = createDeck52(false);
      kingsDrawn = 0;
    }
    currentCard = deck.pop();
    if (currentCard.val === 13) {
      kingsDrawn = Math.min(4, kingsDrawn + 1);
    }
    playTone(640, 'triangle', 0.1);
    nextTurn();
    render();
  };

  render();
}

function initBussen() {
  let deck = createDeck52(false);
  const bPlayers = state.players.map(p => ({ name: p.name, avatar: p.avatar, cards: [] }));
  let stage = 'prelim';
  let prelimRound = 0;
  let prelimPlayerIdx = 0;
  let lastFeedback = 'Ronde 1 van 4: Is je eerste kaart Rood of Zwart?';

  let pyramidCards = [];
  let pyramidRevealed = 0;

  let busPlayerIdx = 0;
  let busCards = [];
  let busStep = 0;
  let matchPlayer = null;
  const BUS_LENGTH = 7;

  function cardMiniHtml(c, hidden = false) {
    if (hidden) return `<div class="mini-card back">?</div>`;
    return `<div class="mini-card ${c.color}"><span>${c.txt}${c.sym}</span></div>`;
  }

  function topPlayersCardsStripHtml(activeIdx = -1) {
    return `
      <div style="display:flex;flex-wrap:wrap;gap:5px;justify-content:center;background:rgba(16,18,32,0.92);border:1px solid rgba(255,255,255,0.14);border-radius:14px;padding:6px 8px;flex-shrink:0;">
        ${bPlayers.map((pl, idx) => {
          const isAct = idx === activeIdx;
          const cardsTxt = pl.cards.length > 0
            ? pl.cards.map(c => `<span style="color:${c.color === 'red' ? '#fb7185' : '#e2e8f0'};font-weight:900;">${c.txt}${c.sym}</span>`).join(' ')
            : '<span style="opacity:0.45;">—</span>';
          return `
            <div style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;font-size:0.72rem;background:${isAct ? 'rgba(0,245,212,0.16)' : 'rgba(255,255,255,0.05)'};border:1px solid ${isAct ? 'var(--neon-cyan)' : 'rgba(255,255,255,0.1)'};">
              <span>${pl.avatar} <strong>${pl.name}:</strong></span>
              <span>${cardsTxt}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function render() {
    const el = document.getElementById('game-stage');

    if (stage === 'prelim') {
      const p = bPlayers[prelimPlayerIdx];
      const roundTitles = [
        'Ronde 1/4: Rood of Zwart?',
        'Ronde 2/4: Hoger of Lager?',
        'Ronde 3/4: Binnen of Buiten?',
        'Ronde 4/4: Welk Symbool?'
      ];

      let buttonsHtml = '';
      if (prelimRound === 0) {
        buttonsHtml = `
          <div class="btn-row">
            <button class="primary-btn" style="background:#e11d48;" onclick="bussenPrelimGuess('red')">♥️♦️ ROOD</button>
            <button class="primary-btn" style="background:#334155;" onclick="bussenPrelimGuess('black')">♠️♣️ ZWART</button>
          </div>`;
      } else if (prelimRound === 1) {
        buttonsHtml = `
          <div class="btn-row">
            <button class="primary-btn cyan" onclick="bussenPrelimGuess('lower')">⬇️ LAGER dan ${p.cards[0].txt}</button>
            <button class="primary-btn" onclick="bussenPrelimGuess('higher')">⬆️ HOGER dan ${p.cards[0].txt}</button>
          </div>`;
      } else if (prelimRound === 2) {
        const lo = Math.min(p.cards[0].val, p.cards[1].val);
        const hi = Math.max(p.cards[0].val, p.cards[1].val);
        buttonsHtml = `
          <div class="btn-row">
            <button class="primary-btn green" onclick="bussenPrelimGuess('in')">↔️ BINNEN (${lo}-${hi})</button>
            <button class="primary-btn gold" onclick="bussenPrelimGuess('out')">↕️ BUITEN (${lo}-${hi})</button>
          </div>`;
      } else {
        buttonsHtml = `
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">
            <button class="sub-btn" style="color:#fb7185;font-size:1.25rem;" onclick="bussenPrelimGuess('H')">♥</button>
            <button class="sub-btn" style="color:#fb7185;font-size:1.25rem;" onclick="bussenPrelimGuess('D')">♦</button>
            <button class="sub-btn" style="color:#fff;font-size:1.25rem;" onclick="bussenPrelimGuess('S')">♠</button>
            <button class="sub-btn" style="color:#fff;font-size:1.25rem;" onclick="bussenPrelimGuess('C')">♣</button>
          </div>`;
      }

      el.innerHTML = `
        ${topPlayersCardsStripHtml(prelimPlayerIdx)}

        <div class="turn-pill">
          <span>🚌</span>
          <span>${roundTitles[prelimRound]}</span>
        </div>

        <div style="text-align:center;font-family:'Fredoka',sans-serif;font-size:1.35rem;color:var(--neon-yellow);">
          ${p.avatar} ${p.name}
        </div>

        <div style="display:flex;justify-content:center;gap:8px;margin:4px 0;">
          ${[0,1,2,3].map(i => p.cards[i] ? cardMiniHtml(p.cards[i]) : cardMiniHtml(null, true)).join('')}
        </div>

        <div class="vk-status-bar">${lastFeedback}</div>

        ${buttonsHtml}
      `;
      return;
    }

    if (stage === 'pyramid') {
      const rows = [
        { indices: [9], sips: 4 },
        { indices: [7, 8], sips: 3 },
        { indices: [4, 5, 6], sips: 2 },
        { indices: [0, 1, 2, 3], sips: 1 }
      ];
      const latestCard = pyramidRevealed > 0 ? pyramidCards[pyramidRevealed - 1] : null;
      const latestSips = pyramidRevealed <= 4 ? 1 : pyramidRevealed <= 7 ? 2 : pyramidRevealed <= 9 ? 3 : 4;

      el.innerHTML = `
        ${topPlayersCardsStripHtml(-1)}

        <div class="turn-pill">
          <span>🔺</span>
          <span>De Piramide (${pyramidRevealed}/10)</span>
        </div>

        <div style="display:flex;flex-direction:column;gap:5px;align-items:center;justify-content:center;flex:1;">
          ${rows.map(r => `
            <div style="display:flex;gap:6px;align-items:center;">
              <span style="font-size:0.68rem;font-weight:800;color:var(--neon-yellow);width:36px;">${r.sips} slok</span>
              ${r.indices.map(idx => idx < pyramidRevealed ? cardMiniHtml(pyramidCards[idx]) : cardMiniHtml(null, true)).join('')}
            </div>
          `).join('')}
        </div>

        <div class="vk-status-bar">
          ${!latestCard
            ? 'Draai de piramide-kaarten om! Heb je een match? Leg af & deel slokken uit!'
            : `Omgedraaid: <strong>${latestCard.txt}${latestCard.sym}</strong>! Wie deze waarde heeft mag <strong>${latestSips} slok(ken)</strong> uitdelen!`}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:5px;justify-content:center;">
          ${bPlayers.map((pl, idx) => pyramidRevealed && pl.cards.some(c => c.val === pyramidCards[pyramidRevealed - 1].val) ? `
            <button class="preset-chip" style="border-color:var(--neon-cyan);" onclick="bussenSelectMatch(${idx})">
              ${pl.avatar} ${pl.name} heeft een match
            </button>` : '').join('')}
          ${matchPlayer !== null ? bPlayers.map((pl, idx) => `<button class="preset-chip" onclick="bussenDiscardMatch(${matchPlayer}, ${idx})">Deel uit aan ${pl.name}</button>`).join('') : ''}
        </div>

        <div class="vk-status-bar">${lastFeedback}</div>
        ${pyramidRevealed < 10
          ? `<button class="bussen-next-card" onclick="bussenFlipPyramid()" aria-label="Draai volgende piramidekaart">🂠<small>Tik op de kaart om te draaien</small></button>`
          : `<button class="primary-btn" onclick="bussenStartBus()">NAAR DE BUS 🚌</button>`
        }
      `;
      return;
    }

    if (stage === 'bus') {
      const loser = bPlayers[busPlayerIdx];
      const busPrompts = Array.from({ length: BUS_LENGTH }, (_, idx) => 'Stap ' + (idx + 1) + '/' + BUS_LENGTH + ': ' + ['Rood of zwart?', 'Hoger of lager?', 'Binnen of buiten?', 'Welk symbool?'][idx % 4]);

      let busBtns = '';
      if (busStep % 4 === 0) {
        busBtns = `
          <div class="btn-row">
            <button class="primary-btn" style="background:#e11d48;" onclick="bussenBusGuess('red')">♥️♦️ ROOD</button>
            <button class="primary-btn" style="background:#334155;" onclick="bussenBusGuess('black')">♠️♣️ ZWART</button>
          </div>`;
      } else if (busStep % 4 === 1) {
        busBtns = `
          <div class="btn-row">
            <button class="primary-btn cyan" onclick="bussenBusGuess('lower')">⬇️ LAGER dan ${busCards[busStep - busStep % 4].txt}</button>
            <button class="primary-btn" onclick="bussenBusGuess('higher')">⬆️ HOGER dan ${busCards[busStep - busStep % 4].txt}</button>
          </div>`;
      } else if (busStep % 4 === 2) {
        const lo = Math.min(busCards[busStep - busStep % 4].val, busCards[busStep - busStep % 4 + 1].val);
        const hi = Math.max(busCards[busStep - busStep % 4].val, busCards[busStep - busStep % 4 + 1].val);
        busBtns = `
          <div class="btn-row">
            <button class="primary-btn green" onclick="bussenBusGuess('in')">↔️ BINNEN (${lo}-${hi})</button>
            <button class="primary-btn gold" onclick="bussenBusGuess('out')">↕️ BUITEN (${lo}-${hi})</button>
          </div>`;
      } else {
        busBtns = `
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">
            <button class="sub-btn" style="color:#fb7185;font-size:1.25rem;" onclick="bussenBusGuess('H')">♥</button>
            <button class="sub-btn" style="color:#fb7185;font-size:1.25rem;" onclick="bussenBusGuess('D')">♦</button>
            <button class="sub-btn" style="color:#fff;font-size:1.25rem;" onclick="bussenBusGuess('S')">♠</button>
            <button class="sub-btn" style="color:#fff;font-size:1.25rem;" onclick="bussenBusGuess('C')">♣</button>
          </div>`;
      }

      el.innerHTML = `
        <div class="turn-pill">
          <span>🚌</span>
          <span>IN DE BUS: <strong>${loser.avatar} ${loser.name}</strong></span>
        </div>

        <div style="text-align:center;font-family:'Fredoka',sans-serif;font-size:1.2rem;color:var(--neon-pink);">
          ${busPrompts[busStep]}
        </div>

        <div style="display:flex;justify-content:center;gap:10px;margin:10px 0;">
          ${Array.from({ length: BUS_LENGTH }, (_, i) => busCards[i] ? cardMiniHtml(busCards[i]) : cardMiniHtml(null, true)).join('')}
        </div>

        <div class="vk-status-bar">${lastFeedback}</div>
        ${busBtns}
      `;
      return;
    }

    if (stage === 'done') {
      const survivor = bPlayers[busPlayerIdx];
      el.innerHTML = `
        <div class="prompt-card" style="border-color:var(--neon-green);">
          <div style="font-size:4rem;margin-bottom:8px;">🚌🎉</div>
          <div class="prompt-text" style="color:var(--neon-green);">${survivor.avatar} ${survivor.name} IS UIT DE BUS!</div>
          <p style="color:var(--text-muted);font-size:0.88rem;margin-top:8px;">Alle 7 kaarten goed geraden!</p>
        </div>
        <button class="primary-btn cyan" onclick="initBussen()">Nieuwe Slokkenrit 🔄</button>
      `;
    }
  }

  window.bussenPrelimGuess = (choice) => {
    const p = bPlayers[prelimPlayerIdx];
    const card = deck.pop();
    let ok = false;

    if (prelimRound === 0) ok = (card.color === choice);
    else if (prelimRound === 1) {
      const prev = p.cards[0].val;
      ok = (choice === 'higher' && card.val > prev) || (choice === 'lower' && card.val < prev);
    } else if (prelimRound === 2) {
      const lo = Math.min(p.cards[0].val, p.cards[1].val);
      const hi = Math.max(p.cards[0].val, p.cards[1].val);
      ok = (choice === 'in' && card.val > lo && card.val < hi) || (choice === 'out' && (card.val < lo || card.val > hi));
    } else ok = (card.suit === choice);

    p.cards.push(card);
    if (ok) {
      playTone(720, 'triangle', 0.12);
      lastFeedback = `✅ Goed! ${p.name} trok ${card.txt}${card.sym}.`;
    } else {
      playTone(200, 'sawtooth', 0.18);
      lastFeedback = `❌ Fout! Het was ${card.txt}${card.sym}. ${p.name} neemt ${prelimRound + 1} slok(ken)!`;
    }

    prelimPlayerIdx++;
    if (prelimPlayerIdx >= bPlayers.length) {
      prelimPlayerIdx = 0;
      prelimRound++;
      if (prelimRound >= 4) {
        pyramidCards = deck.splice(0, 10);
        pyramidRevealed = 0;
        stage = 'pyramid';
      }
    }
    state.turnIndex = prelimPlayerIdx;
    if (window.roomEngine?.connected && window.roomSession?.isHost) window.roomEngine.publishTurn().catch(() => {});
    render();
  };

  window.bussenFlipPyramid = () => {
    if (pyramidRevealed >= 10) return;
    pyramidRevealed++; matchPlayer = null;
    lastFeedback = "Kies een speler met een passende kaart om slokken uit te delen.";
    playTone(560, 'sine', 0.1);
    render();
  };

  window.bussenSelectMatch = pIdx => { matchPlayer = pIdx; render(); };
  window.bussenDiscardMatch = (pIdx, recipientIdx = pIdx) => {
    if (pyramidRevealed === 0) return;
    const targetVal = pyramidCards[pyramidRevealed - 1].val;
    const pl = bPlayers[pIdx];
    const cardIdx = pl.cards.findIndex(c => c.val === targetVal);
    if (cardIdx === -1) {
      showToast(`${pl.name} heeft geen ${pyramidCards[pyramidRevealed - 1].txt} in zijn hand!`);
      return;
    }
    const removed = pl.cards.splice(cardIdx, 1)[0];
    const sips = pyramidRevealed <= 4 ? 1 : pyramidRevealed <= 7 ? 2 : pyramidRevealed <= 9 ? 3 : 4;
    playTone(780, 'triangle', 0.14);
    lastFeedback = `${pl.name} legt ${removed.txt}${removed.sym} af en deelt ${sips} slok(ken) uit aan ${bPlayers[recipientIdx]?.name || pl.name}.`;
    matchPlayer = null;
    render();
  };

  window.bussenStartBus = () => {
    let maxCards = -1;
    busPlayerIdx = 0;
    bPlayers.forEach((pl, idx) => {
      if (pl.cards.length > maxCards) {
        maxCards = pl.cards.length;
        busPlayerIdx = idx;
      }
    });
    if (deck.length < BUS_LENGTH) {
      const used = new Set([...bPlayers.flatMap(p => p.cards), ...pyramidCards].map(c => c.val + c.suit));
      deck = createDeck52(false).filter(c => !used.has(c.val + c.suit));
    }
    state.turnIndex = busPlayerIdx;
    if (window.roomEngine?.connected && window.roomSession?.isHost) window.roomEngine.publishTurn().catch(() => {});
    busCards = [];
    busStep = 0;
    stage = 'bus';
    lastFeedback = `${bPlayers[busPlayerIdx].avatar} ${bPlayers[busPlayerIdx].name} heeft de meeste kaarten (${maxCards}) en moet de bus in!`;
    render();
  };

  window.bussenBusGuess = (choice) => {
    if (!deck.length) {
      const inUse = new Set([...bPlayers.flatMap(p => p.cards), ...pyramidCards, ...busCards].map(c => c.val + c.suit));
      deck = createDeck52(false).filter(c => !inUse.has(c.val + c.suit));
    }
    if (!deck.length) { lastFeedback = 'Geen vrije kaarten meer beschikbaar.'; render(); return; }
    const card = deck.pop();
    let ok = false;

    if (busStep % 4 === 0) ok = (card.color === choice);
    else if (busStep % 4 === 1) ok = (choice === 'higher' && card.val > busCards[busStep - busStep % 4].val) || (choice === 'lower' && card.val < busCards[busStep - busStep % 4].val);
    else if (busStep % 4 === 2) {
      const lo = Math.min(busCards[busStep - busStep % 4].val, busCards[busStep - busStep % 4 + 1].val);
      const hi = Math.max(busCards[busStep - busStep % 4].val, busCards[busStep - busStep % 4 + 1].val);
      ok = (choice === 'in' && card.val > lo && card.val < hi) || (choice === 'out' && (card.val < lo || card.val > hi));
    } else ok = (card.suit === choice);

    if (ok) {
      busCards.push(card);
      busStep++;
      playTone(740, 'triangle', 0.14);
      if (busStep >= BUS_LENGTH) stage = 'done';
      else lastFeedback = `✅ Goed! ${card.txt}${card.sym} — Door naar stap ${busStep + 1}/${BUS_LENGTH}!`;
    } else {
      playTone(180, 'sawtooth', 0.25);
      const sips = busStep + 1;
      lastFeedback = `❌ Fout! Het was ${card.txt}${card.sym}! Neem ${sips} slok(ken) en begin weer bij stap 1!`;
      busCards = [];
      busStep = 0;
    }
    render();
  };

  render();
}

function initPaardenrace() {
  const horses = [
    {suit:'S',sym:'♠',name:'Schoppen',color:'#67e8f9'},
    {suit:'C',sym:'♣',name:'Klaveren',color:'#86efac'},
    {suit:'H',sym:'♥',name:'Harten',color:'#fda4af'},
    {suit:'D',sym:'♦',name:'Ruiten',color:'#fde047'}
  ];
  const finish = 7, positions = {S:0,C:0,H:0,D:0};
  const bets = [];
  let phase = 'bets', choice = 'S', stake = 1, deck = [], card = null, winner = null;
  let message = 'Kies je paard en inzet.';
  state.turnIndex = 0;
  const horse = suit => horses.find(h => h.suit === suit);
  function render() {
    const p = currentPlayer();
    const lanes = horses.map(h => '<div class="race-lane" style="--horse-color:'+h.color+'"><strong>A'+h.sym+'</strong><div class="race-track">'+
      Array.from({length:finish+1},(_,i)=>'<span class="race-step '+(positions[h.suit]===i?'occupied':'')+'">'+
        (positions[h.suit]===i?'🐎':i===finish?'🏁':i===0?'S':i)+'</span>').join('')+'</div></div>').join('');
    const setup = phase === 'bets' ? `
      <section class="race-setup">
        <h3>Inzet van ${p.name}</h3>
        <div class="race-choices">${horses.map(h=>`<button type="button" class="preset-chip ${choice===h.suit?'selected':''}" style="--horse-color:${h.color}" onclick="raceChoose('${h.suit}')">A${h.sym} ${h.name}</button>`).join('')}</div>
        <div class="race-choices">${[1,2,3,4,5].map(n=>`<button type="button" class="preset-chip ${stake===n?'selected':''}" onclick="raceStake(${n})">${n} slok${n===1?'':'ken'}</button>`).join('')}</div>
        <button class="primary-btn cyan" onclick="raceConfirm()">Inzet bevestigen →</button>
      </section>` : '';
    document.getElementById('game-stage').innerHTML = `
      <div class="turn-pill" data-race-phase="${phase}">🏇 <strong>${phase==='bets'?'Inzetten kiezen':phase==='race'?'De race loopt':'Race afgelopen'}</strong></div>
      ${setup}
      ${phase!=='bets' && card?`<div class="race-card-show">${renderPlayingCardHtml(card)}<strong>A${card.sym} rijdt naar voren</strong></div>`:''}
      <div class="race-lanes">${lanes}</div>
      <div class="race-bets">${bets.map(x=>`<span>${x.name} · A${horse(x.suit).sym} · ${x.stake} slok${x.stake===1?'':'ken'}</span>`).join('')}</div>
      <div class="vk-status-bar">${message}</div>
      ${phase==='done'?`<button class="primary-btn cyan" data-room-host-only="true" onclick="raceRestart()">Nieuwe race</button>`:''}`;
    if(window.roomEngine?.connected && typeof enforceMyTurnOnStage==='function')enforceMyTurnOnStage();
  }
  window.raceRestart=()=>{
    if(window.roomEngine?.connected && !window.roomSession?.isHost)return;
    initPaardenrace();
    if(window.roomEngine?.connected)window.roomEngine.publishTurn().catch(()=>{});
  };
  window.raceChoose = suit => { if (phase==='bets' && horse(suit)) { choice=suit; render(); } };
  window.raceStake = n => { if (phase==='bets' && n>=1 && n<=5) { stake=n; render(); } };
  function draw() {
    if (phase!=='race' || state.currentGameId!=='paardenrace') return;
    if (!deck.length) deck=createDeck52(false);
    card=deck.pop();
    const h=horse(card.suit);
    positions[h.suit]=Math.min(finish,positions[h.suit]+1);
    message=card.txt+card.sym+' getrokken · '+h.name+' gaat vooruit.';
    playTone(580,'triangle',0.07);
    if (positions[h.suit]===finish) {
      phase='done'; winner=h;
      const winners=bets.filter(x=>x.suit===winner.suit);
      message='🏆 '+winner.name+' wint! '+(winners.length?winners.map(x=>x.name+' deelt '+x.stake+' slok'+(x.stake===1?'':'ken')+' uit').join(' · '):'Niemand had op dit paard ingezet.');
      playAlarmBellSound(); render(); return;
    }
    render(); setTrackedTimeout(draw,1400);
  }
  window.raceConfirm = () => {
    if (phase!=='bets' || bets.length>=state.players.length) return;
    bets.push({name:currentPlayer().name,suit:choice,stake});
    if (bets.length===state.players.length) {
      phase='race'; deck=createDeck52(false); message='Alle inzetten staan. De race begint!';
      render(); setTrackedTimeout(draw,900);
    } else {
      choice='S'; stake=1; nextTurn(); message='De volgende speler kiest een paard en inzet.'; render();
    }
  };
  render();
}

function initHogerLager() {
  let deck=createDeck52(false), currentCard=deck.pop(), pot=1, streak=0, waiting=false;
  let info='Raad of de volgende kaart hoger of lager is. Aas is hoog.';
  let result='';
  function render() {
    const p=currentPlayer();
    document.getElementById('game-stage').innerHTML=`
      <div class="turn-pill">${p.avatar} <strong>Beurt: ${p.name}</strong> <span class="mode-tag drank">Pot: ${pot}</span></div>
      <div class="higher-lower-card">${renderPlayingCardHtml(currentCard)}<small>Reeks: ${streak} · ${deck.length} kaarten over</small></div>
      <div class="vk-status-bar">${info}</div>
      <div class="btn-row">
        <button class="primary-btn cyan" ${waiting?'disabled':''} onclick="guessHogerLager('lower')">⬇️ Lager</button>
        <button class="primary-btn" ${waiting?'disabled':''} onclick="guessHogerLager('higher')">⬆️ Hoger</button>
      </div>
      ${waiting?`<div class="race-result-overlay" role="status"><div><small>HOGER / LAGER</small><strong>${result}</strong><span>De volgende beurt begint over 5 seconden</span></div></div>`:''}`;
  }
  window.guessHogerLager = dir => {
    if (waiting || !['higher','lower'].includes(dir)) return;
    if (!deck.length) deck=createDeck52(false);
    const next=deck.pop(), p=currentPlayer(), amount=pot;
    const correct=dir==='higher'?next.val>currentCard.val:next.val<currentCard.val;
    waiting=true; currentCard=next;
    if (correct) {
      streak++; pot++;
      if (state.mode==='punten') {
        p.score=(Number(p.score)||0)+amount;
        result='🏆 '+p.name+' krijgt '+amount+' punt'+(amount===1?'':'en')+'!';
        pot=1;
      } else result='✅ '+p.name+' raadt goed! De pot is nu '+pot+' slokken.';
      playTone(740,'triangle',0.12);
    } else {
      result=state.mode==='punten'?'❌ '+p.name+' krijgt geen punten.':'🍻 '+p.name+' neemt '+amount+' slok'+(amount===1?'':'ken')+'!';
      pot=1; streak=0; playExplosionSound();
    }
    info=next.txt+next.sym+' · '+(correct?'Goed geraden!':'Helaas, fout geraden.');
    render();
    setTrackedTimeout(()=>{
      if (state.currentGameId!=='hogerLager') return;
      waiting=false; nextTurn(); render();
    },5000);
  };
  render();
}

function wolfEscape(value) {
  const span=document.createElement('span');span.textContent=String(value??'');return span.innerHTML;
}
function renderRoomWolfPanel(data) {
  const panel=document.querySelector('[data-room-wolf-panel]');
  const reveal=document.querySelector('[data-wolf-reveal]');
  if(!panel || !reveal)return;
  const room=window.roomEngine, valid=data && data.gameId==='weerwolven' && Number(data.gameEpoch)===Number(room?.gameEpoch);
  const phase=panel.dataset.wolfPhase, pass=panel.dataset.wolfPass, active=panel.dataset.wolfActive===room?.authUid;
  if(valid && String(data.round)!==panel.dataset.wolfRound) {panel.innerHTML='<small>Je nieuwe rol wordt opgehaald…</small>';return;}
  const participating=window.roomSession?.isHost?window.roomSession.hostParticipates:window.roomSession?.myParticipates!==false;
  reveal.hidden=!participating || phase==='done';
  if(!valid){panel.innerHTML='<small>Je rol wordt opgehaald…</small>';return;}
  if(!window._roomWolfRevealed){panel.innerHTML='<small>🔒 Alleen jij kunt je rol openen.</small>';return;}
  const btn=(action,id,label)=>'<button type="button" class="preset-chip" data-wolf-action="'+action+'" data-wolf-target="'+(id??'')+'" onclick="wolfRoomAction(\''+action+'\','+(id??-1)+')">'+wolfEscape(label)+'</button>';
  let actions='';
  if(phase==='night' && active) {
    const targets=state.players.map((p,i)=>({p,i})).filter(x=>x.i!==Number(data.index) && (data.alive||[]).includes(x.i));
    if(data.role==='Weerwolf' && pass==='1') actions='<p>Kies een doelwit.</p>'+targets.map(x=>btn('wolfPick',x.i,x.p.name)).join('');
    if(data.role==='Ziener' && pass==='2') actions='<p>'+(data.insight?'Gezien: '+wolfEscape(data.insight):'Bekijk één rol.')+'</p>'+
      (data.insight?'':targets.map(x=>btn('seerPick',x.i,x.p.name)).join(''));
    if(data.role==='Heks' && pass==='2') actions='<p>Aangevallen: '+wolfEscape(data.attacked||'niemand')+'</p>'+
      (!data.healUsed&&data.attacked?btn('heal',null,'Red de aangevallen speler'):'')+
      (!data.poisonUsed?targets.map(x=>btn('poison',x.i,'Vergiftig '+x.p.name)).join(''):'');
    actions+='<div>'+btn('next',null,'Nachtbeurt afronden →')+'</div>';
  }
  panel.innerHTML='<div class="wolf-private-role">🔒 Jouw rol <strong>'+wolfEscape(data.role)+'</strong></div><div class="wolf-private-actions">'+actions+'</div>';
}
window.toggleRoomWolfRole=()=>{window._roomWolfRevealed=!window._roomWolfRevealed;renderRoomWolfPanel(window._roomWolfData);};
window.applyRoomWolfRole=data=>{
  if(!data || data.gameId!=='weerwolven' || Number(data.gameEpoch)!==Number(window.roomEngine?.gameEpoch))return;
  if(window._roomWolfEpoch!==data.gameEpoch || window._roomWolfRound!==data.round){window._roomWolfEpoch=data.gameEpoch;window._roomWolfRound=data.round;window._roomWolfRevealed=false;}
  window._roomWolfData=data;renderRoomWolfPanel(data);
};
function initRoomWeerwolven() {
  const room=window.roomEngine, players=state.players, epoch=room.gameEpoch, round=String(Date.now())+':'+Math.random().toString(36).slice(2);
  if(players.length<3){document.getElementById('game-stage').innerHTML='<div class="prompt-card">Nachtprooi heeft minstens 3 spelers nodig.</div>';return;}
  const pool=Array(players.length).fill('Burger');
  pool[0]='Weerwolf';if(players.length>=6)pool[1]='Weerwolf';
  if(players.length>=4)pool[2]='Ziener';if(players.length>=5)pool[3]='Heks';
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
  const alive=new Set(players.map((_,i)=>i)), sent=new Map(), insights=new Map(), votes=new Map();
  let phase='deal', nightPass=1, active=0, wolfTarget=-1, poisonTarget=-1, saved=false, healUsed=false, poisonUsed=false, report='', queue=Promise.resolve();
  state.turnIndex=0;
  window._roomWolfEpoch=epoch;window._roomWolfRevealed=false;
  const uid=i=>players[i]?.uid||((window.roomSession.hostParticipates && players[i]?.name===window.roomSession.hostName)?room.authUid:null);
  const publicUid=()=>phase==='night'||phase==='day'?uid(active):null;
  function privateData(i) {
    return {gameId:'weerwolven',gameEpoch:epoch,round,index:i,role:pool[i],alive:[...alive],insight:insights.get(i)||'',
      attacked:phase==='night'&&nightPass===2&&active===i&&pool[i]==='Heks'&&wolfTarget>=0?players[wolfTarget].name:'',
      healUsed:pool[i]==='Heks'&&healUsed,poisonUsed:pool[i]==='Heks'&&poisonUsed};
  }
  function publish() {
    const changes=[];
    players.forEach((p,i)=>{
      const id=uid(i);if(!id)return;
      const data=privateData(i),sig=JSON.stringify(data);
      if(id===room.authUid){window.applyRoomWolfRole(data);return;}
      if(sent.get(id)!==sig){sent.set(id,sig);changes.push({id,data});}
    });
    if(!changes.length)return;
    queue=queue.catch(()=>{}).then(async()=>{
      if(!room.connected||room.gameEpoch!==epoch||state.currentGameId!=='weerwolven')return;
      try{
        await Promise.all(changes.map(x=>room.writePrivate(x.id,x.data)));
        if(room.connected&&room.gameEpoch===epoch)await room.writeSessionChild('privateHandsVersion',epoch+':wolf:'+Date.now());
      }catch(error){changes.forEach(x=>sent.delete(x.id));throw error;}
    }).catch(error=>console.error('Privérollen delen mislukt',error));
  }
  function checkWin() {
    const wolves=[...alive].filter(i=>pool[i]==='Weerwolf').length,others=alive.size-wolves;
    if(!wolves||wolves>=others){phase='done';report=wolves?'🐺 De weerwolven winnen!':'🏆 De burgers winnen!';return true;}
    return false;
  }
  function beginNight(){
    phase='night';nightPass=1;active=[...alive][0];state.turnIndex=active;wolfTarget=-1;poisonTarget=-1;saved=false;insights.clear();votes.clear();
    report=report?report+' · De nacht begint.':'De nacht begint.';render();room.publishTurn().catch(()=>{});
  }
  function render() {
    const stage=document.getElementById('game-stage');
    const name=phase==='night'||phase==='day'?wolfEscape(players[active]?.name):'';
    const targetButtons=phase==='day'?[...alive].map(i=>'<button type="button" class="preset-chip" data-wolf-action="vote" data-wolf-target="'+i+'" onclick="wolfRoomAction(\'vote\','+i+')">'+wolfEscape(players[i].name)+'</button>').join(''):'';
    stage.innerHTML='<div class="turn-pill">🐺 <strong>'+({deal:'Rollen verdelen',night:'Nachtronde',day:'Stemming',done:'Spel afgelopen'}[phase])+'</strong></div>'+
      '<div class="prompt-card"><div class="prompt-category">'+(phase==='night'?'NACHT':phase==='day'?'DAG':'NACHTPROOI')+'</div>'+
      '<div class="prompt-text">'+(name?name+' is aan de beurt':wolfEscape(report))+'</div>'+
      (name?'<p>'+wolfEscape(report)+'</p>':'')+'</div>'+
      '<button type="button" class="primary-btn cyan" data-wolf-reveal '+(phase==='done'?'hidden':'')+' onclick="toggleRoomWolfRole()">🔒 Toon / verberg mijn rol</button>'+
      '<div class="wolf-private-panel" data-room-private data-room-wolf-panel data-wolf-phase="'+phase+'" data-wolf-pass="'+nightPass+'" data-wolf-round="'+round+'" data-wolf-active="'+wolfEscape(publicUid()||'')+'"></div>'+
      (phase==='deal'?'<button class="sub-btn" data-room-host-only="true" onclick="wolfRoomAction(\'start\',-1)">Start de nacht →</button>':'')+
      (phase==='day'?'<div class="race-choices">'+targetButtons+'</div>':'')+
      (phase==='done'?'<button class="primary-btn cyan" data-room-host-only="true" onclick="initWeerwolven()">Nieuwe ronde</button>':'');
    publish();renderRoomWolfPanel(window._roomWolfData);
    if(typeof enforceMyTurnOnStage==='function')enforceMyTurnOnStage();
  }
  window.wolfRoomAction=(action,id)=>{
    if(!room.connected||room.gameEpoch!==epoch||state.currentGameId!=='weerwolven')return;
    if(action==='start'){if(phase==='deal')beginNight();return;}
    if(!alive.has(active))return;
    const role=pool[active],target=Number(id);
    if(phase==='night'){
      if(nightPass===1&&action==='wolfPick'&&role==='Weerwolf'&&alive.has(target)&&target!==active){wolfTarget=target;render();return;}
      if(nightPass===2&&action==='seerPick'&&role==='Ziener'&&!insights.has(active)&&alive.has(target)&&target!==active){
        insights.set(active,players[target].name+' is '+pool[target]);render();return;
      }
      if(nightPass===2&&action==='heal'&&role==='Heks'&&!healUsed&&wolfTarget>=0){saved=true;healUsed=true;render();return;}
      if(nightPass===2&&action==='poison'&&role==='Heks'&&!poisonUsed&&alive.has(target)&&target!==active){poisonTarget=target;poisonUsed=true;render();return;}
      if(action!=='next')return;
      const order=[...alive],pos=order.indexOf(active);
      if(pos<order.length-1){active=order[pos+1];state.turnIndex=active;render();room.publishTurn().catch(()=>{});return;}
      if(nightPass===1){nightPass=2;active=order[0];state.turnIndex=active;render();room.publishTurn().catch(()=>{});return;}
      const dead=[];
      if(wolfTarget>=0&&!saved){alive.delete(wolfTarget);dead.push(players[wolfTarget].name);}
      if(poisonTarget>=0&&alive.delete(poisonTarget))dead.push(players[poisonTarget].name);
      report=dead.length?'Ochtendnieuws: '+dead.join(' en ')+' is uitgeschakeld.':'Ochtendnieuws: iedereen leeft nog.';
      if(checkWin()){render();return;}
      phase='day';active=[...alive][0];state.turnIndex=active;render();room.publishTurn().catch(()=>{});return;
    }
    if(phase==='day'&&action==='vote'&&alive.has(target)){
      votes.set(active,target);const order=[...alive],pos=order.indexOf(active);
      if(pos<order.length-1){active=order[pos+1];state.turnIndex=active;render();room.publishTurn().catch(()=>{});return;}
      const counts=new Map();for(const t of votes.values())counts.set(t,(counts.get(t)||0)+1);
      const ranked=[...counts].sort((a,b)=>b[1]-a[1]);
      if(ranked.length && (ranked.length===1||ranked[0][1]>ranked[1][1])){
        alive.delete(ranked[0][0]);report=players[ranked[0][0]].name+' is weggestemd.';
      }else report='Gelijke stemmen. Niemand is weggestemd.';
      if(checkWin()){render();return;}beginNight();
    }
  };
  render();
}

function initWeerwolven() {
  if (window.roomEngine?.connected && window.roomSession?.isHost) return initRoomWeerwolven();
  const n = state.players.length;
  let rolePool = ['Weerwolf', 'Ziener', 'Heks', 'Jager'];
  while (rolePool.length < n) rolePool.push('Burger');
  if (n >= 6) rolePool[rolePool.length - 1] = 'Weerwolf';
  rolePool = rolePool.slice(0, n).sort(() => Math.random() - 0.5);

  const wPlayers = state.players.map((p, i) => ({
    id: i, name: p.name, avatar: p.avatar, role: rolePool[i], alive: true
  }));

  let phase = 'deal';
  let stepIdx = 0;
  let revealed = false;
  let wolfTarget = null;
  let witchHealUsed = false;
  let witchPoisonUsed = false;
  let witchSaved = false;
  let witchPoisonTarget = null;
  let morningReport = '';
  let winnerText = '';

  function aliveList() { return wPlayers.filter(p => p.alive); }

  function checkWin() {
    const alive = aliveList();
    const wolves = alive.filter(p => p.role === 'Weerwolf').length;
    const villagers = alive.length - wolves;
    if (wolves === 0) {
      winnerText = '🎉 DE BURGERS HEBBEN GEWONNEN! Alle weerwolven zijn verslagen!';
      phase = 'gameover';
      return true;
    }
    if (wolves >= villagers) {
      winnerText = '🐺 DE WEERWOLVEN HEBBEN GEWONNEN! Zij zijn nu in de meerderheid!';
      phase = 'gameover';
      return true;
    }
    return false;
  }

  function render() {
    const el = document.getElementById('game-stage');

    if (phase === 'deal') {
      const p = wPlayers[stepIdx];
      el.innerHTML = `
        <div class="turn-pill"><span>🌙</span><span>Rollen Bekijken (${stepIdx + 1}/${wPlayers.length})</span></div>
        <div class="prompt-card" style="gap:12px;">
          <div style="font-size:3.2rem;">${p.avatar}</div>
          <div class="prompt-text">${p.name}</div>
          ${!revealed
            ? `<p style="color:var(--text-muted);font-size:0.85rem;">Geef de telefoon even privé aan deze speler. Tik hieronder om jouw geheime rol te zien (niemand anders mag meekijken!).</p>`
            : `<div style="padding:12px 20px;border-radius:16px;background:rgba(157,78,221,0.22);border:1.5px solid var(--neon-purple);font-family:'Fredoka',sans-serif;font-size:1.6rem;color:var(--neon-yellow);">${p.role}</div>`
          }
        </div>
        ${!revealed
          ? `<button class="primary-btn cyan" onclick="wwRevealDeal()">Toon Mijn Rol 👁️</button>`
          : `<button class="primary-btn" onclick="wwNextDeal()">Verberg rol &amp; geef telefoon door aan volgende speler →</button>`
        }
      `;
      return;
    }

    if (phase === 'night') {
      const alive = aliveList();
      const cur = alive[stepIdx];

      if (!revealed) {
        el.innerHTML = `
          <div class="turn-pill"><span>🌌</span><span>Nachtronde (${stepIdx + 1}/${alive.length})</span></div>
          <div class="prompt-card" style="gap:12px;">
            <div style="font-size:3.2rem;">${cur.avatar}</div>
            <div class="prompt-text">Geef door aan ${cur.name}</div>
            <p style="color:var(--text-muted);font-size:0.84rem;">Iedereen houdt zijn ogen dicht. Tik hieronder als jij ${cur.name} bent.</p>
          </div>
          <button class="primary-btn cyan" onclick="wwRevealNight()">Ik ben ${cur.name} 🌙</button>
        `;
        return;
      }

      let actionHtml = '';
      if (cur.role === 'Weerwolf') {
        const targets = alive.filter(x => x.role !== 'Weerwolf');
        actionHtml = `
          <div style="font-size:0.85rem;color:#ff85b8;font-weight:800;margin-bottom:8px;">🐺 Kies een slachtoffer voor vannacht:</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
            ${targets.map(t => `<button class="preset-chip" style="border-color:var(--neon-pink);" onclick="wwWolfPick(${t.id})">${t.avatar} ${t.name}</button>`).join('')}
          </div>
        `;
      } else if (cur.role === 'Ziener') {
        const others = alive.filter(x => x.id !== cur.id);
        actionHtml = `
          <div style="font-size:0.85rem;color:var(--neon-cyan);font-weight:800;margin-bottom:8px;">🔮 Tik op iemand om zijn rol te zien:</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
            ${others.map(t => `<button class="preset-chip" style="border-color:var(--neon-cyan);" onclick="showToast('🔮 ${t.name} is: ${t.role}')">${t.avatar} ${t.name}</button>`).join('')}
          </div>
        `;
      } else if (cur.role === 'Heks') {
        const attacked = wolfTarget !== null ? wPlayers.find(x => x.id === wolfTarget) : null;
        actionHtml = `
          <div style="font-size:0.84rem;color:var(--neon-yellow);font-weight:800;margin-bottom:8px;">
            🧙‍♀️ Aangevallen vannacht: <strong>${attacked ? attacked.name : 'Niemand'}</strong>
          </div>
          <div style="display:flex;flex-direction:column;gap:7px;width:100%;">
            ${!witchHealUsed && attacked ? `<button class="sub-btn" style="border-color:var(--neon-green);" onclick="wwWitchHeal()">🧪 Levensdrankje gebruiken (Red ${attacked.name})</button>` : ''}
            ${!witchPoisonUsed ? `
              <div style="font-size:0.76rem;color:var(--text-muted);">☠️ Doodsdrankje gebruiken op:</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;">
                ${alive.filter(x => x.id !== cur.id).map(t => `<button class="preset-chip" style="border-color:var(--neon-pink);" onclick="wwWitchPoison(${t.id})">${t.avatar} ${t.name}</button>`).join('')}
              </div>
            ` : ''}
          </div>
        `;
      } else {
        actionHtml = `<p style="color:var(--text-muted);font-size:0.86rem;">Je bent <strong>${cur.role}</strong>. Slaap rustig verder en tik op Afronden zodat niemand je rol hoort!</p>`;
      }

      el.innerHTML = `
        <div class="turn-pill"><span>🌙</span><span>${cur.avatar} ${cur.name} (${cur.role})</span></div>
        <div class="prompt-card" style="gap:12px;">${actionHtml}</div>
        <button class="primary-btn" onclick="wwNextNight()">Nachtbeurt Afronden →</button>
      `;
      return;
    }

    if (phase === 'day') {
      const alive = aliveList();
      el.innerHTML = `
        <div class="turn-pill"><span>☀️</span><span>Overdag • Stemming</span></div>
        <div class="vk-status-bar">${morningReport}</div>
        <div class="prompt-card" style="gap:10px;">
          <div class="prompt-category">WIE STEMMEN JULLIE WEG?</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
            ${alive.map(p => `
              <button class="preset-chip" style="padding:9px 14px;border-color:var(--neon-yellow);" onclick="wwVoteEliminate(${p.id})">
                ${p.avatar} ${p.name}
              </button>
            `).join('')}
          </div>
        </div>
        <button class="sub-btn" onclick="wwStartNight()">Niemand wegstemmen → Nieuwe Nacht 🌙</button>
      `;
      return;
    }

    if (phase === 'gameover') {
      el.innerHTML = `
        <div class="prompt-card" style="gap:12px;border-color:var(--neon-yellow);">
          <div style="font-size:3.5rem;">🐺🏆</div>
          <div class="prompt-text">${winnerText}</div>
          <div style="font-size:0.8rem;color:var(--text-muted);">
            De rollen blijven privé.
          </div>
        </div>
        <button class="primary-btn cyan" onclick="initWeerwolven()">Nieuwe Nachtprooi 🔄</button>
      `;
    }
  }

  window.wwRevealDeal = () => { revealed = true; render(); };
  window.wwNextDeal = () => {
    revealed = false;
    stepIdx++;
    if (stepIdx >= wPlayers.length) {
      wwStartNight();
      return;
    }
    render();
  };

  window.wwStartNight = () => {
    phase = 'night';
    stepIdx = 0;
    revealed = false;
    wolfTarget = null;
    witchSaved = false;
    witchPoisonTarget = null;
    render();
  };

  window.wwRevealNight = () => { revealed = true; render(); };
  window.wwWolfPick = (id) => { wolfTarget = id; showToast('🐺 Doelwit gekozen!'); };
  window.wwWitchHeal = () => { witchSaved = true; witchHealUsed = true; showToast('🧪 Levensdrankje ingezet!'); render(); };
  window.wwWitchPoison = (id) => { witchPoisonTarget = id; witchPoisonUsed = true; showToast('☠️ Doodsdrankje ingezet!'); render(); };

  window.wwNextNight = () => {
    const alive = aliveList();
    revealed = false;
    stepIdx++;
    if (stepIdx >= alive.length) {
      const deaths = [];
      if (wolfTarget !== null && !witchSaved) {
        const victim = wPlayers.find(x => x.id === wolfTarget);
        if (victim && victim.alive) { victim.alive = false; deaths.push(`${victim.name} (${victim.role})`); }
      }
      if (witchPoisonTarget !== null) {
        const pv = wPlayers.find(x => x.id === witchPoisonTarget);
        if (pv && pv.alive) { pv.alive = false; deaths.push(`${pv.name} (${pv.role})`); }
      }
      morningReport = deaths.length > 0
        ? `🌅 Ochtendnieuws: Vannacht is uitgeschakeld: <strong>${deaths.join(' & ')}</strong>!`
        : '🌅 Ochtendnieuws: Iedereen heeft de nacht overleefd!';
      if (checkWin()) { render(); return; }
      phase = 'day';
    }
    render();
  };

  window.wwVoteEliminate = (id) => {
    const target = wPlayers.find(x => x.id === id);
    if (!target) return;
    target.alive = false;
    showToast(`⚖️ ${target.name} (${target.role}) is weggestemd!`);
    if (checkWin()) { render(); return; }
    wwStartNight();
  };

  render();
}

function initMexen() {
  let d1 = 6, d2 = 6;
  let rollsThisTurn = 0;
  let maxRollsAllowed = 3;
  let stakes = 1;
  let roundScores = [];
  let lastCompletedScores = [];
  let roundLoserOverlay = null; // { loser, dareText, sips }
  let statusTxt = 'Gooi 2 dobbelstenen! De eerste speler bepaalt het max. aantal worpen (1, 2 of 3).';

  function evalMex(a, b) {
    const hi = Math.max(a, b);
    const lo = Math.min(a, b);
    if (hi === 2 && lo === 1) return { rank: 1000, label: '🔥 MEX (21)!' };
    if (hi === 3 && lo === 1) return { rank: 900, label: '💨 31 — Gratis doorgeven!' };
    if (hi === lo) return { rank: hi * 100, label: `🎲 Dubbel ${hi} (${hi * 100})` };
    return { rank: hi * 10 + lo, label: `🎲 ${hi}${lo}` };
  }

  function pickRandomDare() {
    const allTod = (DATA_POOLS && Array.isArray(DATA_POOLS.truthOrDare)) ? DATA_POOLS.truthOrDare : [];
    const dares = allTod.filter(x => x && x.type === 'DARE');
    if (dares.length === 0) return 'Doe 10 push-ups of geef iedereen een compliment!';
    const chosen = drawUnique('mex_dares', dares);
    return chosen?.text || null;
  }

  function dieHtml(val) {
    const maps = {
      1: [4],
      2: [0, 8],
      3: [0, 4, 8],
      4: [0, 2, 6, 8],
      5: [0, 2, 4, 6, 8],
      6: [0, 2, 3, 5, 6, 8]
    };
    const active = maps[val] || [4];
    let cells = '';
    for (let i = 0; i < 9; i++) {
      cells += active.includes(i) ? `<div class="mex-pip ${val === 1 || val === 2 ? 'red' : ''}"></div>` : `<div></div>`;
    }
    return `<div class="mex-die">${cells}</div>`;
  }

  window.openMexScoreboard = () => {
    const list = document.getElementById('mex-scoreboard-list');
    const activeList = roundScores.length > 0 ? roundScores : lastCompletedScores;
    if (!list) return;
    if (activeList.length === 0) {
      list.innerHTML = `<div style="color:var(--text-muted);text-align:center;padding:12px;">Er is nog niets vastgezet in deze ronde!</div>`;
    } else {
      const sorted = [...activeList].sort((a, b) => b.rank - a.rank);
      list.innerHTML = sorted.map((r, idx) => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:rgba(255,255,255,0.06);border-radius:14px;border:1px solid ${idx === sorted.length - 1 ? 'rgba(255,42,133,0.55)' : 'rgba(255,255,255,0.1)'};">
          <span>#${idx + 1} ${r.avatar} <strong>${r.name}</strong></span>
          <strong style="color:${idx === sorted.length - 1 ? '#ff85b8' : 'var(--neon-yellow)'};">${r.label}</strong>
        </div>
      `).join('');
    }
    document.getElementById('mex-score-modal').classList.add('open');
  };

  window.resolveMexLoserChoice = (choice) => {
    if (!roundLoserOverlay) return;
    const { loser, sips } = roundLoserOverlay;
    if (choice === 'dare') {
      playAlarmBellSound();
      showToast(`🔥 ${loser.name} voert de Dare uit!`);
    } else {
      playTone(420, 'triangle', 0.14);
      if (state.mode === 'punten') {
        state.players[loser.playerIdx].score += sips;
        showToast(`🏆 ${loser.name} kiest +${sips} strafpunt(en)!`);
      } else {
        showToast(`🍻 ${loser.name} kiest ${sips} slok(ken) nemen!`);
      }
    }
    roundLoserOverlay = null;
    maxRollsAllowed = 3;
    stakes = 1;
    statusTxt = 'Nieuwe ronde Mexen! Gooi de dobbelstenen.';
    render();
  };

  function render() {
    if (roundLoserOverlay) {
      const { loser, dareText, sips } = roundLoserOverlay;
      const drinkChoiceLabel = state.mode === 'punten'
        ? `🏆 Neem ${sips} strafpunt(en)`
        : `🍻 Neem ${sips} slok(ken)`;
      document.getElementById('game-stage').innerHTML = `
        <div style="display:flex;justify-content:flex-end;">
          <button class="icon-pill" onclick="openMexScoreboard()">📊 Worpen Overzicht</button>
        </div>
        <div class="prompt-card" style="border-color:var(--neon-pink);gap:12px;">
          <div style="font-size:3.5rem;">💥🎲</div>
          <div class="prompt-category" style="color:var(--neon-pink);">VERLIEZER VAN DE RONDE (${loser.label})</div>
          <div class="prompt-text" style="font-size:1.55rem;color:var(--neon-yellow);">${loser.avatar} ${loser.name}</div>
          <div style="background:rgba(255,42,133,0.14);border:1.5px solid rgba(255,42,133,0.45);border-radius:16px;padding:12px;width:100%;">
            <div style="font-size:0.72rem;font-weight:900;color:#ff85b8;text-transform:uppercase;margin-bottom:4px;">🔥 TRUTH OR DARE OPDRACHT</div>
            <div style="font-family:'Fredoka',sans-serif;font-size:1.1rem;color:#fff;">${dareText}</div>
          </div>
          <p style="font-size:0.8rem;color:var(--text-muted);">Kies: voer de Dare uit óf neem je ${state.mode === 'punten' ? 'strafpunten' : 'slokken'}!</p>
        </div>
        <div class="btn-row">
          <button class="primary-btn green" onclick="resolveMexLoserChoice('dare')">✅ Dare Uitvoeren</button>
          <button class="primary-btn" onclick="resolveMexLoserChoice('drink')">${drinkChoiceLabel}</button>
        </div>
      `;
      return;
    }

    const curEval = rollsThisTurn > 0 ? evalMex(d1, d2) : null;
    const stakeLabel = state.mode === 'punten' ? `${stakes} strafpunt(en)` : `${stakes} slok(ken)`;

    document.getElementById('game-stage').innerHTML = `
      <div class="mex-header">
        ${headerPillHtml()}
        <button class="icon-pill" onclick="openMexScoreboard()" style="border-color:var(--neon-yellow);color:var(--neon-yellow);">📊 Scorebord</button>
      </div>
      <div class="prompt-card" style="gap:10px;">
        <div class="prompt-category">INZET: ${stakeLabel} • MAX ${maxRollsAllowed} WORP(EN)</div>
        <div class="mex-dice-row" onclick="rollMexDice()" title="Tik op de dobbelstenen om te gooien" style="cursor:${rollsThisTurn >= maxRollsAllowed ? 'default' : 'pointer'};">
          ${dieHtml(d1)}
          ${dieHtml(d2)}
        </div>
        <div style="font-size:0.74rem;color:var(--neon-cyan);font-weight:800;">
          ${rollsThisTurn < maxRollsAllowed ? '👆 Tik op de dobbelstenen om te gooien' : 'Max worpen bereikt — tik op Vastzetten'}
        </div>
        <div style="font-family:'Fredoka',sans-serif;font-size:1.35rem;color:var(--neon-yellow);">
          ${curEval ? curEval.label : 'Klaar om te gooien'}
        </div>
        <div style="font-size:0.78rem;color:var(--text-muted);">
          Worpen deze beurt: ${rollsThisTurn} / ${maxRollsAllowed}
        </div>
        ${roundScores.length > 0 ? `
          <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:4px;">
            ${roundScores.map(r => `<span class="player-chip">${r.avatar} ${r.name}: <strong>${r.label}</strong></span>`).join('')}
          </div>
        ` : ''}
      </div>

      <div class="vk-status-bar">${statusTxt}</div>

      <div class="btn-row">

        <button class="primary-btn cyan" ${rollsThisTurn === 0 ? 'disabled style="opacity:0.4;"' : ''} onclick="lockMexTurn()">
          VASTZETTEN →
        </button>
      </div>
    `;
  }

  window.rollMexDice = () => {
    if (rollsThisTurn >= maxRollsAllowed) return;
    d1 = Math.floor(Math.random() * 6) + 1;
    d2 = Math.floor(Math.random() * 6) + 1;
    rollsThisTurn++;
    playTone(620, 'triangle', 0.12);
    const res = evalMex(d1, d2);
    if (res.rank === 1000) {
      stakes *= 2;
      playAlarmBellSound();
      statusTxt = `🔥 MEX! De inzet verdubbelt naar ${stakes}!`;
    } else if (res.rank === 900) {
      statusTxt = '💨 31! Je mag gratis doorgeven of opnieuw gooien!';
    } else {
      statusTxt = `Je gooide ${res.label}. Nog een keer gooien of vastzetten?`;
    }
    render();
  };

  window.lockMexTurn = () => {
    if (rollsThisTurn === 0) return;
    if (roundScores.length === 0) maxRollsAllowed = rollsThisTurn;
    const p = currentPlayer();
    const res = evalMex(d1, d2);
    roundScores.push({ playerIdx: state.turnIndex, name: p.name, avatar: p.avatar, rank: res.rank, label: res.label });

    rollsThisTurn = 0;
    nextTurn();

    if (roundScores.length >= state.players.length) {
      let loser = roundScores[0];
      roundScores.forEach(r => { if (r.rank < loser.rank) loser = r; });
      playExplosionSound();
      lastCompletedScores = [...roundScores];
      roundScores = [];
      const dareText = pickRandomDare();
      if (!dareText) return endQuestionGame();
      roundLoserOverlay = {
        loser,
        dareText,
        sips: stakes
      };
    } else {
      statusTxt = `Volgende speler! Probeer hoger te gooien in max. ${maxRollsAllowed} worp(en).`;
    }
    render();
  };

  render();
}

function initHister() {
  const TRACKS_VAN_NU = [
    { year: 2026, trackName: 'Midnight Pulse (Hit van Nu)', notes: [523.25, 659.25, 783.99, 987.77, 880.00, 783.99, 659.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 987.77, 880.00, 783.99, 659.25] },
    { year: 2026, trackName: 'Neon Boulevard (Hit van Nu)', notes: [440.00, 554.37, 659.25, 880.00, 783.99, 659.25, 554.37, 493.88, 554.37, 659.25, 783.99, 880.00, 1108.73, 880.00, 659.25, 554.37] },
    { year: 2026, trackName: 'Velvet Club Echo (Hit van Nu)', notes: [392.00, 493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 440.00, 493.88, 587.33, 783.99, 987.77, 880.00, 783.99, 587.33, 493.88] },
    { year: 2025, trackName: 'Afterhours Vibe (Hit van Nu)', notes: [349.23, 440.00, 523.25, 698.46, 659.25, 523.25, 440.00, 392.00, 440.00, 523.25, 698.46, 783.99, 880.00, 783.99, 698.46, 523.25] },
    { year: 2025, trackName: 'Solaris Anthem (Hit van Nu)', notes: [587.33, 739.99, 880.00, 1174.66, 987.77, 880.00, 739.99, 659.25, 739.99, 880.00, 987.77, 1174.66, 1046.50, 880.00, 739.99, 587.33] },
    { year: 2026, trackName: 'City Lights Bounce (Hit van Nu)', notes: [493.88, 622.25, 739.99, 987.77, 880.00, 739.99, 622.25, 554.37, 622.25, 739.99, 880.00, 987.77, 1244.51, 987.77, 739.99, 622.25] }
  ];
  let idx = Math.floor(Math.random() * TRACKS_VAN_NU.length);
  let tracksPlayed = 1;
  let revealed = false;
  let playingTune = false;

  window.playHisterTune = () => {
    clearActiveTimers();
    const tr = TRACKS_VAN_NU[idx];
    playingTune = true;
    render();
    tr.notes.forEach((freq, i) => {
      setTrackedTimeout(() => {
        playTone(freq, 'sawtooth', 0.22, 0.13);
        if (i === tr.notes.length - 1) {
          playingTune = false;
          render();
        }
      }, i * 210);
    });
  };

  function render() {
    const tr = TRACKS_VAN_NU[idx];
    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card" onclick="histerTapCard()" style="cursor:pointer;gap:10px;">
        <div style="font-size:2.7rem;">🎧</div>
        <div class="prompt-category" style="color:var(--neon-yellow);">HISTER — NUMMER VAN NU</div>
        <div class="prompt-text" style="font-size:1.32rem;">
          ${revealed ? `${tr.trackName} (${tr.year})` : '🤫 Raad het nummer van nu!'}
        </div>
        <div style="font-size:0.74rem;color:var(--neon-cyan);font-weight:800;">
          ${revealed ? '👆 Tik op kaart voor volgende ronde' : '👆 Tik op kaart om nummer & jaar te tonen'}
        </div>
      </div>

      <div style="background:rgba(255,255,255,0.06);border:1.5px solid rgba(254,228,64,0.45);border-radius:16px;padding:8px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <button class="preset-chip" style="border-color:#fee440;color:#fee440;" onclick="playHisterTune()">
          ${playingTune ? '🔊 Nummer speelt...' : '▶️ Speel Nummer'}
        </button>
        <button class="preset-chip" style="border-color:#00e676;color:#00e676;" onclick="nextHisterTrack(true)">
          🏆 +1 Punt &amp; Volgende
        </button>
      </div>
    `;
  }

  window.nextHisterTrack = (award = false) => {
    if (award) addPointsToCurrent(1);
    nextTurn();
    if (tracksPlayed >= TRACKS_VAN_NU.length) return endQuestionGame();
    idx = (idx + 1) % TRACKS_VAN_NU.length;
    tracksPlayed++;
    revealed = false;
    render();
  };

  window.histerTapCard = () => {
    playTone(680, 'triangle', 0.1);
    if (!revealed) {
      revealed = true;
      render();
    } else {
      window.nextHisterTrack();
    }
  };

  render();
}

function initLingo() {
  const WORDS = ['FEEST', 'DRANK', 'TAART', 'BLOEM', 'SCHIP', 'WOLKJ', 'SPIEL', 'KLANK', 'VRIES', 'STAD', 'DROOM', 'GROEN', 'NACHT', 'LICHT', 'ZOMER'].filter(w => w.length === 5);
  const localizedWords = window.GameLanguage?.wordList('lingo', WORDS) || WORDS;
  const target = localizedWords[Math.floor(Math.random() * localizedWords.length)];
  const rows = [];
  let guess = '';
  let finished = false;
  let msg = 'Raad het Woordenjacht-woord! Blauw = goed, Geel = andere plek.';

  function evalRow(word) {
    return word.split('').map((ch, i) => {
      if (target[i] === ch) return { ch, st: 'good' };
      if (target.includes(ch)) return { ch, st: 'near' };
      return { ch, st: 'miss' };
    });
  }

  function render() {
    let boardHtml = '';
    for (let r = 0; r < 5; r++) {
      const ev = rows[r];
      let tiles = '';
      for (let c = 0; c < 5; c++) {
        let ch = '';
        let bg = '#162447';
        let fg = '#ffffff';
        let shape = 'border-radius:8px;';
        if (ev) {
          ch = ev[c].ch;
          if (ev[c].st === 'good') { bg = '#0284c7'; fg = '#ffffff'; }
          else if (ev[c].st === 'near') { bg = '#facc15'; fg = '#09090f'; shape = 'border-radius:50%;'; }
          else { bg = '#1e293b'; fg = '#94a3b8'; }
        } else if (r === rows.length && !finished) {
          ch = guess[c] || (c === 0 ? target[0] : '');
          if (c === 0) bg = '#0284c7';
        }
        tiles += `<div style="width:40px;height:40px;${shape}background:${bg};color:${fg};border:2px solid rgba(255,255,255,0.28);display:flex;align-items:center;justify-content:center;font-family:'Fredoka',sans-serif;font-size:1.2rem;box-shadow:0 3px 8px rgba(0,0,0,0.45);">${ch}</div>`;
      }
      boardHtml += `<div style="display:flex;gap:5px;justify-content:center;">${tiles}</div>`;
    }

    const keys = 'QWERTYUIOPASDFGHJKLZXCVBNM'.split('');
    document.getElementById('game-stage').innerHTML = `
      <div style="background:linear-gradient(90deg,#0369a1,#1d4ed8);border:1.5px solid #38bdf8;border-radius:16px;padding:6px 12px;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-family:'Fredoka',sans-serif;font-size:1.05rem;letter-spacing:1.5px;color:#fde047;">📺 WOORDENJACHT</span>
        <span style="font-size:0.78rem;font-weight:800;">${currentPlayer().avatar} ${currentPlayer().name}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;flex:1;justify-content:center;background:radial-gradient(circle at 50% 40%,#172554,#090d16);border-radius:18px;padding:8px;border:1.5px solid rgba(56,189,248,0.35);">${boardHtml}</div>
      <div class="vk-status-bar">${msg}</div>
      <div class="qwerty-grid">
        ${keys.map(k => `<button class="key-btn" onclick="lingoKey('${k}')">${k}</button>`).join('')}
        <button class="key-btn" style="width:44px;background:rgba(255,42,133,0.25);" onclick="lingoBack()">⌫</button>
        <button class="key-btn" style="width:54px;background:rgba(0,230,118,0.3);color:#00e676;" onclick="lingoSubmit()">OK</button>
      </div>
    `;
  }

  window.lingoKey = (k) => {
    if (finished || guess.length >= 5) return;
    guess += k;
    playTone(580, 'sine', 0.05);
    render();
  };

  window.lingoBack = () => {
    if (finished || guess.length === 0) return;
    guess = guess.slice(0, -1);
    render();
  };

  window.lingoSubmit = () => {
    if (finished || guess.length !== 5) return;
    const ev = evalRow(guess);
    rows.push(ev);
    if (guess === target) {
      finished = true;
      msg = `🎉 LINGO! Het woord was ${target}!`;
      playAlarmBellSound();
    } else if (rows.length >= 5) {
      finished = true;
      msg = `❌ Het woord was ${target}.`;
      playExplosionSound();
    } else {
      guess = '';
      nextTurn();
      msg = 'Volgende speler aan zet!';
      playTone(640, 'triangle', 0.08);
    }
    render();
  };

  render();
}

function initYahtzee() {
  let dice = [1, 2, 3, 4, 5];
  let held = [false, false, false, false, false];
  let rollsLeft = 3;
  const upperCats = ['Enen', 'Tweeën', 'Drieën', 'Vieren', 'Vijven', 'Zessen'];
  const lowerCats = ['3 of a Kind', '4 of a Kind', 'Full House', 'Kleine Straat', 'Grote Straat', 'Yahtzee', 'Kans'];
  const allCats = [...upperCats, ...lowerCats];
  const scores = {};
  state.players.forEach((_, idx) => { scores[idx] = {}; });

  function getCounts() {
    const cnt = [0, 0, 0, 0, 0, 0, 0];
    dice.forEach(d => { cnt[d] = (cnt[d] || 0) + 1; });
    return cnt;
  }

  function hasStraight(needLen) {
    const uniq = Array.from(new Set(dice)).sort((a, b) => a - b);
    let run = 1;
    for (let i = 1; i < uniq.length; i++) {
      if (uniq[i] === uniq[i - 1] + 1) {
        run++;
        if (run >= needLen) return true;
      } else {
        run = 1;
      }
    }
    return needLen <= 1;
  }

  function calcCategoryScore(cat) {
    const faceMap = { 'Enen': 1, 'Tweeën': 2, 'Drieën': 3, 'Vieren': 4, 'Vijven': 5, 'Zessen': 6 };
    if (faceMap[cat]) {
      const f = faceMap[cat];
      return dice.filter(d => d === f).reduce((a, b) => a + b, 0);
    }
    const sum = dice.reduce((a, b) => a + b, 0);
    const cnt = getCounts();
    const maxSame = Math.max(...cnt);
    if (cat === '3 of a Kind') return maxSame >= 3 ? sum : 0;
    if (cat === '4 of a Kind') return maxSame >= 4 ? sum : 0;
    if (cat === 'Full House') {
      const has3 = cnt.includes(3);
      const has2 = cnt.includes(2);
      return (has3 && has2) || maxSame === 5 ? 25 : 0;
    }
    if (cat === 'Kleine Straat') return hasStraight(4) ? 30 : 0;
    if (cat === 'Grote Straat') return hasStraight(5) ? 40 : 0;
    if (cat === 'Yahtzee') return maxSame === 5 ? 50 : 0;
    return sum;
  }

  function upperSum(pIdx) {
    return upperCats.reduce((acc, c) => acc + (scores[pIdx][c] || 0), 0);
  }

  function totalForPlayer(pIdx) {
    const u = upperSum(pIdx);
    const bonus = u >= 63 ? 35 : 0;
    const l = lowerCats.reduce((acc, c) => acc + (scores[pIdx][c] || 0), 0);
    return u + bonus + l;
  }

  function diePipHtml(val) {
    const maps = {
      1: [4],
      2: [0, 8],
      3: [0, 4, 8],
      4: [0, 2, 6, 8],
      5: [0, 2, 4, 6, 8],
      6: [0, 2, 3, 5, 6, 8]
    };
    const active = maps[val] || [4];
    let cells = '';
    for (let i = 0; i < 9; i++) {
      cells += active.includes(i)
        ? `<span style="width:7px;height:7px;border-radius:50%;background:${val === 6 ? '#e11d48' : '#0f172a'};display:block;"></span>`
        : `<span style="width:7px;height:7px;display:block;"></span>`;
    }
    return `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2px;width:28px;height:28px;place-items:center;">${cells}</div>`;
  }

  function render() {
    const curIdx = state.turnIndex % state.players.length;
    const p = state.players[curIdx];
    const uSum = upperSum(curIdx);
    const bonus = uSum >= 63 ? 35 : 0;
    const allDiceHeld = held.every(Boolean);
    const scoringReady = allDiceHeld || rollsLeft === 0;

    document.getElementById('game-stage').innerHTML = `
      <div class="turn-pill" style="padding:4px 12px;font-size:0.78rem;">
        <span>${p.avatar}</span>
        <span><strong>${p.name}</strong></span>
        <span style="color:var(--neon-yellow);">• Worpen over: ${rollsLeft}/3</span>
        <span style="color:#00e676;">• Totaal: ${totalForPlayer(curIdx)}</span>
      </div>

      <div style="background:rgba(15,23,42,0.92);border:1.5px solid rgba(254,228,64,0.45);border-radius:16px;padding:7px 8px;display:flex;align-items:center;justify-content:space-between;gap:6px;">
        <div style="display:flex;gap:5px;flex:1;justify-content:center;">
          ${dice.map((v, i) => `
            <button onclick="toggleYahtzeeHold(${i})" ${rollsLeft === 0 ? 'disabled' : ''} title="${held[i] ? 'Dobbelsteen losmaken' : 'Dobbelsteen vastzetten'}" style="width:44px;height:48px;border-radius:11px;border:2px solid ${held[i] ? '#00e676' : '#cbd5e1'};background:${held[i] ? '#dcfce7' : '#ffffff'};color:#09090f;cursor:${rollsLeft === 0 ? 'default' : 'pointer'};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;">
              ${diePipHtml(v)}
              <span style="font-size:0.48rem;font-weight:900;color:${held[i] ? '#15803d' : '#475569'};">${held[i] ? 'VAST' : 'LOS'}</span>
            </button>
          `).join('')}
        </div>
        <button class="primary-btn gold" style="width:auto;padding:0 12px;height:46px;font-size:0.84rem;border-radius:13px;${rollsLeft <= 0 || allDiceHeld ? 'opacity:0.45;' : ''}" ${rollsLeft <= 0 || allDiceHeld ? 'disabled' : ''} onclick="rollYahtzeeDice()">
          🎲 GOOI
        </button>
      </div>
      <div style="margin-top:5px;text-align:center;font-size:.68rem;font-weight:800;color:${scoringReady ? '#00e676' : '#cbd5e1'};">
        ${scoringReady ? '✅ Kies nu een scorekaart.' : 'Zet alle dobbelstenen vast (groen) of gebruik je 3 worpen.'}
      </div>

      <div style="background:rgba(20,22,36,0.95);border:1.5px solid rgba(255,255,255,0.16);border-radius:16px;padding:7px 9px;display:grid;grid-template-columns:1fr 1fr;gap:5px;">
        ${allCats.map(cat => {
          const already = scores[curIdx][cat] !== undefined;
          const preview = calcCategoryScore(cat);
          return `
            <button onclick="scoreYahtzeeCat('${cat}')" ${already || !scoringReady ? 'disabled' : ''} style="padding:5px 8px;border-radius:9px;border:1px solid ${already ? 'rgba(0,230,118,0.45)' : (scoringReady ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.08)')};background:${already ? 'rgba(0,230,118,0.16)' : (scoringReady ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.025)')};color:${scoringReady || already ? '#fff' : '#7b8498'};font-size:0.71rem;font-weight:800;display:flex;justify-content:space-between;align-items:center;cursor:${already || !scoringReady ? 'default' : 'pointer'};opacity:${already || scoringReady ? '1' : '.62'};">
              <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${cat}</span>
              <span style="color:${already ? '#00e676' : '#fee440'};margin-left:4px;">${already ? scores[curIdx][cat] : preview}</span>
            </button>
          `;
        }).join('')}
        <div style="grid-column:1/-1;display:flex;justify-content:space-between;padding:4px 8px;border-radius:8px;background:rgba(254,228,64,0.1);font-size:0.69rem;font-weight:900;color:#fde047;">
          <span>Boven: ${uSum}/63</span>
          <span>Bonus: +${bonus}</span>
          <span>Totaal: ${totalForPlayer(curIdx)} pt</span>
        </div>
      </div>
    `;
  }

  window.toggleYahtzeeHold = (i) => {
    if (rollsLeft <= 0) return;
    held[i] = !held[i];
    playTone(620, 'sine', 0.06);
    render();
  };

  window.rollYahtzeeDice = () => {
    if (rollsLeft <= 0 || held.every(Boolean)) return;
    dice = dice.map((v, i) => held[i] ? v : Math.floor(Math.random() * 6) + 1);
    rollsLeft--;
    if (rollsLeft === 0) held = [true, true, true, true, true];
    playTone(680, 'triangle', 0.1);
    render();
  };

  window.scoreYahtzeeCat = (cat) => {
    const curIdx = state.turnIndex % state.players.length;
    if (scores[curIdx][cat] !== undefined) return;
    if (!held.every(Boolean) && rollsLeft > 0) {
      showToast('🔒 Zet alle dobbelstenen vast of gebruik eerst je 3 worpen.');
      return;
    }
    const pts = calcCategoryScore(cat);
    scores[curIdx][cat] = pts;
    state.players[curIdx].score = totalForPlayer(curIdx);
    playAlarmBellSound();
    showToast(`✅ ${state.players[curIdx].name} scoorde ${pts} pt op ${cat}!`);
    held = [false, false, false, false, false];
    rollsLeft = 3;
    nextTurn();
    render();
  };

  render();
}

function initMemory() {
  const totalCards = Math.min(100, Math.max(4, Number(state.memoryCardCount || 24)));
  const pairCount = Math.floor(totalCards / 2);
  const baseIcons = ['🍕','🍻','🎉','🔥','👑','💎','🚀','🦄','🎸','🍩','⚡','🏆','🐶','🐱','🐼','🦊','🐸','🐯','🦁','🐷','🐨','🐧','🦉','🦈','🦖','🤖','👻','👽','🤠','🥷','🧙‍♂️','🦸‍♀️','🎈','🧸','🎯','🎲','🃏','🎵','🌈','☀️','🌙','⭐','🍀','🍎','🍓','🍒','🥑','🍔','🍟','🌮'];
  const icons = [];
  for (let i = 0; i < pairCount; i++) {
    icons.push(baseIcons[i % baseIcons.length]);
  }
  const cards = [...icons, ...icons]
    .sort(() => Math.random() - 0.5)
    .map((sym, id) => ({ id, sym, open: false, matched: false }));
  let firstIdx = null;
  let lock = false;

  const cols = totalCards <= 16 ? 4 : (totalCards <= 36 ? 6 : (totalCards <= 64 ? 8 : 10));
  const cardH = totalCards <= 24 ? 52 : (totalCards <= 48 ? 38 : 28);
  const fontSz = totalCards <= 24 ? '1.25rem' : (totalCards <= 48 ? '0.95rem' : '0.72rem');

  function render() {
    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;flex:1;align-content:center;max-height:100%;">
        ${cards.map((c, i) => `
          <button onclick="flipMemoryCard(${i})" style="height:${cardH}px;border-radius:9px;border:1.5px solid ${c.matched ? '#00e676' : (c.open ? '#fee440' : 'rgba(255,255,255,0.18)')};background:${(c.open || c.matched) ? '#1e243b' : 'rgba(255,255,255,0.06)'};font-size:${fontSz};cursor:pointer;padding:0;">
            ${(c.open || c.matched) ? c.sym : '❓'}
          </button>
        `).join('')}
      </div>
      <div class="vk-status-bar">Paren: ${cards.filter(c => c.matched).length / 2} / ${pairCount} (${cards.length} kaartjes)</div>
    `;
  }

  window.flipMemoryCard = (i) => {
    if (lock || cards[i].open || cards[i].matched) return;
    cards[i].open = true;
    playTone(640, 'sine', 0.07);
    if (firstIdx === null) {
      firstIdx = i;
      render();
      return;
    }
    const prev = firstIdx;
    firstIdx = null;
    if (cards[prev].sym === cards[i].sym) {
      cards[prev].matched = true;
      cards[i].matched = true;
      playAlarmBellSound();
      render();
    } else {
      lock = true;
      render();
      setTrackedTimeout(() => {
        cards[prev].open = false;
        cards[i].open = false;
        lock = false;
        nextTurn();
        render();
      }, 650);
    }
  };

  render();
}

function initImpostor() {
  const SECRET_WORDS = ['STRANDFEEST', 'KARAOKE', 'NACHTBUS', 'KAPSALON', 'SNORKELEN', 'VUURWERK', 'CAMPING', 'COCKTAIL'];
  const secretWord = SECRET_WORDS[Math.floor(Math.random() * SECRET_WORDS.length)];
  const impostorIdx = Math.floor(Math.random() * state.players.length);
  let peekIdx = 0;
  let revealed = false;
  let phase = 'peek'; // 'peek' | 'discuss'

  function render() {
    if (phase === 'peek') {
      const pl = state.players[peekIdx];
      const isImp = peekIdx === impostorIdx;
      document.getElementById('game-stage').innerHTML = `
        <div class="turn-pill"><span>🕵️</span><span>Speler ${peekIdx + 1}/${state.players.length}: <strong>${pl.avatar} ${pl.name}</strong></span></div>
        <div class="prompt-card" onclick="impostorTogglePeek()" style="cursor:pointer;gap:12px;">
          <div style="font-size:3rem;">${revealed ? (isImp ? '😈' : '🤫') : '🙈'}</div>
          <div class="prompt-category" style="color:var(--neon-yellow);">${revealed ? (isImp ? 'JOUW ROL' : 'GEHEIM WOORD') : 'TIK OM TE BEKIJKEN'}</div>
          <div class="prompt-text" style="font-size:1.6rem;color:${revealed && isImp ? '#ff2a85' : '#00f5d4'};">
            ${!revealed ? 'Geef telefoon privé aan ' + pl.name : (isImp ? 'IMPOSTOR (Geen woord!)' : secretWord)}
          </div>
          <div style="font-size:0.75rem;color:#cbd5e1;">${revealed ? 'Tik om te verbergen' : 'Niemand mag meekijken!'}</div>
        </div>
        <button class="primary-btn cyan" onclick="impostorNextPlayer()">
          ${peekIdx + 1 < state.players.length ? 'Volgende Speler →' : 'Start Discussie & Stemmen 🗳️'}
        </button>
      `;
      return;
    }

    document.getElementById('game-stage').innerHTML = `
      <div class="turn-pill"><span>🗳️</span><span><strong>Wie is de Impostor?</strong></span></div>
      <div class="prompt-card" style="gap:10px;">
        <div style="font-size:2.8rem;">🕵️</div>
        <div class="prompt-category" style="color:var(--neon-yellow);">HINT-RONDE &amp; STEMMEN</div>
        <div class="prompt-text" style="font-size:1.25rem;">Geef om de beurt 1 hint over het geheime woord en stem op de Impostor!</div>
        <div style="font-size:0.84rem;color:#00f5d4;font-weight:800;">Geheime woord (voor burgers): ${secretWord}</div>
      </div>
      <button class="primary-btn gold" onclick="initImpostor()">Nieuwe Ronde Impostor 🔄</button>
    `;
  }

  window.impostorTogglePeek = () => {
    revealed = !revealed;
    playTone(620, 'sine', 0.07);
    render();
  };

  window.impostorNextPlayer = () => {
    revealed = false;
    if (peekIdx + 1 < state.players.length) {
      peekIdx++;
      render();
    } else {
      phase = 'discuss';
      render();
    }
  };

  render();
}

function initPesten() {
  if (!Array.isArray(state.players) || state.players.length < 2) {
    document.getElementById('game-stage').innerHTML = '<div class="prompt-card"><div class="prompt-text">Pesten heeft minstens 2 spelers nodig.</div></div>';
    return;
  }

  const hands = state.players.map(() => []);
  let drawPile = createDeck52(false);
  for (let pack = 1; pack < Math.ceil((state.players.length * 7 + 1) / 52); pack++) drawPile.push(...createDeck52(false));
  for (let i = drawPile.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [drawPile[i], drawPile[j]] = [drawPile[j], drawPile[i]];
  }
  let discardPile = [];
  let currentSuit = null;
  let direction = 1;
  let pendingDraw = 0;
  let pendingSuit = false;
  let message = 'Speel een kaart met dezelfde kleur of waarde.';
  let winner = null;
  state.turnIndex = 0;
  hands.forEach(hand => { for (let i = 0; i < 7; i++) hand.push(drawPile.pop()); });
  const starterIdx = drawPile.findIndex(card => ![2, 7, 8, 11, 14].includes(card.val));
  if (starterIdx >= 0) [drawPile[starterIdx], drawPile[drawPile.length - 1]] = [drawPile[drawPile.length - 1], drawPile[starterIdx]];
  discardPile.push(drawPile.pop());
  currentSuit = discardPile[0].suit;

  const playerIndex = () => ((state.turnIndex % hands.length) + hands.length) % hands.length;
  const topCard = () => discardPile[discardPile.length - 1];
  const isPlayable = card => !pendingSuit && (pendingDraw ? [2, 7].includes(card.val) : card.val === 11 || card.suit === currentSuit || card.val === topCard().val);
  const syncTurn = () => {
    if (window.roomEngine?.connected && window.roomSession?.isHost) window.roomEngine.publishTurn();
    if (typeof enforceMyTurnOnStage === 'function') enforceMyTurnOnStage();
  };
  const advance = (steps = 1) => {
    state.turnIndex = (playerIndex() + direction * steps + hands.length) % hands.length;
    syncTurn();
  };
  const drawCards = count => {
    for (let i = 0; i < count; i++) {
      if (!drawPile.length && discardPile.length > 1) {
        const top = discardPile.pop();
        drawPile = discardPile.splice(0).sort(() => Math.random() - 0.5);
        discardPile = [top];
      }
      if (drawPile.length) hands[playerIndex()].push(drawPile.pop());
    }
  };

  function render() {
    const idx = playerIndex();
    const player = state.players[idx];
    const top = topCard();
    const roomConnected = Boolean(window.roomEngine?.connected && window.liveRoom?.code);
    const hostOwnsTurn = !roomConnected || (
      window.roomSession?.isHost && window.roomSession?.hostParticipates !== false &&
      (String(player.uid || '') === String(window.roomEngine?.authUid || '') ||
        (!player.uid && String(player.name || '').toLowerCase() === String(window.roomSession?.hostName || '').toLowerCase()))
    );
    const privateHandHtml = hostOwnsTurn && !pendingSuit
      ? hands[idx].map((card, i) => `<button type="button" class="mini-card ${card.color}" style="width:clamp(42px,8vw,60px);height:clamp(62px,11vw,86px);font-size:1.1rem;cursor:${isPlayable(card) ? 'pointer' : 'not-allowed'};opacity:${isPlayable(card) ? 1 : .48};" ${isPlayable(card) ? `onclick="pestenPlay(${i})"` : ''}><span>${card.txt}</span><span style="font-size:1.3rem;">${card.sym}</span></button>`).join('')
      : '<div style="padding:14px;text-align:center;color:#94a3b8;font-weight:800;">🔒 Jouw hand verschijnt op dit apparaat wanneer jij aan de beurt bent.</div>';
    document.getElementById('game-stage').innerHTML = `
      <div class="turn-pill"><span>🃏</span><span>Aan de beurt: <strong>${player.avatar} ${player.name}</strong></span><span class="mode-tag punten">${hands[idx].length} kaarten</span></div>
      <div style="display:flex;align-items:center;justify-content:center;gap:16px;flex-wrap:wrap;">
        <button class="mini-card back" style="width:72px;height:98px;font-size:1.6rem;cursor:pointer;" onclick="pestenDraw()" data-pesten-draw="true" title="Kaart pakken">${drawPile.length}<br>🂠</button>
        <div style="text-align:center;"><div style="font-size:.72rem;color:var(--text-muted);font-weight:900;margin-bottom:5px;">BOVENSTE KAART</div><div class="mini-card ${top.color}" style="width:72px;height:98px;font-size:1.6rem;">${top.txt}${top.sym}</div><div style="font-size:.75rem;color:var(--neon-cyan);margin-top:5px;">Kleur: ${({H:'♥ Harten',D:'♦ Ruiten',S:'♠ Schoppen',C:'♣ Klaveren'})[currentSuit]}</div></div>
        <button class="primary-btn cyan" style="width:auto;padding:10px 14px;" onclick="pestenDraw()" data-pesten-draw="true">${pendingDraw ? `Pak ${pendingDraw} kaarten` : 'Pak kaart'} ⤵</button>
      </div>
      <div class="prompt-card" style="flex:1;min-height:0;gap:10px;padding:12px;border-color:rgba(0,245,212,.35);">
        <div class="prompt-category" style="color:var(--neon-cyan);">${message}</div>
        <div id="pesten-private-hand" data-room-private style="display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:7px;overflow:auto;">${privateHandHtml}</div>
      </div>
      ${pendingSuit ? `<div class="btn-row">${['H','D','S','C'].map(s => `<button class="primary-btn cyan" data-pesten-suit="${s}" onclick="pestenChooseSuit('${s}')">${({H:'♥ Harten',D:'♦ Ruiten',S:'♠ Schoppen',C:'♣ Klaveren'})[s]}</button>`).join('')}</div>` : ''}
      ${winner ? `<div class="prompt-card" style="flex:0 0 auto;text-align:center;border-color:var(--neon-green);"><div class="prompt-text">🏆 ${winner} wint!</div><button class="primary-btn cyan" onclick="initPesten()">Nieuw potje</button></div>` : '<div style="text-align:center;font-size:.73rem;color:var(--text-muted);">2/7 = pak 2 · 8 = overslaan · Boer = kaartsoort kiezen · Aas = omkeren</div>'}
    `;
    if (window.roomEngine?.connected && window.roomSession?.isHost) {
      const room = window.roomEngine, epoch = room.gameEpoch;
      const privateHands = state.players.map((player, playerIdx) => player.uid ? {
        uid: player.uid, data: { gameId: 'pesten', gameEpoch: epoch, hand: hands[playerIdx].map(c => ({...c})), playable: hands[playerIdx].map(isPlayable), turnIndex: idx }
      } : null).filter(Boolean);
      room.pestenWriteQueue = (room.pestenWriteQueue || Promise.resolve()).catch(() => {}).then(async () => {
        if (!room.connected || room.gameEpoch !== epoch || state.currentGameId !== 'pesten') return;
        await Promise.all(privateHands.map(p => room.writePrivate(p.uid, p.data)));
        await room.writeSessionChild('privateHandsVersion', String(epoch) + ':' + Date.now() + ':' + Math.random().toString(36).slice(2));
      }).catch(error => console.error('Privéhand opslaan mislukt', error));
    }
  }

  window.pestenDraw = () => {
    if (winner || pendingSuit) return;
    const amount = pendingDraw || 1;
    drawCards(amount);
    pendingDraw = 0;
    message = `${state.players[playerIndex()].name} pakte ${amount} ${amount === 1 ? 'kaart' : 'kaarten'} en past.`;
    advance();
    render();
  };

  window.pestenChooseSuit = suit => {
    if (!pendingSuit || !['H','D','S','C'].includes(suit)) return;
    pendingSuit = false; currentSuit = suit; advance();
    message = state.players[playerIndex()].name + ' is aan de beurt.'; render();
  };
  window.pestenPlay = cardIdx => {
    if (winner || pendingSuit) return;
    const idx = playerIndex();
    const card = hands[idx][cardIdx];
    if (!card || !isPlayable(card)) return;
    hands[idx].splice(cardIdx, 1);
    discardPile.push(card);
    currentSuit = card.suit;
    if ([2, 7].includes(card.val)) pendingDraw += 2;
    if (hands[idx].length === 0) {
      winner = `${state.players[idx].avatar} ${state.players[idx].name}`;
      message = 'Alle kaarten zijn gespeeld!';
      playAlarmBellSound();
      syncTurn();
      render();
      return;
    }
    if (card.val === 11) { pendingSuit = true; message = 'Kies de nieuwe kaartsoort.'; render(); return; }
    if (card.val === 8) advance(2);
    else if (card.val === 14) { direction *= -1; advance(1); }
    else advance(1);
    message = [2, 7].includes(card.val) ? `+2 voor de volgende speler — stapelen mag met een 2 of 7.` : `${state.players[playerIndex()].name} is aan de beurt.`;
    render();
  };

  render();
}

function initTafelruzie() {
  const players=state.players;
  if (!Array.isArray(players) || players.length<2) {
    document.getElementById('game-stage').innerHTML='<div class="prompt-card">Tafelruzie heeft minstens 2 spelers nodig.</div>'; return;
  }
  const colors=[{id:'rood',label:'Rood',hex:'#ef4444'},{id:'blauw',label:'Blauw',hex:'#3b82f6'},
    {id:'geel',label:'Geel',hex:'#eab308'},{id:'zwart',label:'Zwart',hex:'#64748b'}];
  let id=0, bag=[];
  for(let copy=0;copy<2;copy++) for(const c of colors) for(let value=1;value<=13;value++)
    bag.push({id:id++,color:c.id,hex:c.hex,value});
  bag.push({id:id++,color:'joker',hex:'#c084fc',joker:true,value:0},{id:id++,color:'joker',hex:'#c084fc',joker:true,value:0});
  for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
  const racks=players.map(()=>bag.splice(0,14)), opened=players.map(()=>false);
  const roman=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII'];
  const label=t=>t.joker?'★':(roman[t.value]||String(t.value));
  let table=[], selected=new Set(), winner=null, rackOpen=false;
  let message='Maak een reeks of groep van minimaal 3 tegels.';
  const idx=()=>state.turnIndex%players.length;
  const sent=new Map();
  let queue=Promise.resolve();
  function valid(tiles) {
    if(tiles.length<3) return false;
    const natural=tiles.filter(t=>!t.joker), jokers=tiles.length-natural.length;
    if(jokers>1 || !natural.length) return false;
    if(natural.every(t=>t.value===natural[0].value) && new Set(natural.map(t=>t.color)).size===natural.length && tiles.length<=4) return true;
    if(natural.length<2 || !natural.every(t=>t.color===natural[0].color)) return false;
    const v=natural.map(t=>t.value).sort((a,b)=>a-b);
    if(new Set(v).size!==v.length) return false;
    const gaps=v.slice(1).reduce((n,x,i)=>n+x-v[i]-1,0);
    return gaps<=jokers && v[v.length-1]-v[0]+1+jokers>=tiles.length && v[v.length-1]-v[0]+1<=tiles.length;
  }
  function ownIndex() {
    const room=window.roomEngine;
    if (!room?.connected) return idx();
    return players.findIndex(p=>p.uid===room.authUid || (!p.uid && window.roomSession?.hostParticipates && p.name===window.roomSession.hostName));
  }
  function publishRacks() {
    const room=window.roomEngine;
    if(!room?.connected || !window.roomSession?.isHost) return;
    const epoch=room.gameEpoch;
    const changed=[];
    players.forEach((p,i)=>{
      const uid=p.uid;
      if(!uid || uid===room.authUid) return;
      const signature=JSON.stringify(racks[i]);
      if(sent.get(uid)!==signature){sent.set(uid,signature);changed.push({uid,rack:JSON.parse(signature)});}
    });
    if(!changed.length) return;
    queue=queue.catch(()=>{}).then(async()=>{
      if(!room.connected || room.gameEpoch!==epoch || state.currentGameId!=='rumikub') return;
      try {
        await Promise.all(changed.map(x=>room.writePrivate(x.uid,{gameId:'rumikub',gameEpoch:epoch,rack:x.rack})));
        if(room.connected && room.gameEpoch===epoch) await room.writeSessionChild('privateHandsVersion',epoch+':'+Date.now());
      } catch(error) {changed.forEach(x=>sent.delete(x.uid));throw error;}
    }).catch(error=>console.error('Privétegels delen mislukt',error));
  }
  function tile(t,button=false,i=0,enabled=false) {
    const tag=button?'button':'span';
    return '<'+tag+(button?' type="button"':'')+' class="tafelruzie-tile '+(button?'tafelruzie-hand-tile ':'')+
      (button&&selected.has(t.id)?'selected':'')+'" data-tile-color="'+t.color+'" style="--tile-color:'+t.hex+'" '+
      (button?'data-tafelruzie-id="'+t.id+'" aria-label="'+(t.joker?'Joker':t.color+' '+label(t))+'" onclick="tafelruzieToggleTile('+i+')" '+(enabled?'':'disabled'):'')+'>'+label(t)+'</'+tag+'>';
  }
  function render() {
    const current=players[idx()], own=ownIndex(), room=Boolean(window.roomEngine?.connected);
    const canPlay=own===idx() && !winner, show=room || (own>=0 && rackOpen);
    document.getElementById('game-stage').innerHTML=`
      <div class="turn-pill">🀄 <strong>Aan de beurt: ${current.avatar} ${current.name}</strong></div>
      <section class="tafelruzie-board" aria-label="Speelbord">
        <div class="tafelruzie-board-heading"><span>🀄 Speelbord</span><span>${table.reduce((n,x)=>n+x.length,0)} tegels</span></div>
        <div class="tafelruzie-table">${table.length?table.map(set=>'<div class="tafelruzie-set">'+set.map(t=>tile(t)).join('')+'</div>').join(''):'<div class="tafelruzie-empty">✨ <strong>De tafel is nog leeg</strong><small>Leg je eerste reeks of groep neer.</small></div>'}</div>
      </section>
      <div class="tafelruzie-actions">
        <button class="primary-btn gold" data-tafelruzie-play="true" onclick="tafelruziePlay()" ${canPlay&&selected.size>=3?'':'disabled'}>Leg set neer</button>
        <button class="sub-btn" data-tafelruzie-draw="true" onclick="tafelruzieDraw()" ${(room?!winner:canPlay)&&bag.length?'':'disabled'}>Pak 1 tegel</button>
        <button class="sub-btn" data-tafelruzie-clear="true" onclick="tafelruzieClear()" ${room||canPlay?'':'disabled'}>Wis selectie</button>
      </div>
      <div class="tafelruzie-message">${winner?'🏆 '+winner+' wint Tafelruzie!':message}</div>
      <section class="prompt-card tafelruzie-rack" aria-label="Privé rek">
        ${show?`<div class="tafelruzie-board-heading"><span>🧩 Jouw rek</span><span>${own>=0?racks[own].length:0} tegels</span></div>
          <div class="tafelruzie-hand" data-room-private>${own>=0?racks[own].map((t,i)=>tile(t,true,i,canPlay)).join(''):''}</div>
          <div class="tafelruzie-legend">${colors.map(c=>'<span style="--tile-color:'+c.hex+'"><i></i>'+c.label+'</span>').join('')}<span>★ Joker</span></div>`:
          room?'<div class="tafelruzie-empty">🔒 Je ziet alleen je eigen rek op je eigen apparaat.</div>':
          '<button class="primary-btn cyan" onclick="tafelruzieOpen()">🔒 Open rek van '+current.name+'</button>'}
      </section>`;
    publishRacks();
  }
  window.tafelruzieOpen=()=>{rackOpen=true;render();};
  window.tafelruzieToggleTile=i=>{
    if(ownIndex()!==idx() || winner) return;
    const t=racks[idx()][i]; if(!t)return;
    if(selected.has(t.id))selected.delete(t.id);else selected.add(t.id);render();
  };
  window.tafelruzieRoomPlay=ids=>{
    selected.clear();const wanted=new Set((ids||[]).map(String));
    racks[idx()].forEach(t=>{if(wanted.has(String(t.id)))selected.add(t.id);});
    window.tafelruziePlay();
  };
  window.tafelruzieClear=()=>{selected.clear();render();};
  function advance(){selected.clear();rackOpen=false;nextTurn();render();}
  window.tafelruzieDraw=()=>{
    if(winner||!bag.length)return;
    racks[idx()].push(bag.pop());message=players[idx()].name+' pakte een tegel en past.';advance();
  };
  window.tafelruziePlay=()=>{
    if(winner||selected.size<3)return;
    const hand=racks[idx()], chosen=hand.filter(t=>selected.has(t.id));
    if(!valid(chosen)){message='Deze combinatie is geen geldige groep of reeks.';render();return;}
    if(!opened[idx()] && chosen.reduce((n,t)=>n+(t.joker?30:t.value),0)<30){message='Je eerste set moet minimaal 30 punten waard zijn.';render();return;}
    table.push(chosen);const remove=new Set(chosen.map(t=>t.id));
    racks[idx()]=hand.filter(t=>!remove.has(t.id));opened[idx()]=true;selected.clear();
    if(!racks[idx()].length){winner=players[idx()].name;playAlarmBellSound();render();return;}
    message=players[idx()].name+' heeft een set neergelegd.';advance();
  };
  render();
}

function renderRoomWieBenIk() {
  const room = window.roomEngine;
  const pool = DATA_POOLS.wieBenIk || [];
  const cards = state.players.map(p => ({ uid: p.uid || (p.name === window.roomSession.hostName ? room.authUid : null), name: drawUnique('who_room', pool) }));
  if (cards.some(c => !c.name)) return endQuestionGame();
  const version = String(room.gameEpoch) + ':' + Date.now() + ':' + Math.random().toString(36).slice(2);
  const own = cards.find(c => c.uid === room.authUid);
  window._ownWhoCard = own?.name || '';
  window._whoRevealed = false;
  document.getElementById('game-stage').innerHTML = `
    ${headerPillHtml()}
    <button type="button" class="wiebenik-card" data-who-reveal onclick="toggleOwnWhoCard()">
      <span class="wiebenik-card-icon">🙈</span>
      <span class="wiebenik-card-label">HOUD OP JE VOORHOOFD</span>
      <span class="wiebenik-card-name" data-room-who-name>Tik om je kaart te openen</span>
      <span class="wiebenik-card-hint">Iedereen heeft een eigen kaart</span>
    </button>
    <div class="btn-row">${pointActionButtonHtml().replace("<button ", "<button data-who-award ")}
      <button class="primary-btn cyan" data-who-next onclick="advanceWhoCard()">Volgende kaarten →</button>
    </div>`;
  room.whoWriteQueue = (room.whoWriteQueue || Promise.resolve()).catch(() => {}).then(async () => {
    if (!room.connected || state.currentGameId !== 'wieBenIk') return;
    await Promise.all(cards.filter(c => c.uid && c.uid !== room.authUid).map(c =>
      room.writePrivate(c.uid, { gameId: 'wieBenIk', gameEpoch: room.gameEpoch, name: c.name, version })));
    await room.writeSessionChild('privateHandsVersion', version);
  }).catch(error => console.error('Privékaarten delen mislukt', error));
  if (typeof enforceMyTurnOnStage === 'function') enforceMyTurnOnStage();
}
window.toggleOwnWhoCard = function() {
  const el = document.querySelector('[data-room-who-name]');
  if (!el || !window._ownWhoCard) { showToast('Je kaart wordt opgehaald…'); return; }
  window._whoRevealed = !window._whoRevealed;
  el.textContent = window._whoRevealed ? window._ownWhoCard : 'Tik om je kaart te openen';
  el.closest('[data-who-reveal]')?.classList.toggle('revealed', window._whoRevealed);
};
window.applyWhoPrivateCard = function(data) {
  if (!data || data.gameId !== 'wieBenIk' || Number(data.gameEpoch) !== Number(window.roomEngine.gameEpoch)) return;
  if (window._whoCardVersion !== data.version) {
    window._whoCardVersion = data.version; window._whoRevealed = false;
  }
  window._ownWhoCard = data.name;
  const el = document.querySelector('[data-room-who-name]');
  if (el) el.textContent = window._whoRevealed ? data.name : 'Tik om je kaart te openen';
};
window.advanceWhoCard = function() {
  if (window.roomEngine?.connected && window.roomSession?.isHost && currentPlayer()?.uid !== window.roomEngine.authUid) return;
  nextTurn(); renderWieBenIk();
};
