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
  let rot = 0, letter = '?', spinning = false;
  const pool = DATA_POOLS.pimpampetCats || ['Land of Stad', 'Beroep', 'Dier'];
  let cat = drawUnique('pimpampetCats', pool) || pool[0];
  function render() {
    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card" style="gap:14px;">
        <div class="prompt-category">CATEGORIE: ${cat}</div>
        <div class="wheel-stage" onclick="spinPpp()" style="width:230px;height:230px;cursor:pointer;">
          <div class="wheel-pointer">▼</div>
          <div id="ppp-disc" class="wheel-disc" style="transform:rotate(${rot}deg);">
            <div id="ppp-letter-box" class="wheel-letter-center" style="transform:rotate(${-rot}deg);">${letter}</div>
          </div>
        </div>
        <div style="font-size:0.78rem;color:var(--neon-cyan);font-weight:800;">👆 Tik op het rad om een letter te draaien</div>
      </div>
      <button class="primary-btn cyan" onclick="cat=drawUnique('pimpampetCats',DATA_POOLS.pimpampetCats)||'Dier';renderPimpampet();">VERANDER CATEGORIE 🔄</button>
    `;
  }
  window.spinPpp = () => {
    if (spinning) return;
    spinning = true;
    const letters = 'ABCDEFGHIJKLMNOPRSTUVWZ'.split('');
    letter = letters[Math.floor(Math.random() * letters.length)];
    rot += 1080;
    playAlarmBellSound();
    spinning = false;
    nextTurn();
    render();
  };
  render();
}

function renderTruthOrDare() {
  let activeChoice = null, currentCard = null;
  window.chooseTodType = (t) => {
    activeChoice = t;
    const sub = DATA_POOLS.truthOrDare.filter(x => x.type === t);
    currentCard = sub[Math.floor(Math.random() * sub.length)] || { type: t, text: 'Doe 10 squats!' };
    render();
  };
  function render() {
    const p = currentPlayer();
    if (!activeChoice) {
      document.getElementById('game-stage').innerHTML = `
        ${headerPillHtml()}
        <div class="prompt-card" style="gap:16px;">
          <div style="font-size:3rem;">🎭</div>
          <div class="prompt-text">${p.avatar} ${p.name}, kies Truth of Dare!</div>
          <div class="btn-row">
            <button class="primary-btn cyan" onclick="chooseTodType('TRUTH')">🤔 TRUTH</button>
            <button class="primary-btn" onclick="chooseTodType('DARE')">🔥 DARE</button>
          </div>
        </div>`;
      return;
    }
    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card"><div class="prompt-category">${activeChoice}</div><div class="prompt-text">${currentCard.text}</div></div>
      <div class="btn-row">
        <button class="sub-btn" onclick="nextTurn();renderTruthOrDare();">Overslaan</button>
        <button class="primary-btn green" onclick="addPointsToCurrent(1);nextTurn();renderTruthOrDare();">Voltooid ✅</button>
      </div>`;
  }
  render();
}

function renderVraagMaarRaak() {
  const cats = state.vmrSelectedCats.length ? state.vmrSelectedCats : ['grappigeVragen'];
  const cid = cats[Math.floor(Math.random() * cats.length)];
  const meta = VMR_CATEGORIES.find(c => c.id === cid) || VMR_CATEGORIES[0];
  const pool = VMR_POOL[cid] || ['Wat is je leukste herinnering?'];
  const text = drawUnique('vmr_' + cid, pool) || pool[Math.floor(Math.random() * pool.length)];
  document.getElementById('game-stage').innerHTML = `
    ${headerPillHtml()}
    <div class="prompt-card" onclick="nextTurn();renderVraagMaarRaak();" style="cursor:pointer;">
      <div class="prompt-category" style="color:${meta.color};">${meta.emoji} ${meta.name}</div>
      <div class="prompt-text">${text}</div>
      <div style="font-size:0.75rem;color:var(--neon-cyan);margin-top:10px;">👆 Tik op kaart voor volgende</div>
    </div>
    ${pointActionButtonHtml()}
  `;
}

function renderPromptDeck(poolKey, label, color) {
  const pool = DATA_POOLS[poolKey] || ['Een koe melken'];
  const text = drawUnique(poolKey, pool) || pool[0];
  document.getElementById('game-stage').innerHTML = `
    ${headerPillHtml()}
    <div class="prompt-card"><div class="prompt-category" style="color:${color};">${label}</div><div class="prompt-text">${text}</div></div>
    <div class="btn-row">${pointActionButtonHtml()}<button class="primary-btn cyan" onclick="nextTurn();renderPromptDeck('${poolKey}','${label}','${color}');">Volgende →</button></div>`;
}

function renderWieBenIk() {
  const name = drawUnique('wieBenIk', DATA_POOLS.wieBenIk) || 'Batman';
  document.getElementById('game-stage').innerHTML = `
    ${headerPillHtml()}
    <div class="prompt-card" style="background:linear-gradient(145deg,#00f5d4,#0284c7);color:#09090f;">
      <div class="prompt-category" style="color:#09090f;">HOUD OP JE VOORHOOFD</div>
      <div class="prompt-text" style="color:#09090f;font-size:2.2rem;">${name}</div>
    </div>
    <div class="btn-row">${pointActionButtonHtml()}<button class="primary-btn cyan" onclick="nextTurn();renderWieBenIk();">Volgende →</button></div>`;
}

window.selectVerbodenDiff = (diff) => {
  state.verbodenDiff = diff;
  document.getElementById('vw-diff-normaal')?.classList.toggle('selected', diff === 'normaal');
  document.getElementById('vw-diff-extreem')?.classList.toggle('selected', diff === 'extreem');
};

function renderVerbodenWoord() {
  const pool = state.verbodenDiff === 'extreem' ? DATA_POOLS.verbodenExtreem : DATA_POOLS.verbodenNormaal;
  const item = pool[Math.floor(Math.random() * pool.length)];
  document.getElementById('game-stage').innerHTML = `
    ${headerPillHtml()}
    <div class="prompt-card" style="gap:10px;">
      <div class="prompt-category">VERBODEN WOORD</div>
      <div class="prompt-text" style="color:var(--neon-yellow);font-size:2rem;">${item.word}</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;">
        ${item.forbidden.map(f => `<span class="player-chip" style="border-color:var(--neon-pink);color:#ff85b8;">🚫 ${f}</span>`).join('')}
      </div>
    </div>
    <button class="primary-btn green" onclick="nextTurn();renderVerbodenWoord();">GERADEN! DOOR →</button>`;
}

function renderThirtySeconds() {
  const words = DATA_POOLS.thirtySeconds[Math.floor(Math.random() * DATA_POOLS.thirtySeconds.length)];
  const checked = [false, false, false, false, false];
  window.toggle30 = (i) => { checked[i] = !checked[i]; render(); };
  function render() {
    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card" style="justify-content:flex-start;">
        <div class="thirty-list">${words.map((w, i) => `<div class="thirty-item ${checked[i] ? 'checked' : ''}" onclick="toggle30(${i})"><span>${w}</span><span>${checked[i] ? '✅' : '⬜'}</span></div>`).join('')}</div>
      </div>
      <button class="primary-btn green" onclick="addPointsToCurrent(${checked.filter(Boolean).length});nextTurn();renderThirtySeconds();">AFRONDEN (${checked.filter(Boolean).length})</button>`;
  }
  render();
}

window.selectBooimitVariant = (v) => {
  state.booimitVariant = v;
  document.getElementById('bi-var-snel')?.classList.toggle('selected', v === 'snelOpnoemen');
  document.getElementById('bi-var-wie')?.classList.toggle('selected', v === 'wieZouHetSnelst');
};

function renderBooimit() {
  const pool = state.booimitVariant === 'wieZouHetSnelst' ? DATA_POOLS.booimitWieSnelst : DATA_POOLS.booimit;
  const txt = pool[Math.floor(Math.random() * pool.length)];
  document.getElementById('game-stage').innerHTML = `
    ${headerPillHtml()}
    <div class="prompt-card" onclick="nextTurn();renderBooimit();" style="cursor:pointer;">
      <div class="prompt-category" style="color:var(--neon-orange);">💣 BOOIMIT</div>
      <div class="prompt-text" style="font-size:2rem;color:var(--neon-yellow);">${txt}</div>
      <div style="font-size:0.78rem;color:var(--neon-cyan);margin-top:8px;">👆 Tik om door te geven</div>
    </div>`;
}

function renderRaadjeSetup() {
  const catGrid = document.getElementById('raadje-cat-grid');
  const slotsWrap = document.getElementById('raadje-slots-inputs');
  if (!catGrid || !slotsWrap) return;
  catGrid.innerHTML = RAADJE_CATEGORIES.map(c => `<div class="vmr-cat-chip ${state.raadjeCatId === c.id ? 'active' : ''}" onclick="selectRaadjeCat('${c.id}')"><span>${c.emoji}</span><span>${c.name}</span></div>`).join('');
  slotsWrap.innerHTML = state.raadjeCustomSlots.map((val, idx) => `<input class="text-input" style="padding:8px 10px;font-size:0.8rem;" value="${val}" oninput="state.raadjeCustomSlots[${idx}]=this.value" />`).join('');
}
window.selectRaadjeCat = (catId) => {
  state.raadjeCatId = catId;
  const f = RAADJE_CATEGORIES.find(c => c.id === catId);
  if (f) state.raadjeCustomSlots = [...f.slots];
  renderRaadjeSetup();
};

function renderRaadjeDraai() {
  const slots = state.raadjeCustomSlots;
  let result = 'Tik om te draaien!';
  window.spinDareWheel = () => { result = slots[Math.floor(Math.random() * slots.length)]; playAlarmBellSound(); render(); };
  function render() {
    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card" onclick="spinDareWheel()" style="cursor:pointer;">
        <div style="font-size:3.5rem;">🎡</div>
        <div class="prompt-text" style="color:var(--neon-yellow);">${result}</div>
      </div>
      <button class="primary-btn cyan" onclick="spinDareWheel()">DRAAI HET RAD 🎡</button>`;
  }
  render();
}

function renderGalgje() {
  const word = DATA_POOLS.galgje[Math.floor(Math.random() * DATA_POOLS.galgje.length)];
  const guessed = new Set();
  let wrong = 0;
  window.guessHangman = (l) => {
    if (guessed.has(l)) return;
    guessed.add(l);
    if (!word.includes(l)) wrong++;
    render();
  };
  function render() {
    const won = word.split('').every(ch => guessed.has(ch));
    const lost = wrong >= 6;
    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card">
        <div class="prompt-category">FOUTEN: ${wrong}/6</div>
        <div class="hangman-word">${word.split('').map(ch => `<div class="letter-slot">${guessed.has(ch) || lost ? ch : ''}</div>`).join('')}</div>
      </div>
      ${won || lost ? `<button class="primary-btn cyan" onclick="nextTurn();renderGalgje();">Volgend Woord →</button>` :
      `<div class="qwerty-grid">${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(l => `<button class="key-btn" onclick="guessHangman('${l}')">${l}</button>`).join('')}</div>`}`;
  }
  render();
}

function renderKettingreactie() {
  const item = DATA_POOLS.kettingPrompts[Math.floor(Math.random() * DATA_POOLS.kettingPrompts.length)];
  document.getElementById('game-stage').innerHTML = `
    ${headerPillHtml()}
    <div class="prompt-card" onclick="nextTurn();renderKettingreactie();" style="cursor:pointer;">
      <div class="prompt-category">${item.kind}</div>
      <div class="prompt-text" style="font-size:2.4rem;color:var(--neon-yellow);">${item.value}</div>
    </div>`;
}

function renderWeetjes300() {
  const fact = WEETJES_300[Math.floor(Math.random() * WEETJES_300.length)];
  document.getElementById('game-stage').innerHTML = `
    <div class="prompt-card" onclick="renderWeetjes300()" style="cursor:pointer;">
      <div class="prompt-category">💡 WIST JE DAT...</div>
      <div class="prompt-text" style="font-size:1.3rem;">${fact}</div>
    </div>`;
}

function initKingsen() {
  const cards = ['2 • Jij', '3 • Ik', '4 • Floor', '5 • Mannen', '6 • Vrouwen', '7 • Heaven', '8 • Mate', '9 • Rijmen', '10 • Categorie', 'Boer • Regel', 'Vrouw • Vragen', "Koning • King's Cup", 'Aas • Waterval'];
  let cur = 'Tik om een kaart te trekken!';
  document.getElementById('game-stage').innerHTML = `
    ${headerPillHtml()}
    <div id="kingsen-box" class="prompt-card" onclick="document.getElementById('kingsen-txt').textContent='${cards[0]}';nextTurn();" style="cursor:pointer;">
      <div id="kingsen-txt" class="prompt-text">${cur}</div>
    </div>`;
  document.getElementById('kingsen-box').onclick = () => {
    document.getElementById('kingsen-txt').textContent = cards[Math.floor(Math.random() * cards.length)];
    nextTurn();
  };
}

function initBussen() {
  document.getElementById('game-stage').innerHTML = `${headerPillHtml()}<div class="prompt-card"><div class="prompt-text">🚌 De Bus In! Raad Rood/Zwart, Hoger/Lager, Binnen/Buiten & Symbool.</div></div><button class="primary-btn cyan" onclick="nextTurn();initBussen();">Volgende Kaart →</button>`;
}
function initPaardenrace() {
  document.getElementById('game-stage').innerHTML = `${headerPillHtml()}<div class="prompt-card"><div class="prompt-text">🏇 Paardenrace! Zet in op ♥ ♦ ♠ ♣.</div></div><button class="primary-btn green" onclick="nextTurn();initPaardenrace();">Trek Kaart →</button>`;
}
function initHogerLager() {
  let num = Math.floor(Math.random() * 13) + 1;
  window.hlGuess = (dir) => {
    const nxt = Math.floor(Math.random() * 13) + 1;
    const ok = (dir === 'h' && nxt >= num) || (dir === 'l' && nxt <= num);
    showToast(ok ? `✅ Goed! Het was ${nxt}` : `❌ Fout! Het was ${nxt}`);
    num = nxt; nextTurn(); render();
  };
  function render() {
    document.getElementById('game-stage').innerHTML = `${headerPillHtml()}<div class="prompt-card"><div class="prompt-text" style="font-size:3rem;">${num}</div></div><div class="btn-row"><button class="primary-btn cyan" onclick="hlGuess('l')">⬇️ LAGER</button><button class="primary-btn" onclick="hlGuess('h')">⬆️ HOGER</button></div>`;
  }
  render();
}
function initWeerwolven() {
  const roles = ['Weerwolf', 'Ziener', 'Heks', 'Burger'];
  let i = 0, show = false;
  window.wwStep = () => { if (!show) show = true; else { show = false; i = (i + 1) % state.players.length; } render(); };
  function render() {
    const p = state.players[i];
    document.getElementById('game-stage').innerHTML = `<div class="prompt-card" onclick="wwStep()" style="cursor:pointer;"><div class="prompt-text">${p.avatar} ${p.name}: ${show ? roles[i % roles.length] : 'Tik om rol te zien'}</div></div>`;
  }
  render();
}
function initMexen() {
  let d1 = 2, d2 = 1;
  window.rollMex = () => { d1 = Math.floor(Math.random() * 6) + 1; d2 = Math.floor(Math.random() * 6) + 1; render(); };
  function render() {
    document.getElementById('game-stage').innerHTML = `${headerPillHtml()}<div class="prompt-card" onclick="rollMex()" style="cursor:pointer;"><div class="prompt-text" style="font-size:3rem;">🎲 ${Math.max(d1,d2)}${Math.min(d1,d2)}</div></div><button class="primary-btn cyan" onclick="nextTurn();render();">Vastzetten →</button>`;
  }
  render();
}
function initHister() { renderWeetjes300(); }
function initLingo() { renderGalgje(); }
function initYahtzee() { initMexen(); }
function initMemory() {
  const syms = ['🍕','🍻','🎉','🔥','👑','💎','🍕','🍻','🎉','🔥','👑','💎'].sort(() => Math.random() - 0.5);
  const open = Array(12).fill(false);
  window.flipMem = (i) => { open[i] = !open[i]; render(); };
  function render() {
    document.getElementById('game-stage').innerHTML = `${headerPillHtml()}<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;flex:1;">${syms.map((s, i) => `<button class="sub-btn" style="font-size:1.6rem;" onclick="flipMem(${i})">${open[i] ? s : '❓'}</button>`).join('')}</div>`;
  }
  render();
}
function initImpostor() {
  const imp = Math.floor(Math.random() * state.players.length);
  let idx = 0, rev = false;
  window.impTap = () => { if (!rev) rev = true; else { rev = false; idx = (idx + 1) % state.players.length; } render(); };
  function render() {
    const p = state.players[idx];
    document.getElementById('game-stage').innerHTML = `<div class="prompt-card" onclick="impTap()" style="cursor:pointer;"><div class="prompt-text">${p.avatar} ${p.name}: ${rev ? (idx === imp ? 'IMPOSTOR!' : 'STRANDFEEST') : 'Tik om te kijken'}</div></div>`;
  }
  render();
}
