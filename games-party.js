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
    ? `<button class="primary-btn green" onclick="addPointsToCurrent(1);nextTurn();startCurrentGame();">🏆 +1 Punt voor ${p.name}</button>`
    : `<button class="primary-btn" onclick="addPointsToCurrent(2);nextTurn();startCurrentGame();">🍻 Deel 2 Slokken Uit</button>`;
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
    let c = drawUnique('pimpampetCats', pppPool);
    if (!c) {
      state.usedItems['pimpampetCats'] = [];
      c = drawUnique('pimpampetCats', pppPool) || pppPool[0];
    }
    return c;
  }

  let cat = pickPppCat();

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
    let item = drawUnique(poolKey, subPool);
    if (!item) {
      state.usedItems[poolKey] = [];
      item = drawUnique(poolKey, subPool) || subPool[0];
    }
    return item;
  }

  window.chooseTodType = (chosenType) => {
    activeChoice = chosenType;
    currentCard = pickByType(chosenType);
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
    const used = state.usedItems['vmr_' + catId] || [];
    return used.length < fullPool.length;
  });

  if (activeCatsWithCards.length === 0) {
    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card" style="gap:12px;border-color:var(--neon-pink);">
        <div style="font-size:3.4rem;">🃏🚫</div>
        <div class="prompt-category" style="color:var(--neon-pink);">DE KAARTEN ZIJN OP!</div>
        <div class="prompt-text" style="font-size:1.35rem;">Alle kaarten uit de gekozen categorieën zijn geweest!</div>
        <p style="color:var(--text-muted);font-size:0.84rem;">Geen enkele kaart wordt dubbel getoond. Kies andere categorieën of schud het deck opnieuw om opnieuw te beginnen.</p>
      </div>
      <div class="btn-row">
        <button class="sub-btn" onclick="openSetup('vraagMaarRaak')">⚙️ Categorieën</button>
        <button class="primary-btn cyan" onclick="resetVmrDeck()">Deck Opnieuw Schudden 🔄</button>
      </div>
    `;
    return;
  }

  const chosenCatId = activeCatsWithCards[Math.floor(Math.random() * activeCatsWithCards.length)];
  const catMeta = VMR_CATEGORIES.find(c => c.id === chosenCatId) || VMR_CATEGORIES[0];
  const basePool = VMR_POOL[chosenCatId] || [];
  const extraPool = (state.customQuestions && state.customQuestions[chosenCatId]) ? state.customQuestions[chosenCatId] : [];
  const nhioExtra = (chosenCatId === 'nooitHebIkOoit' && state.customNooitHebIkOoit) ? state.customNooitHebIkOoit : [];
  const combinedPool = [...basePool, ...extraPool, ...nhioExtra];
  const text = drawUnique('vmr_' + chosenCatId, combinedPool);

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
  let text = drawUnique(poolKey, pool);
  if (!text) {
    state.usedItems[poolKey] = [];
    text = drawUnique(poolKey, pool) || pool[0];
  }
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
  const pool = (DATA_POOLS && Array.isArray(DATA_POOLS.wieBenIk) && DATA_POOLS.wieBenIk.length > 0)
    ? DATA_POOLS.wieBenIk
    : ['Lionel Messi', 'Beyoncé', 'SpongeBob'];
  let name = drawUnique('wieBenIk', pool);
  if (!name) {
    state.usedItems['wieBenIk'] = [];
    name = drawUnique('wieBenIk', pool) || pool[0];
  }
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
    let item = drawUnique('vw_' + diff, pool);
    if (!item) {
      state.usedItems['vw_' + diff] = [];
      item = drawUnique('vw_' + diff, pool) || pool[0];
    }
    return item;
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
    playTone(680, 'triangle', 0.12);
    render();
    start60Clock();
  };

  window.vwGuessed = () => {
    if (!running || !cardOpened) return;
    playTone(740, 'triangle', 0.1);
    nextTurn();
    currentItem = drawNextVwItem();
    render();
  };

  render();
}

function renderThirtySeconds() {
  clearActiveTimers();
  let words = drawUnique('thirtySeconds', DATA_POOLS.thirtySeconds);
  if (!words) {
    state.usedItems['thirtySeconds'] = [];
    words = drawUnique('thirtySeconds', DATA_POOLS.thirtySeconds) || ['Amsterdam', 'Pizza', 'Voetbal', 'Zomer', 'Koffie'];
  }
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
    nextBooimitCard();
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
    nextBooimitCard();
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
  let word = drawUnique('galgje', pool);
  if (!word) {
    state.usedItems['galgje'] = [];
    word = drawUnique('galgje', pool) || 'FEESTJE';
    showToast('🔄 Alle Galgje-woorden gehad — lijst opnieuw gestart!');
  }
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
  if (!state.usedItems.weetjes300) state.usedItems.weetjes300 = [];
  const used = state.usedItems.weetjes300;
  const avail = WEETJES_300.map((_, i) => i).filter(i => !used.includes(i));
  if (!avail.length) {
    stage.innerHTML = `<div class="prompt-card"><div class="prompt-text">Alle weetjes zijn gelezen!</div></div>
      <button class="primary-btn cyan" onclick="state.usedItems.weetjes300=[];renderWeetjes300()">Opnieuw beginnen</button>
      <button class="sub-btn" onclick="state.weetjesMode=null;renderWeetjes300()">Andere speelwijze</button>`;
    return;
  }
  const picked = avail[Math.floor(Math.random() * avail.length)];
  used.push(picked);
  stage.innerHTML = `
    <div class="turn-pill"><span>💡</span><span>Weetje <strong>${used.length}</strong> van ${WEETJES_300.length}</span></div>
    <div class="prompt-card" onclick="nextWeetjeCard()" style="gap:14px;padding:22px;cursor:pointer;border-color:rgba(56,189,248,0.55);">
      <div style="font-size:3rem;">💡</div><div class="prompt-category" style="color:#38bdf8;">WIST JE DAT...</div>
      <div class="prompt-text" style="font-size:clamp(1.2rem,4.8vw,1.6rem);line-height:1.35;">${WEETJES_300[picked]}</div>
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
    const available = WEETJES_RAAD.map((_, i) => i).filter(i => !quiz.used.includes(i));
    if (!available.length) {
      document.getElementById('game-stage').innerHTML = `<div class="prompt-card"><div class="prompt-text">Klaar! ${quiz.correct} van ${quiz.used.length} goed.</div></div>
        <button class="primary-btn cyan" onclick="chooseWeetjesMode('quiz')">Opnieuw spelen</button>
        <button class="sub-btn" onclick="state.weetjesMode=null;renderWeetjes300()">Andere speelwijze</button>`;
      return;
    }
    quiz.index = available[Math.floor(Math.random() * available.length)];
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
          ${bPlayers.map((pl, idx) => `
            <button class="preset-chip" style="border-color:var(--neon-cyan);" onclick="bussenDiscardMatch(${idx})">
              Leg af: ${pl.avatar} ${pl.name} (${pl.cards.length})
            </button>
          `).join('')}
        </div>

        ${pyramidRevealed < 10
          ? `<button class="primary-btn gold" onclick="bussenFlipPyramid()">DRAAI PIRAMIDE-KAART 🔺</button>`
          : `<button class="primary-btn" onclick="bussenStartBus()">NAAR DE BUS 🚌</button>`
        }
      `;
      return;
    }

    if (stage === 'bus') {
      const loser = bPlayers[busPlayerIdx];
      const busPrompts = Array.from({ length: 10 }, (_, idx) =>
        idx === 4 ? '🛑 CHECKPOINT (5/10): Kies Rood/Zwart of Hoger/Lager!' : `Stap ${idx + 1}/10: Rood of Zwart?`
      );

      let busBtns = '';
      if (busStep === 0) {
        busBtns = `
          <div class="btn-row">
            <button class="primary-btn" style="background:#e11d48;" onclick="bussenBusGuess('red')">♥️♦️ ROOD</button>
            <button class="primary-btn" style="background:#334155;" onclick="bussenBusGuess('black')">♠️♣️ ZWART</button>
          </div>`;
      } else if (busStep === 1) {
        busBtns = `
          <div class="btn-row">
            <button class="primary-btn cyan" onclick="bussenBusGuess('lower')">⬇️ LAGER dan ${busCards[0].txt}</button>
            <button class="primary-btn" onclick="bussenBusGuess('higher')">⬆️ HOGER dan ${busCards[0].txt}</button>
          </div>`;
      } else if (busStep === 2) {
        const lo = Math.min(busCards[0].val, busCards[1].val);
        const hi = Math.max(busCards[0].val, busCards[1].val);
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
          ${Array.from({ length: 10 }, (_, i) => busCards[i] ? cardMiniHtml(busCards[i]) : cardMiniHtml(null, true)).join('')}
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
          <p style="color:var(--text-muted);font-size:0.88rem;margin-top:8px;">Alle 4 de kaarten goed geraden!</p>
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
    render();
  };

  window.bussenFlipPyramid = () => {
    if (pyramidRevealed >= 10) return;
    pyramidRevealed++;
    playTone(560, 'sine', 0.1);
    render();
  };

  window.bussenDiscardMatch = (pIdx) => {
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
    showToast(`🔥 ${pl.avatar} ${pl.name} legt ${removed.txt}${removed.sym} af en deelt ${sips} slok(ken) uit!`);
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
    if (deck.length < 16) deck = createDeck52(false);
    busCards = [];
    busStep = 0;
    stage = 'bus';
    lastFeedback = `${bPlayers[busPlayerIdx].avatar} ${bPlayers[busPlayerIdx].name} heeft de meeste kaarten (${maxCards}) en moet de bus in!`;
    render();
  };

  window.bussenBusGuess = (choice) => {
    if (deck.length === 0) deck = createDeck52(false);
    const card = deck.pop();
    let ok = false;

    if (busStep === 0) ok = (card.color === choice);
    else if (busStep === 1) ok = (choice === 'higher' && card.val > busCards[0].val) || (choice === 'lower' && card.val < busCards[0].val);
    else if (busStep === 2) {
      const lo = Math.min(busCards[0].val, busCards[1].val);
      const hi = Math.max(busCards[0].val, busCards[1].val);
      ok = (choice === 'in' && card.val > lo && card.val < hi) || (choice === 'out' && (card.val < lo || card.val > hi));
    } else ok = (card.suit === choice);

    if (ok) {
      busCards.push(card);
      busStep++;
      playTone(740, 'triangle', 0.14);
      if (busStep >= 10) stage = 'done';
      else lastFeedback = `✅ Goed! ${card.txt}${card.sym} — Door naar stap ${busStep + 1}/4!`;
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
  const HORSES = [
    { suit: 'H', sym: '♥', label: 'A♥', name: 'Harten', color: '#ff2a85', bg: 'rgba(255,42,133,0.14)' },
    { suit: 'D', sym: '♦', label: 'A♦', name: 'Ruiten', color: '#fee440', bg: 'rgba(254,228,64,0.14)' },
    { suit: 'S', sym: '♠', label: 'A♠', name: 'Schoppen', color: '#00f5d4', bg: 'rgba(0,245,212,0.14)' },
    { suit: 'C', sym: '♣', label: 'A♣', name: 'Klaveren', color: '#00e676', bg: 'rgba(0,230,118,0.14)' }
  ];
  const TRACK_LEN = 7;
  let deck = createDeck52(true);
  let positions = { H: 0, D: 0, S: 0, C: 0 };
  let sideCards = Array.from({ length: TRACK_LEN - 1 }, () => ({ card: deck.pop(), flipped: false }));
  let lastCard = null;
  let cardPeeking = false;
  let winnerHorse = null;
  let statusTxt = 'Tik rechtsboven op de stapel om een kaart te trekken!';

  window.tapTopRightDeck = () => {
    if (winnerHorse) return;
    if (!lastCard || !cardPeeking) {
      if (deck.length === 0) deck = createDeck52(true);
      const card = deck.pop();
      lastCard = card;
      cardPeeking = true;
      positions[card.suit] = Math.min(TRACK_LEN, positions[card.suit] + 1);
      playTone(620, 'triangle', 0.1);

      const movedHorse = HORSES.find(h => h.suit === card.suit);
      statusTxt = `${card.txt}${card.sym} getrokken! ${movedHorse.label} 1 stap vooruit.`;

      const minPos = Math.min(positions.H, positions.D, positions.S, positions.C);
      if (minPos > 0 && minPos <= sideCards.length && !sideCards[minPos - 1].flipped) {
        const penaltyCard = sideCards[minPos - 1].card;
        sideCards[minPos - 1].flipped = true;
        positions[penaltyCard.suit] = Math.max(0, positions[penaltyCard.suit] - 1);
        const backHorse = HORSES.find(h => h.suit === penaltyCard.suit);
        playTone(230, 'sawtooth', 0.18);
        statusTxt += ` ⚠️ Strafkaart ${penaltyCard.txt}${penaltyCard.sym}: ${backHorse.label} 1 stap terug!`;
      }

      if (positions[card.suit] >= TRACK_LEN) {
        winnerHorse = movedHorse;
        playAlarmBellSound();
      } else {
        nextTurn();
      }
    } else {
      cardPeeking = false;
    }
    render();
  };

  function render() {
    const p = currentPlayer();
    const lanesHtml = HORSES.map(h => {
      let stepsHtml = '';
      for (let s = 0; s <= TRACK_LEN; s++) {
        const isHere = positions[h.suit] === s;
        const isFinish = (s === TRACK_LEN);
        stepsHtml += `
          <div class="horse-step" style="${isFinish ? 'background:rgba(254,228,64,0.16);border-radius:8px;border:1px solid rgba(254,228,64,0.4);' : ''}">
            ${isHere
              ? `<div style="display:flex;align-items:center;gap:2px;background:#ffffff;color:${h.suit === 'H' || h.suit === 'D' ? '#e11d48' : '#0f172a'};padding:2px 6px;border-radius:8px;font-family:'Fredoka',sans-serif;font-size:0.78rem;font-weight:700;border:2px solid ${h.color};box-shadow:0 3px 8px rgba(0,0,0,0.5);">🐎${h.sym}</div>`
              : (isFinish ? '🏁' : s)}
          </div>`;
      }
      return `<div class="horse-lane" style="background:${h.bg};border:1.5px solid ${h.color}55;">${stepsHtml}</div>`;
    }).join('');

    const topRightStackHtml = `
      <div onclick="tapTopRightDeck()" title="Tik op de stapel om kaart te trekken/bekijken" style="cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;">
        ${cardPeeking && lastCard
          ? `<div class="mini-card ${lastCard.color}" style="width:52px;height:74px;border:2px solid var(--neon-yellow);">${lastCard.txt}${lastCard.sym}</div>`
          : `<div class="mini-card back" style="width:52px;height:74px;border:2px solid var(--neon-cyan);">🃏</div>`
        }
        <span style="font-size:0.62rem;color:var(--neon-cyan);font-weight:800;">${cardPeeking ? 'Verberg' : 'Trek'} (${deck.length})</span>
      </div>
    `;

    const winnerModalHtml = winnerHorse ? `
      <div style="position:fixed;inset:18px;z-index:70;background:rgba(15,17,30,0.97);border:2px solid #fee440;border-radius:26px;padding:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,0.9);">
        <div style="font-size:4rem;">🏆🐎</div>
        <div style="font-size:0.8rem;font-weight:900;color:var(--neon-cyan);letter-spacing:1.2px;text-transform:uppercase;">WINNAAR VAN DE RACE</div>
        <div style="font-family:Fredoka,sans-serif;font-size:2.1rem;color:${winnerHorse.color};">${winnerHorse.label} (${winnerHorse.name})</div>
        <p style="font-size:0.88rem;color:#e2e8f0;">Wie op ${winnerHorse.label} heeft ingezet mag zijn slokken uitdelen!</p>
        <button class="primary-btn gold" style="margin-top:8px;max-width:260px;" onclick="initPaardenrace()">Opnieuw Spelen 🔄</button>
      </div>
    ` : '';

    document.getElementById('game-stage').innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <div class="turn-pill">
          <span>🏇</span>
          <span>Beurt: <strong style="color:var(--neon-yellow);">${p.avatar} ${p.name}</strong></span>
        </div>
        ${topRightStackHtml}
      </div>

      <div class="horse-track" style="flex:1;padding:6px;gap:5px;">
        ${lanesHtml}
      </div>

      <div class="vk-status-bar">${statusTxt}</div>
      ${winnerModalHtml}
    `;
  }

  render();
}

function initHogerLager() {
  let deck = createDeck52(false);
  let currentCard = deck.pop();
  let potSips = 1;
  let streak = 0;
  let lastInfo = 'Raad of de volgende kaart hoger of lager is (Aas = hoogst)!';

  function render() {
    const p = currentPlayer();
    document.getElementById('game-stage').innerHTML = `
      <div class="turn-pill">
        <span>${p.avatar}</span>
        <span>Beurt: <strong>${p.name}</strong></span>
        <span class="mode-tag drank">🍻 Pot: ${potSips} ${potSips === 1 ? 'slok' : 'slokken'}</span>
      </div>

      <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;">
        ${renderPlayingCardHtml(currentCard)}
        <div style="font-size:0.78rem;color:var(--neon-yellow);font-weight:800;">
          Reeks goed: ${streak}x • Nog ${deck.length} kaarten in het dek
        </div>
      </div>

      <div class="vk-status-bar">${lastInfo}</div>

      <div class="btn-row">
        <button class="primary-btn cyan" onclick="guessHogerLager('lower')">⬇️ LAGER dan ${currentCard.txt}</button>
        <button class="primary-btn" onclick="guessHogerLager('higher')">⬆️ HOGER dan ${currentCard.txt}</button>
      </div>
    `;
  }

  window.guessHogerLager = (dir) => {
    if (deck.length === 0) {
      deck = createDeck52(false);
      showToast('🔄 Nieuw dek geschud!');
    }
    const nextCard = deck.pop();
    const isCorrect = (dir === 'higher' && nextCard.val > currentCard.val) ||
                      (dir === 'lower' && nextCard.val < currentCard.val);

    const p = currentPlayer();
    if (isCorrect) {
      potSips++;
      streak++;
      playTone(740, 'triangle', 0.14);
      lastInfo = `✅ Goed! ${nextCard.txt}${nextCard.sym}! Pot groeit naar ${potSips} slokken — Geef door!`;
    } else {
      playExplosionSound();
      lastInfo = `💥 FOUT! Het was ${nextCard.txt}${nextCard.sym}! ${p.avatar} ${p.name} neemt ${potSips} ${potSips === 1 ? 'slok' : 'slokken'}!`;
      potSips = 1;
      streak = 0;
    }

    currentCard = nextCard;
    nextTurn();
    render();
  };

  render();
}

function initWeerwolven() {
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
            ${wPlayers.map(p => `${p.avatar} ${p.name}: <strong>${p.role}</strong>`).join(' • ')}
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
    const chosen = drawUnique('mex_dares', dares) || dares[Math.floor(Math.random() * dares.length)];
    return chosen.text;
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
      roundLoserOverlay = {
        loser,
        dareText: pickRandomDare(),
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
        <button class="preset-chip" style="border-color:#00e676;color:#00e676;" onclick="addPointsToCurrent(1);nextTurn();idx=(idx+1)%TRACKS_VAN_NU.length;revealed=false;render();">
          🏆 +1 Punt &amp; Volgende
        </button>
      </div>
    `;
  }

  window.histerTapCard = () => {
    playTone(680, 'triangle', 0.1);
    if (!revealed) {
      revealed = true;
      render();
    } else {
      idx = (idx + 1) % TRACKS_VAN_NU.length;
      revealed = false;
      nextTurn();
      render();
    }
  };

  render();
}

function initLingo() {
  const WORDS = ['FEEST', 'DRANK', 'TAART', 'BLOEM', 'SCHIP', 'WOLKJ', 'SPIEL', 'KLANK', 'VRIES', 'STAD', 'DROOM', 'GROEN', 'NACHT', 'LICHT', 'ZOMER'].filter(w => w.length === 5);
  const target = WORDS[Math.floor(Math.random() * WORDS.length)];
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
  for (let i = drawPile.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [drawPile[i], drawPile[j]] = [drawPile[j], drawPile[i]];
  }
  let discardPile = [];
  let currentSuit = null;
  let direction = 1;
  let pendingDraw = 0;
  let message = 'Speel een kaart met dezelfde kleur of waarde.';
  let winner = null;
  state.turnIndex = 0;
  hands.forEach(hand => { for (let i = 0; i < 7; i++) hand.push(drawPile.pop()); });
  const starterIdx = drawPile.findIndex(card => ![7, 8, 14].includes(card.val));
  if (starterIdx >= 0) [drawPile[starterIdx], drawPile[drawPile.length - 1]] = [drawPile[drawPile.length - 1], drawPile[starterIdx]];
  discardPile.push(drawPile.pop());
  currentSuit = discardPile[0].suit;

  const playerIndex = () => ((state.turnIndex % hands.length) + hands.length) % hands.length;
  const topCard = () => discardPile[discardPile.length - 1];
  const isPlayable = card => pendingDraw ? card.val === 7 : card.suit === currentSuit || card.val === topCard().val;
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
    const privateHandHtml = hostOwnsTurn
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
      ${winner ? `<div class="prompt-card" style="flex:0 0 auto;text-align:center;border-color:var(--neon-green);"><div class="prompt-text">🏆 ${winner} wint!</div><button class="primary-btn cyan" onclick="initPesten()">Nieuw potje</button></div>` : '<div style="text-align:center;font-size:.73rem;color:var(--text-muted);">7 = pak 2 · 8 = volgende speler overslaan · Aas = draairichting omkeren</div>'}
    `;
    if (window.roomEngine?.connected && window.roomSession?.isHost) {
      const privateWrites = state.players
        .map((player, playerIdx) => player.uid
          ? window.roomEngine.writePrivate(player.uid, { gameId: 'pesten', gameEpoch: window.roomEngine.gameEpoch, hand: hands[playerIdx], playable: hands[playerIdx].map(isPlayable), turnIndex: idx })
          : null)
        .filter(Boolean);
      Promise.all(privateWrites).then(() => {
        if (window.roomEngine?.connected && window.roomSession?.isHost && state.currentGameId === 'pesten') {
          return window.roomEngine.writeSessionChild('privateHandsVersion', `${window.roomEngine.gameEpoch}:${Date.now()}`);
        }
      }).catch(() => {});
    }
  }

  window.pestenDraw = () => {
    if (winner) return;
    const amount = pendingDraw || 1;
    drawCards(amount);
    pendingDraw = 0;
    message = `${state.players[playerIndex()].name} pakte ${amount} ${amount === 1 ? 'kaart' : 'kaarten'} en past.`;
    advance();
    render();
  };

  window.pestenPlay = cardIdx => {
    if (winner) return;
    const idx = playerIndex();
    const card = hands[idx][cardIdx];
    if (!card || !isPlayable(card)) return;
    hands[idx].splice(cardIdx, 1);
    discardPile.push(card);
    currentSuit = card.suit;
    if (card.val === 7) pendingDraw += 2;
    if (hands[idx].length === 0) {
      winner = `${state.players[idx].avatar} ${state.players[idx].name}`;
      message = 'Alle kaarten zijn gespeeld!';
      playAlarmBellSound();
      syncTurn();
      render();
      return;
    }
    if (card.val === 8) advance(2);
    else if (card.val === 14) { direction *= -1; advance(1); }
    else advance(1);
    message = card.val === 7 ? `+2 voor de volgende speler — stapelen mag met een 7.` : `${state.players[playerIndex()].name} is aan de beurt.`;
    render();
  };

  render();
}

function initTafelruzie() {
  if (!Array.isArray(state.players) || state.players.length < 2) {
    document.getElementById('game-stage').innerHTML = '<div class="prompt-card"><div class="prompt-text">Tafelruzie heeft minstens 2 spelers nodig.</div></div>';
    return;
  }
  const colors = [
    { id:'rood', label:'Rood', hex:'#ef4444' },
    { id:'blauw', label:'Blauw', hex:'#3b82f6' },
    { id:'geel', label:'Geel', hex:'#eab308' },
    { id:'zwart', label:'Zwart', hex:'#cbd5e1' }
  ];
  let nextId = 0;
  let bag = [];
  for (let copy=0; copy<2; copy++) for (const color of colors) for (let value=1; value<=13; value++) bag.push({id:nextId++, color:color.id, hex:color.hex, value});
  bag.push({id:nextId++, joker:true, hex:'#c084fc', value:0},{id:nextId++, joker:true, hex:'#c084fc', value:0});
  bag.sort(() => Math.random() - 0.5);
  const racks = state.players.map(() => bag.splice(0,14));
  const opened = state.players.map(() => false);
  let table = [];
  let selected = new Set();
  let message = 'Maak een reeks of groep van minimaal 3 tegels.';
  let winner = null;
  state.turnIndex = 0;
  const idx = () => ((state.turnIndex % racks.length) + racks.length) % racks.length;
  const points = tiles => tiles.reduce((sum,t)=>sum+(t.joker?30:t.value),0);
  const romanNumerals = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII'];
  const tileLabel = tile => tile.joker ? '★' : (romanNumerals[tile.value] || String(tile.value));
  function isValidSet(tiles) {
    if (tiles.length < 3) return false;
    const natural = tiles.filter(t=>!t.joker);
    const jokers = tiles.length-natural.length;
    if (jokers > 1) return false;
    const group = natural.length > 0 && natural.every(t=>t.value===natural[0].value) && new Set(natural.map(t=>t.color)).size===natural.length && tiles.length<=4;
    if (group) return true;
    if (natural.length < 2 || !natural.every(t=>t.color===natural[0].color)) return false;
    const values=natural.map(t=>t.value).sort((a,b)=>a-b);
    if (new Set(values).size!==values.length) return false;
    const gaps=values.slice(1).reduce((sum,v,i)=>sum+Math.max(0,v-values[i]-1),0);
    return gaps<=jokers && (values[values.length-1]-values[0]+1+jokers)>=tiles.length;
  }
  function syncTurn() {
    if (window.roomEngine?.connected && window.roomSession?.isHost) window.roomEngine.publishTurn();
    if (typeof enforceMyTurnOnStage==='function') enforceMyTurnOnStage();
  }
  function render() {
    const current=state.players[idx()];
    document.getElementById('game-stage').innerHTML=`
      <div class="turn-pill"><span>🀄</span><span>Aan de beurt: <strong>${current.avatar} ${current.name}</strong></span><span class="mode-tag punten">${racks[idx()].length} tegels</span></div>
      <section class="tafelruzie-board" aria-label="Tafelruzie speelbord">
        <div class="tafelruzie-board-heading">
          <span>🀄 Speelbord</span>
          <span>${table.reduce((n,set)=>n+set.length,0)} tegels op tafel</span>
        </div>
        <div class="tafelruzie-table">
          ${table.length ? table.map((set,setIdx)=>`<div class="tafelruzie-set" aria-label="Set ${setIdx+1}">${set.map(t=>`<span class="tafelruzie-tile" style="--tile-color:${t.hex};">${tileLabel(t)}</span>`).join('')}</div>`).join('') : '<div class="tafelruzie-empty"><span>✨</span><strong>De tafel is nog leeg</strong><small>Leg hier je eerste geldige reeks of groep neer.</small></div>'}
        </div>
      </section>
      <div class="tafelruzie-actions">
        <button class="primary-btn gold" data-tafelruzie-play="true" onclick="tafelruziePlay()" ${selected.size<3?'disabled':''}>Leg set neer</button>
        <button class="sub-btn" onclick="tafelruzieDraw()">Pak 1 tegel</button>
        <button class="sub-btn" onclick="tafelruzieClear()">Wis selectie</button>
      </div>
      <div class="tafelruzie-message" style="--message-color:${winner?'var(--neon-green)':'var(--neon-cyan)'};">${winner?`🏆 ${winner} wint Tafelruzie!`:message}</div>
      <section class="prompt-card tafelruzie-rack" aria-label="Jouw Tafelruzie-tegels">
        <div class="tafelruzie-board-heading">
          <span>🧩 Jouw rek</span>
          <span>${racks[idx()].length} tegels</span>
        </div>
        <div class="tafelruzie-hand" data-room-private>
          ${racks[idx()].map((t,i)=>`<button type="button" data-tafelruzie-id="${t.id}" aria-label="Tegel ${tileLabel(t)}${selected.has(t.id)?', geselecteerd':''}" class="tafelruzie-tile tafelruzie-hand-tile ${selected.has(t.id)?'selected':''}" onclick="tafelruzieToggleTile(${i})" style="--tile-color:${t.hex};">${tileLabel(t)}</button>`).join('')}
        </div>
        <div class="tafelruzie-legend">${colors.map(c=>`<span style="--tile-color:${c.hex};"><i></i>${c.label}</span>`).join('')}<span class="joker-legend">★ Joker</span></div>
      </section>
    `;
    if (window.roomEngine?.connected && window.roomSession?.isHost) {
      state.players.forEach((player, playerIdx) => {
        if (player.uid) window.roomEngine.writePrivate(player.uid, { gameId: 'rumikub', gameEpoch: window.roomEngine.gameEpoch, rack: racks[playerIdx], selectedIds: playerIdx === idx() ? [...selected] : [] }).catch(() => {});
      });
    }
  }
  window.tafelruzieToggleTile = tileIdx => {
    if (winner) return;
    const tile=racks[idx()][tileIdx];
    if (!tile) return;
    if (selected.has(tile.id)) selected.delete(tile.id); else selected.add(tile.id);
    render();
  };
  window.tafelruzieRoomPlay = tileIds => {
    selected.clear();
    const wanted = new Set((tileIds || []).map(String));
    racks[idx()].forEach(tile => { if (wanted.has(String(tile.id))) selected.add(tile.id); });
    window.tafelruziePlay();
  };
  window.tafelruzieClear = () => { selected.clear(); render(); };
  window.tafelruzieDraw = () => {
    if (winner) return;
    if (!bag.length) { message='De trekstapel is leeg. Probeer een geldige set te leggen.'; render(); return; }
    racks[idx()].push(bag.pop());
    selected.clear();
    message=`${currentPlayer().name} pakte een tegel en past.`;
    nextTurn();
    render();
  };
  window.tafelruziePlay = () => {
    if (winner || selected.size<3) return;
    const hand=racks[idx()];
    const chosen=hand.filter(t=>selected.has(t.id));
    if (!isValidSet(chosen)) { message='Deze combinatie is geen geldige groep of reeks van minimaal 3 tegels.'; render(); return; }
    if (!opened[idx()] && points(chosen)<30) { message='Je eerste set moet samen minimaal 30 punten waard zijn.'; render(); return; }
    table.push(chosen);
    const removeIds=new Set(chosen.map(t=>t.id));
    racks[idx()]=hand.filter(t=>!removeIds.has(t.id));
    opened[idx()]=true;
    selected.clear();
    if (!racks[idx()].length) { winner=`${state.players[idx()].avatar} ${state.players[idx()].name}`; message='Alle tegels zijn neergelegd!'; playAlarmBellSound(); syncTurn(); render(); return; }
    message=`Mooie set! ${state.players[idx()].name} is klaar.`;
    nextTurn();
    render();
  };
  render();
}

