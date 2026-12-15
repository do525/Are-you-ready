/* =========================
   js/games-board.js
   Bord- & behendigheidsspellen
   ========================= */
function initGanzenbord() {
  const positions = state.players.map(() => 0);
  window.rollGoose = () => {
    const idx = state.turnIndex % state.players.length;
    const roll = Math.floor(Math.random() * 6) + 1;
    positions[idx] = Math.min(48, positions[idx] + roll);
    playTone(620, 'triangle', 0.12);
    showToast(`🎲 ${state.players[idx].name} gooide ${roll} (vak ${positions[idx]}/48)`);
    nextTurn();
    render();
  };
  function render() {
    document.getElementById('game-stage').innerHTML = `
      ${headerPillHtml()}
      <div class="prompt-card" onclick="rollGoose()" style="cursor:pointer;gap:10px;">
        <div style="font-size:3rem;">🪿</div>
        ${state.players.map((p, i) => `<div style="font-weight:800;">${p.avatar} ${p.name}: vak <strong>${positions[i]}</strong> / 48</div>`).join('')}
        <div style="font-size:0.78rem;color:var(--neon-cyan);margin-top:8px;">👆 Tik om de dobbelsteen te rollen</div>
      </div>`;
  }
  render();
}

function initTriviant() {
  const q = DATA_POOLS.triviant[Math.floor(Math.random() * DATA_POOLS.triviant.length)];
  document.getElementById('game-stage').innerHTML = `
    ${headerPillHtml()}
    <div class="prompt-card" style="gap:10px;">
      <div class="prompt-category" style="color:${q.color};">${q.icon} ${q.cat}</div>
      <div class="prompt-text" style="font-size:1.2rem;">${q.q}</div>
      ${q.opts.map((o, i) => `<button class="triv-option-btn" onclick="showToast(${i === q.ans}?'✅ Goed!':'❌ Fout!');nextTurn();initTriviant();">${o}</button>`).join('')}
    </div>`;
}

function initVierkant() { initHogerLager(); }
function initMensErgerJeNiet() { initGanzenbord(); }
function initKrokodil() {
  let bad = Math.floor(Math.random() * 10);
  const pressed = Array(10).fill(false);
  window.pressTooth = (i) => {
    if (pressed[i]) return;
    pressed[i] = true;
    if (i === bad) { playExplosionSound(); showToast(`💥 HAP! ${currentPlayer().name} verliest!`); initKrokodil(); return; }
    playTone(720, 'sine', 0.08); nextTurn(); render();
  };
  function render() {
    document.getElementById('game-stage').innerHTML = `${headerPillHtml()}<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;flex:1;align-content:center;">${pressed.map((p, i) => `<button class="sub-btn" style="height:64px;font-size:1.5rem;opacity:${p ? 0.25 : 1};" onclick="pressTooth(${i})">🦷</button>`).join('')}</div>`;
  }
  render();
}
function initKopOfMunt() {
  let res = 'Tik om de munt op te gooien!';
  window.flipCoin = () => { res = Math.random() < 0.5 ? '👑 KOP!' : '⚡ MUNT!'; playAlarmBellSound(); render(); };
  function render() {
    document.getElementById('game-stage').innerHTML = `${headerPillHtml()}<div class="prompt-card" onclick="flipCoin()" style="cursor:pointer;"><div style="font-size:4rem;">🪙</div><div class="prompt-text">${res}</div></div>`;
  }
  render();
}
function renderChess() {
  document.getElementById('game-stage').innerHTML = `${headerPillHtml()}<div class="prompt-card"><div style="font-size:3.5rem;">♞</div><div class="prompt-text">Schaakbord klaar!</div></div><button class="primary-btn cyan" onclick="nextTurn();">Volgende Zet →</button>`;
}
function initVierOpEenRij() {
  const cells = Array(42).fill(0);
  let cur = 1;
  window.dropC4 = (i) => { if (cells[i]) return; cells[i] = cur; cur = cur === 1 ? 2 : 1; render(); };
  function render() {
    document.getElementById('game-stage').innerHTML = `<div class="c4-board">${cells.map((v, i) => `<div class="c4-cell ${v === 1 ? 'p1' : v === 2 ? 'p2' : ''}" onclick="dropC4(${i})"></div>`).join('')}</div>`;
  }
  render();
}
function initBoterKaasEieren() {
  const cells = Array(9).fill('');
  let turn = 'X';
  window.playTtt = (i) => { if (cells[i]) return; cells[i] = turn; turn = turn === 'X' ? 'O' : 'X'; render(); };
  function render() {
    document.getElementById('game-stage').innerHTML = `<div class="ttt-board">${cells.map((v, i) => `<div class="ttt-cell" onclick="playTtt(${i})">${v}</div>`).join('')}</div>`;
  }
  render();
}
function initAirhockey() {
  document.getElementById('game-stage').innerHTML = `${headerPillHtml()}<div class="prompt-card"><div style="font-size:3.5rem;">🏒</div><div class="prompt-text">Airhockey 1 vs 1</div></div>`;
}
function renderFruitNinja() {
  let score = 0;
  document.getElementById('game-stage').innerHTML = `<div class="prompt-card" onclick="this.querySelector('.prompt-text').textContent='Score: '+(++window._fnS)" style="cursor:pointer;"><div style="font-size:3.5rem;">💎⭐🎈</div><div class="prompt-text">Score: 0</div></div>`;
  window._fnS = score;
}
