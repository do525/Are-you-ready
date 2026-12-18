/* =========================
   js/games-board.js
   Bord- & behendigheidsspellen
   ========================= */
function pointActionButtonHtml() {
  const p = currentPlayer();
  return state.mode === 'punten'
    ? `<button class="primary-btn green" onclick="addPointsToCurrent(1);nextTurn();startCurrentGame();">🏆 +1 Punt voor ${p.name}</button>`
    : `<button class="primary-btn" onclick="addPointsToCurrent(2);nextTurn();startCurrentGame();">🍻 Deel 2 Slokken Uit</button>`;
}

/* =========================
   8. GANZENBORD SLANG-BORD (EXACT ZOALS DE SCREENSHOT)
   ========================= */

function applyGooseBoardThemeToStage() {
  const v = (typeof state !== 'undefined' && typeof state.gooseBoardVariant === 'number') ? state.gooseBoardVariant : 0;
  const labels = ['Bord 1: Party Slang 🪿', 'Bord 2: Spicy & Durf 🌶️', 'Bord 3: Turbo Chaos ⚡', 'Bord 4: Kampioensbord 🏆'];
  const colors = ['#00e676', '#ff2a85', '#fee440', '#38bdf8'];
  const hint = document.querySelector('#game-stage .goose-hint');
  if (hint && !hint.dataset.gbTagged) {
    hint.dataset.gbTagged = '1';
    const tag = document.createElement('span');
    tag.style.cssText = `margin-left:8px;padding:2px 8px;border-radius:999px;font-size:0.7rem;font-weight:900;background:rgba(255,255,255,0.08);color:${colors[v]};border:1px solid ${colors[v]};`;
    tag.textContent = labels[v];
    hint.appendChild(tag);
  }
}
function initGanzenbord() {
  let gbBoardType = state.ganzenbordType || (state.mode === 'drank' ? 'normaalDrank' : 'normaalKlassiek');
  let boardChosenThisGame = true;

  const BOARD_OPTIONS = [
    { id: 'normaalKlassiek', title: '🪿 Normaal Bord van Issues', desc: 'Klassiek speelbord: ganzen (+4), brug, herberg, put, doolhof, gevangenis & terug naar start' },
    { id: 'normaalDrank', title: '🍻 Drankmodus Bord van Issues', desc: 'Feestbord met slokken, proost, speler links/rechts & drinkbuddies' },
    { id: 'slokken4', title: '🥃 Alleen Slokken (1-4) + 2 Buddies', desc: 'Alleen 1, 2, 3 of 4 slokken en 2 Drinkbuddy-vakjes' },
    { id: 'alleenVragen', title: '❓ Alleen Vragen (Vraag Maar Raak)', desc: 'Alle vakjes bevatten vragen uit Vraag Maar Raak!' }
  ];

  function buildSequence(bType) {
    const baseCoords = [
      [0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[0,7],[0,8],
      [1,8],
      [2,8],[2,7],[2,6],[2,5],[2,4],[2,3],[2,2],[2,1],[2,0],
      [3,0],
      [4,0],[4,1],[4,2],[4,3],[4,4],[4,5],[4,6],[4,7],[4,8],
      [5,8],
      [6,8],[6,7],[6,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],
      [7,0],
      [8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,6],[8,7],[8,8]
    ];

    if (bType === 'normaalKlassiek') {
      // Klassiek ganzenbord op 49 vakjes (index 0 t/m 48):
      // Ganzen op 4, 8, 13, 17, 22, 26, 31, 35, 40, 44
      // Brug op 5 (-> 11), Herberg op 14 (1 beurt overslaan), Put op 24 (wachten),
      // Doolhof op 33 (-> terug naar 25), Gevangenis op 41 (2 beurten overslaan), Dood/Start op 45 (-> terug naar 0)
      const gooseSet = new Set([4, 8, 13, 17, 22, 26, 31, 35, 40, 44]);
      return baseCoords.map(([r, c], i) => {
        if (i === 0) return { r, c, type: 'start' };
        if (i === baseCoords.length - 1) return { r, c, type: 'finish' };
        if (i === 5) return { r, c, type: 'bridge' };
        if (i === 14) return { r, c, type: 'inn' };
        if (i === 24) return { r, c, type: 'well' };
        if (i === 33) return { r, c, type: 'maze' };
        if (i === 41) return { r, c, type: 'classicPrison' };
        if (i === 45) return { r, c, type: 'death' };
        if (gooseSet.has(i)) return { r, c, type: 'goose' };
        return { r, c, type: 'step', num: i };
      });
    }

    if (bType === 'slokken4') {
      const sipPool = ['sip1', 'sip2', 'sip3', 'sip4'];
      return baseCoords.map(([r, c], i) => {
        if (i === 0) return { r, c, type: 'start' };
        if (i === baseCoords.length - 1) return { r, c, type: 'finish' };
        if (i === 12 || i === 33) return { r, c, type: 'buddy' };
        return { r, c, type: sipPool[i % sipPool.length] };
      });
    }

    if (bType === 'alleenVragen') {
      return baseCoords.map(([r, c], i) => {
        if (i === 0) return { r, c, type: 'start' };
        if (i === baseCoords.length - 1) return { r, c, type: 'finish' };
        return { r, c, type: 'vmrQuestion' };
      });
    }

    return [
      { r: 0, c: 0, type: 'start' },
      { r: 0, c: 1, type: 'sips2' },
      { r: 0, c: 2, type: 'left' },
      { r: 0, c: 3, type: 'right' },
      { r: 0, c: 4, type: 'proost' },
      { r: 0, c: 5, type: 'spicy' },
      { r: 0, c: 6, type: 'buddy' },
      { r: 0, c: 7, type: 'sips2' },
      { r: 0, c: 8, type: 'raadje' },
      { r: 1, c: 8, type: 'left' },
      { r: 2, c: 8, type: 'right' },
      { r: 2, c: 7, type: 'spicy' },
      { r: 2, c: 6, type: 'buddy' },
      { r: 2, c: 5, type: 'prison' },
      { r: 2, c: 4, type: 'sips2' },
      { r: 2, c: 3, type: 'left' },
      { r: 2, c: 2, type: 'right' },
      { r: 2, c: 1, type: 'raadje' },
      { r: 2, c: 0, type: 'buddy' },
      { r: 3, c: 0, type: 'sips2' },
      { r: 4, c: 0, type: 'left' },
      { r: 4, c: 1, type: 'spicy' },
      { r: 4, c: 2, type: 'right' },
      { r: 4, c: 3, type: 'sips2' },
      { r: 4, c: 4, type: 'raadje' },
      { r: 4, c: 5, type: 'buddy' },
      { r: 4, c: 6, type: 'prison' },
      { r: 4, c: 7, type: 'sips2' },
      { r: 4, c: 8, type: 'left' },
      { r: 5, c: 8, type: 'right' },
      { r: 6, c: 8, type: 'spicy' },
      { r: 6, c: 7, type: 'raadje' },
      { r: 6, c: 6, type: 'buddy' },
      { r: 6, c: 5, type: 'sips2' },
      { r: 6, c: 4, type: 'left' },
      { r: 6, c: 3, type: 'right' },
      { r: 6, c: 2, type: 'proost' },
      { r: 6, c: 1, type: 'buddy' },
      { r: 6, c: 0, type: 'sips2' },
      { r: 7, c: 0, type: 'spicy' },
      { r: 8, c: 0, type: 'left' },
      { r: 8, c: 1, type: 'right' },
      { r: 8, c: 2, type: 'raadje' },
      { r: 8, c: 3, type: 'sips2' },
      { r: 8, c: 4, type: 'buddy' },
      { r: 8, c: 5, type: 'raadje' },
      { r: 8, c: 6, type: 'sips2' },
      { r: 8, c: 7, type: 'left' },
      { r: 8, c: 8, type: 'finish' }
    ];
  }

  const TILE_TYPES = {
    start:         { bg: '#5aa81c', fg: '#0a0f05', icon: '🏁', label: 'START' },
    step:          { bg: '#1e293b', fg: '#e2e8f0', icon: '🐾', label: 'VAK' },
    goose:         { bg: '#38bdf8', fg: '#04131c', icon: '🪿', label: 'GANS +4' },
    bridge:        { bg: '#0ea5e9', fg: '#ffffff', icon: '🌉', label: 'BRUG → 12' },
    inn:           { bg: '#f59e0b', fg: '#140c00', icon: '🏨', label: 'HERBERG' },
    well:          { bg: '#6366f1', fg: '#ffffff', icon: '🕳️', label: 'DE PUT' },
    maze:          { bg: '#a855f7', fg: '#ffffff', icon: '🌀', label: 'DOOLHOF' },
    classicPrison: { bg: '#ef4444', fg: '#ffffff', icon: '⛓️', label: 'GEVANGENIS' },
    death:         { bg: '#111827', fg: '#f87171', icon: '💀', label: 'TERUG START' },
    sips2:         { bg: '#ffdf2b', fg: '#141102', icon: '🍻', label: '2 SLOKKEN' },
    sip1:          { bg: '#fde047', fg: '#141102', icon: '🍺', label: '1 SLOK' },
    sip2:          { bg: '#facc15', fg: '#141102', icon: '🍻', label: '2 SLOKKEN' },
    sip3:          { bg: '#fb923c', fg: '#140800', icon: '🥃', label: '3 SLOKKEN' },
    sip4:          { bg: '#f87171', fg: '#ffffff', icon: '🔥', label: '4 SLOKKEN' },
    vmrQuestion:   { bg: '#38bdf8', fg: '#04131c', icon: '❓', label: 'VRAAG' },
    left:          { bg: '#2ee8b6', fg: '#041c15', icon: '⬅️', label: 'SPELER LINKS' },
    right:         { bg: '#ff8a2b', fg: '#1c0a00', icon: '➡️', label: 'SPELER RECHTS' },
    proost:        { bg: '#f87171', fg: '#ffffff', icon: '🥂', label: 'PROOST' },
    spicy:         { bg: '#ef2348', fg: '#ffffff', icon: '🌶️', label: 'SPICY VRAAG' },
    buddy:         { bg: '#c084fc', fg: '#130524', icon: '👯', label: 'DRINKBUDDY' },
    raadje:        { bg: '#d884fc', fg: '#130524', icon: '🎡', label: 'RAADJE DRAAI' },
    prison:        { bg: '#fb7185', fg: '#ffffff', icon: '⛓️', label: 'GEVANGENIS' },
    finish:        { bg: '#22c55e', fg: '#031a0b', icon: '👑', label: 'FINISH' }
  };

  let BOARD_SEQ = buildSequence(gbBoardType || 'normaalKlassiek');
  let LAST_IDX = BOARD_SEQ.length - 1;
  const gPlayers = state.players.map(p => ({ name: p.name, avatar: p.avatar, pos: 0, skipTurns: 0, inWell: false }));
  const chosenBuddyMap = {};
  state.buddies = [];
  let gTurn = 0;
  let isRolling = false;
  state.turnIndex = 0;

  function escapeGooseHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }

  function setGooseRoomPreview(html) {
    if (!window.roomEngine?.connected || !window.roomSession?.isHost) return;
    const stage = document.getElementById('game-stage');
    if (!stage) return;
    stage.querySelector('#goose-room-tile-preview')?.remove();
    const preview = document.createElement('div');
    preview.id = 'goose-room-tile-preview';
    preview.className = 'goose-room-tile-preview';
    preview.innerHTML = html;
    stage.append(preview);
  }

  function drawFromVmr() {
    const cats = Object.keys(VMR_POOL).filter(id => hasUnusedQuestion('gb_vmr_' + id, VMR_POOL[id]));
    if (!cats.length) return null;
    const cid = cats[Math.floor(Math.random() * cats.length)];
    return drawUnique('gb_vmr_' + cid, VMR_POOL[cid]);
  }

  function syncBuddiesArray() {
    state.buddies = Object.entries(chosenBuddyMap).map(([chooserIdx, targetIdx]) => {
      const c = gPlayers[Number(chooserIdx)];
      const t = gPlayers[Number(targetIdx)];
      return { p1: `${c.avatar} ${c.name}`, p2: `${t.avatar} ${t.name}` };
    });
  }

  function updateBuddiesModal() {
    syncBuddiesArray();
    const list = document.getElementById('buddies-list');
    if (state.buddies.length === 0) {
      list.innerHTML = `<div style="color:var(--text-muted);text-align:center;padding:12px;">Nog geen drinkbuddies gekoppeld!</div>`;
    } else {
      list.innerHTML = state.buddies.map(b => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:rgba(192,132,252,0.14);border:1px solid rgba(192,132,252,0.4);border-radius:14px;">
          <span><strong>${b.p1}</strong> koos</span>
          <span style="color:#c084fc;font-weight:900;">👯</span>
          <span><strong>${b.p2}</strong></span>
        </div>
      `).join('');
    }
  }

  const buddyBtnEl = document.getElementById('buddy-btn');
  if (buddyBtnEl) {
    buddyBtnEl.onclick = () => {
      updateBuddiesModal();
      document.getElementById('buddies-modal').classList.add('open');
    };
  }

  window.pickGooseBoardVariant = (bId) => {
    gbBoardType = bId;
    state.ganzenbordType = bId;
    boardChosenThisGame = true;
    BOARD_SEQ = buildSequence(gbBoardType);
    LAST_IDX = BOARD_SEQ.length - 1;
    gPlayers.forEach(pl => { pl.pos = 0; pl.skipTurns = 0; pl.inWell = false; });
    gTurn = 0;
    state.turnIndex = 0;
    if (window.roomEngine?.connected && window.roomSession?.isHost) window.roomEngine.publishTurn().catch(() => {});
    const bBtn = document.getElementById('buddy-btn');
    if (bBtn) {
      bBtn.style.display = (bId === 'normaalDrank' || bId === 'slokken4') ? 'inline-flex' : 'none';
    }
    playTone(680, 'triangle', 0.12);
    render();
  };

  window.openGooseBoardPicker = () => {
    boardChosenThisGame = false;
    render();
  };

  function render() {
    const bBtn = document.getElementById('buddy-btn');
    if (bBtn) {
      bBtn.style.display = (boardChosenThisGame && (gbBoardType === 'normaalDrank' || gbBoardType === 'slokken4')) ? 'inline-flex' : 'none';
    }

    if (!boardChosenThisGame) {
      document.getElementById('game-stage').innerHTML = `
        <div class="turn-pill"><span>🪿</span><span><strong>Kies Bord van Issues-variant (4 borden)</strong></span></div>
        <div style="display:flex;flex-direction:column;gap:10px;flex:1;justify-content:center;">
          ${BOARD_OPTIONS.map(opt => `
            <button onclick="pickGooseBoardVariant('${opt.id}')" style="text-align:left;padding:14px 16px;border-radius:18px;background:rgba(255,255,255,0.06);border:1.5px solid rgba(0,245,212,0.35);color:#fff;cursor:pointer;">
              <div style="font-family:'Fredoka',sans-serif;font-size:1.08rem;color:var(--neon-yellow);">${opt.title}</div>
              <div style="font-size:0.78rem;color:#cbd5e1;margin-top:2px;">${opt.desc}</div>
            </button>
          `).join('')}
        </div>
      `;
      return;
    }

    const cur = gPlayers[gTurn];
    let gridHtml = '';
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const idx = BOARD_SEQ.findIndex(item => item.r === r && item.c === c);
        if (idx === -1) {
          gridHtml += `<div></div>`;
          continue;
        }
        const cell = BOARD_SEQ[idx];
        const meta = TILE_TYPES[cell.type] || TILE_TYPES.step;
        const labelTxt = cell.type === 'step' ? `${idx}` : meta.label;
        const here = gPlayers.filter(pl => pl.pos === idx);
        const isCurHere = cur.pos === idx;

        gridHtml += `
          <div class="goose-tile ${isCurHere ? 'active-target' : ''}" style="background:${meta.bg};color:${meta.fg};">
            <div class="goose-tile-icon">${meta.icon}</div>
            <div class="goose-tile-label">${labelTxt}</div>
            ${here.length > 0 ? `
              <div class="goose-pawns-cluster">
                ${here.map(pl => `<span class="goose-pawn">${pl.avatar}</span>`).join('')}
              </div>
            ` : ''}
          </div>
        `;
      }
    }

    const activeBoardOpt = BOARD_OPTIONS.find(o => o.id === gbBoardType) || BOARD_OPTIONS[0];
    document.getElementById('game-stage').innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
        <div class="turn-pill">
          <span>${cur.avatar}</span>
          <span>Beurt: <strong style="color:var(--neon-yellow);">${cur.name}</strong></span>
          <span style="font-size:0.72rem;color:var(--neon-cyan);font-weight:800;">${activeBoardOpt.title}</span>
        </div>
        <button class="preset-chip" onclick="openGooseBoardPicker()">4 Borden 🔄</button>
      </div>

      <div class="goose-hint">
        <span>🎲</span>
        <span>Tik ergens op het bord om de dobbelsteen te rollen!</span>
      </div>

      <div class="goose-board-frame" onclick="rollGooseBoard()">
        <div class="goose-snake-grid">${gridHtml}</div>
      </div>
    `;
  }

  function showTileModal(player, type) {
    const modal = document.getElementById('goose-action-modal');
    const iconEl = document.getElementById('goose-modal-icon');
    const titleEl = document.getElementById('goose-modal-title');
    const textEl = document.getElementById('goose-modal-text');
    const extraEl = document.getElementById('goose-modal-extra');
    const okBtn = document.getElementById('goose-modal-ok-btn');
    let roomPreviewHtml = '';
    let returnTwoSpaces = false;
    extraEl.innerHTML = '';
    okBtn.disabled = false;
    okBtn.style.display = '';

    const leftPlayer = gPlayers[(gTurn - 1 + gPlayers.length) % gPlayers.length];
    const rightPlayer = gPlayers[(gTurn + 1) % gPlayers.length];

    if (type === 'finish') {
      playAlarmBellSound();
      iconEl.textContent = '👑🎉';
      titleEl.textContent = `${player.name.toUpperCase()} WINT!`;
      textEl.textContent = `${player.avatar} ${player.name} heeft als eerste vak 48 (FINISH) bereikt!`;
      okBtn.textContent = 'Nieuw potje Bord van Issues 🔄';
      okBtn.onclick = () => {
        modal.classList.remove('open');
        initGanzenbord();
      };
      modal.classList.add('open');
      return;
    }

    if (type === 'step') {
      advanceGooseTurn();
      return;
    }

    if (type === 'goose') {
      iconEl.textContent = '🪿';
      titleEl.textContent = 'GANS! +4 VAKJES';
      textEl.textContent = `${player.avatar} ${player.name} komt op een gans en loopt 4 vakjes extra vooruit!`;
      okBtn.textContent = 'Loop 4 vakjes vooruit →';
      okBtn.onclick = () => {
        modal.classList.remove('open');
        player.pos = Math.min(LAST_IDX, player.pos + 4);
        render();
        const nextType = BOARD_SEQ[player.pos].type;
        if (nextType === 'goose') {
          player.pos = Math.min(LAST_IDX, player.pos + 4);
          render();
          advanceGooseTurn();
        } else {
          showTileModal(player, nextType);
        }
      };
      modal.classList.add('open');
      return;
    }

    if (type === 'bridge') {
      iconEl.textContent = '🌉';
      titleEl.textContent = 'DE BRUG!';
      textEl.textContent = `${player.avatar} ${player.name} steekt de brug over en springt direct naar vak 12!`;
      okBtn.textContent = 'Oversteken naar vak 12 →';
      okBtn.onclick = () => {
        modal.classList.remove('open');
        player.pos = 12;
        render();
        advanceGooseTurn();
      };
      modal.classList.add('open');
      return;
    }

    if (type === 'inn') {
      player.skipTurns = 1;
      iconEl.textContent = '🏨';
      titleEl.textContent = 'DE HERBERG';
      textEl.textContent = `${player.avatar} ${player.name} rust even uit in de herberg en slaat 1 beurt over.`;
    } else if (type === 'well') {
      gPlayers.forEach(pl => { pl.inWell = false; });
      player.inWell = true;
      iconEl.textContent = '🕳️';
      titleEl.textContent = 'IN DE PUT!';
      textEl.textContent = `${player.avatar} ${player.name} is in de put gevallen en wacht tot een andere speler erin valt (of max. 2 beurten)!`;
      player.skipTurns = 2;
    } else if (type === 'maze') {
      iconEl.textContent = '🌀';
      titleEl.textContent = 'HET DOOLHOF!';
      textEl.textContent = `${player.avatar} ${player.name} verdwaalt in het doolhof en gaat terug naar vak 25!`;
      okBtn.textContent = 'Terug naar vak 25 →';
      okBtn.onclick = () => {
        modal.classList.remove('open');
        player.pos = 25;
        render();
        advanceGooseTurn();
      };
      modal.classList.add('open');
      return;
    } else if (type === 'classicPrison') {
      player.skipTurns = 2;
      iconEl.textContent = '⛓️';
      titleEl.textContent = 'GEVANGENIS!';
      textEl.textContent = `${player.avatar} ${player.name} belandt in de gevangenis en slaat 2 beurten over!`;
    } else if (type === 'death') {
      iconEl.textContent = '💀';
      titleEl.textContent = 'TERUG NAAR START!';
      textEl.textContent = `${player.avatar} ${player.name} komt op het doodshoofd en moet helemaal terug naar START!`;
      okBtn.textContent = 'Terug naar START →';
      okBtn.onclick = () => {
        modal.classList.remove('open');
        player.pos = 0;
        render();
        advanceGooseTurn();
      };
      modal.classList.add('open');
      return;
    } else if (type.startsWith('sip')) {
      const nSips = Number(type.replace('sip', '')) || 2;
      iconEl.textContent = '🍻';
      titleEl.textContent = `${nSips} ${nSips === 1 ? 'SLOK' : 'SLOKKEN'}!`;
      returnTwoSpaces = nSips === 2;
      textEl.textContent = `${player.avatar} ${player.name} neemt ${nSips} ${nSips === 1 ? 'slok' : 'slokken'}!${returnTwoSpaces ? ' Daarna ga je 2 vakjes terug.' : ''}`;
    } else if (type === 'vmrQuestion') {
      const question = drawFromVmr();
      if (!question) return endQuestionGame();
      iconEl.textContent = '❓';
      titleEl.textContent = 'VRAAG MAAR RAAK!';
      textEl.textContent = `${player.avatar} ${player.name} trekt een vraagkaart:`;
      extraEl.innerHTML = '<div class="goose-question-card"><span>💬 Vraag Maar Raak</span><strong id="goose-question-content"></strong></div>';
      document.getElementById('goose-question-content').textContent = question;
      roomPreviewHtml = `<div class="goose-question-card"><span>💬 Vraag Maar Raak</span><strong>${escapeGooseHtml(question)}</strong></div>`;
    } else if (type === 'sips2') {
      iconEl.textContent = '🍻';
      titleEl.textContent = '2 SLOKKEN UITDELEN!';
      textEl.textContent = `${player.avatar} ${player.name}, kies iemand aan tafel die 2 slokken moet nemen!`;
    } else if (type === 'left') {
      iconEl.textContent = '⬅️';
      titleEl.textContent = 'SPELER LINKS!';
      textEl.textContent = `De speler links van ${player.name} (${leftPlayer.avatar} ${leftPlayer.name}) neemt 2 slokken!`;
    } else if (type === 'right') {
      iconEl.textContent = '➡️';
      titleEl.textContent = 'SPELER RECHTS!';
      textEl.textContent = `De speler rechts van ${player.name} (${rightPlayer.avatar} ${rightPlayer.name}) neemt 2 slokken!`;
    } else if (type === 'proost') {
      iconEl.textContent = '🥂';
      titleEl.textContent = 'PROOST!';
      textEl.textContent = 'Iedereen heft zijn glas, zegt PROOST en neemt tegelijk een slok!';
    } else if (type === 'spicy') {
      const q = drawUnique('vmr_spicy', VMR_POOL.spicy);
      if (!q) return endQuestionGame();
      iconEl.textContent = '🌶️';
      titleEl.textContent = 'SPICY VRAAG!';
      textEl.textContent = `${player.avatar} ${player.name} trekt een spicy vraag:`;
      extraEl.innerHTML = '<div class="goose-question-card spicy"><span>🌶️ Spicy vraag</span><strong id="goose-question-content"></strong></div>';
      document.getElementById('goose-question-content').textContent = q;
      roomPreviewHtml = `<div class="goose-question-card spicy"><span>🌶️ Spicy vraag</span><strong>${escapeGooseHtml(q)}</strong></div>`;
    } else if (type === 'raadje') {
      const slots = Array.from({ length: 8 }, (_, i) => {
        const value = state.raadjeCustomSlots?.[i];
        return value && String(value).trim() ? String(value).trim() : `Optie ${i + 1}`;
      });
      const wheelColors = ['#ff2a85', '#00f5d4', '#fee440', '#9d4edd', '#00e676', '#ff6b35', '#38bdf8', '#f472b6'];
      const escapeWheelText = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
      const wheelSlices = slots.map((slot, i) => {
        const a1 = (i / 8) * Math.PI * 2 - Math.PI / 2 - Math.PI / 8;
        const a2 = a1 + Math.PI / 4;
        const x1 = 120 + Math.cos(a1) * 112, y1 = 120 + Math.sin(a1) * 112;
        const x2 = 120 + Math.cos(a2) * 112, y2 = 120 + Math.sin(a2) * 112;
        const mid = (a1 + a2) / 2;
        const tx = 120 + Math.cos(mid) * 69, ty = 120 + Math.sin(mid) * 69;
        let angle = mid * 180 / Math.PI;
        if (angle > 90 && angle < 270) angle += 180;
        const label = escapeWheelText(slot.length > 16 ? slot.slice(0, 15) + '…' : slot);
        const dark = ['#00f5d4', '#fee440', '#00e676', '#38bdf8', '#f472b6'].includes(wheelColors[i]);
        return `<path d="M120 120 L${x1.toFixed(1)} ${y1.toFixed(1)} A112 112 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${wheelColors[i]}" stroke="#09090f" stroke-width="2.5"/><text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="${dark ? '#09090f' : '#fff'}" font-family="Nunito" font-size="8" font-weight="900" transform="rotate(${angle.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})">${label}</text>`;
      }).join('');
      iconEl.textContent = '🎡';
      titleEl.textContent = 'RAADJE DRAAI!';
      textEl.textContent = `${player.avatar} ${player.name} is op het radje-vakje. Draai aan het rad:`;
      extraEl.innerHTML = `
        <div class="goose-wheel-modal">
          <div class="goose-wheel-pointer">▼</div>
          <div id="goose-wheel-disc" class="goose-wheel-disc">
            <svg viewBox="0 0 240 240" aria-label="Radje Draai"><circle cx="120" cy="120" r="116" fill="#09090f"/>${wheelSlices}<circle cx="120" cy="120" r="24" fill="#09090f" stroke="#fff" stroke-width="3"/><text x="120" y="126" text-anchor="middle" font-size="16">🎡</text></svg>
          </div>
        </div>
        <button id="goose-wheel-spin-btn" type="button" class="primary-btn" style="background:linear-gradient(90deg,#ff2a85,#9d4edd);margin:8px auto;" onclick="window.spinGooseBoardWheel()">🎡 Draai het rad</button>
        <div id="goose-wheel-result" class="goose-wheel-result">De opdracht verschijnt hier na het draaien.</div>
      `;
      roomPreviewHtml = `<div class="goose-room-wheel-card"><div><strong>🎡 Raadje Draai</strong><span id="goose-room-wheel-result">Draai het rad om de opdracht te zien.</span></div><button id="goose-room-wheel-spin-btn" type="button" onclick="window.spinGooseBoardWheel()">🎡 Draai</button></div>`;
      okBtn.disabled = true;
      okBtn.textContent = 'Draai eerst het rad';
      let wheelSpinning = false;
      let wheelRotation = 0;
      window.spinGooseBoardWheel = () => {
        if (wheelSpinning) return;
        wheelSpinning = true;
        const spinBtn = document.getElementById('goose-wheel-spin-btn');
        const disc = document.getElementById('goose-wheel-disc');
        const resultEl = document.getElementById('goose-wheel-result');
        const chosen = Math.floor(Math.random() * slots.length);
        const current = ((wheelRotation % 360) + 360) % 360;
        const target = (360 - chosen * 45 + 360 - current) % 360;
        wheelRotation += 360 * 6 + target;
        if (spinBtn) { spinBtn.disabled = true; spinBtn.textContent = '🎡 Het rad draait…'; }
        if (resultEl) resultEl.textContent = 'Even kijken waar het rad stopt…';
        const roomResultEl = document.getElementById('goose-room-wheel-result');
        const roomSpinBtn = document.getElementById('goose-room-wheel-spin-btn');
        if (roomResultEl) roomResultEl.textContent = '🎡 Het rad draait…';
        if (roomSpinBtn) { roomSpinBtn.disabled = true; roomSpinBtn.textContent = 'Draait…'; }
        if (disc) {
          disc.style.transition = 'transform 3s cubic-bezier(.12,.8,.2,1)';
          disc.style.transform = `rotate(${wheelRotation}deg)`;
        }
        window.setTimeout(() => {
          wheelSpinning = false;
          if (spinBtn) { spinBtn.disabled = false; spinBtn.textContent = '🔄 Nog een keer draaien'; }
          if (resultEl) resultEl.textContent = `${player.avatar} ${player.name}: ${slots[chosen]}`;
          if (roomResultEl) roomResultEl.textContent = `${player.avatar} ${player.name}: ${slots[chosen]}`;
          if (roomSpinBtn) { roomSpinBtn.disabled = false; roomSpinBtn.textContent = '🔄 Nog een keer'; }
          okBtn.disabled = false;
          okBtn.textContent = 'Opdracht gedaan — verder →';
        }, 3050);
      };
    } else if (type === 'prison') {
      player.skipTurns = 3;
      iconEl.textContent = '⛓️';
      titleEl.textContent = 'DRANK GEVANGENIS!';
      textEl.textContent = `${player.avatar} ${player.name} zit in de gevangenis! Sla 3 beurten over én drink mee met iedereen, OF drink een gelijke hoeveelheid drank op om hem direct over te slaan!`;
      extraEl.innerHTML = `
        <button class="preset-chip" style="border-color:var(--neon-green);color:var(--neon-green);padding:8px 14px;" onclick="freeFromGoosePrison(${gTurn})">
          🍻 Gelijke drank opgedronken — Direct vrij!
        </button>
      `;
    } else if (type === 'buddy') {
      const existingTargetIdx = chosenBuddyMap[gTurn];
      const existingBuddy = existingTargetIdx !== undefined ? gPlayers[existingTargetIdx] : null;
      iconEl.textContent = '👯';
      titleEl.textContent = existingBuddy ? 'DRINKBUDDY WISSELEN!' : 'DRINKBUDDY KIEZEN!';
      textEl.textContent = existingBuddy
        ? `${player.avatar} ${player.name} heeft al ${existingBuddy.avatar} ${existingBuddy.name} als buddy. Je mag maximaal 1 buddy hebben — kies hieronder of je wilt wisselen!`
        : `${player.avatar} ${player.name}, kies jouw 1 drinkbuddy! Elke keer dat jij drinkt, drinkt je buddy mee.`;
      const others = gPlayers.map((pl, idx) => ({ pl, idx })).filter(item => item.idx !== gTurn);
      extraEl.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
        ${others.map(o => `
          <button class="preset-chip" style="border-color:#c084fc;padding:8px 14px;${existingTargetIdx === o.idx ? 'background:rgba(192,132,252,0.28);' : ''}" onclick="pickGooseBuddy(${gTurn}, ${o.idx})">
            ${o.pl.avatar} ${o.pl.name} ${existingTargetIdx === o.idx ? '(huidig)' : ''}
          </button>
        `).join('')}
      </div>`;
    } else {
      iconEl.textContent = '🎲';
      titleEl.textContent = 'VOLGENDE BEURT';
      textEl.textContent = `${player.avatar} ${player.name} staat veilig!`;
    }

    if (type !== 'raadje') okBtn.textContent = returnTwoSpaces ? '2 vakjes terug — verder →' : 'Verder spelen →';

    okBtn.onclick = () => {
      modal.classList.remove('open');
      if (returnTwoSpaces) {
        player.pos = Math.max(0, player.pos - 2);
        render();
      }
      advanceGooseTurn();
    };
    modal.classList.add('open');
  }

  window.freeFromGoosePrison = (pIdx) => {
    gPlayers[pIdx].skipTurns = 0;
    showToast(`🍻 ${gPlayers[pIdx].name} heeft gelijke drank gedronken en is direct vrij!`);
    document.getElementById('goose-action-modal').classList.remove('open');
    advanceGooseTurn();
  };

  window.pickGooseBuddy = (chooserIdx, targetIdx) => {
    chosenBuddyMap[chooserIdx] = targetIdx;
    syncBuddiesArray();
    const c = gPlayers[chooserIdx];
    const t = gPlayers[targetIdx];
    showToast(`👯 ${c.avatar} ${c.name} koos ${t.avatar} ${t.name} als drinkbuddy!`);
    document.getElementById('goose-action-modal').classList.remove('open');
    advanceGooseTurn();
  };

  function advanceGooseTurn() {
    for (let i = 0; i < gPlayers.length; i++) {
      gTurn = (gTurn + 1) % gPlayers.length;
      if (gPlayers[gTurn].skipTurns > 0) {
        gPlayers[gTurn].skipTurns--;
        const rem = gPlayers[gTurn].skipTurns;
        showToast(`⏸️ ${gPlayers[gTurn].name} slaat deze beurt over (nog ${rem} over)!`);
      } else {
        gPlayers[gTurn].inWell = false;
        break;
      }
    }
    state.turnIndex = gTurn;
    render();
    if (window.roomEngine?.connected && window.roomSession?.isHost) window.roomEngine.publishTurn().catch(() => {});
  }

  window.rollGooseBoard = () => {
    if (isRolling) return;
    isRolling = true;
    const cur = gPlayers[gTurn];
    const roll = Math.floor(Math.random() * 6) + 1;
    playTone(620, 'triangle', 0.14);

    const overlay = document.getElementById('goose-dice-overlay');
    const diceFaces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
    document.getElementById('goose-dice-val').textContent = diceFaces[roll - 1];
    document.getElementById('goose-dice-sub').textContent = `${cur.avatar} ${cur.name} gooide ${roll}!`;
    overlay.classList.add('show');

    let stepsLeft = roll;
    let dir = 1;

    const stepInterval = setInterval(() => {
      cur.pos += dir;
      if (cur.pos >= LAST_IDX) {
        cur.pos = LAST_IDX;
        if (stepsLeft > 1) dir = -1;
      }
      playTone(540 + cur.pos * 6, 'sine', 0.05, 0.08);
      render();
      stepsLeft--;

      if (stepsLeft <= 0) {
        clearInterval(stepInterval);
        setTimeout(() => {
          overlay.classList.remove('show');
          isRolling = false;
          const landedType = BOARD_SEQ[cur.pos].type;
          showTileModal(cur, landedType);
        }, 380);
      }
    }, 170);
    activeTimers.push(stepInterval);
  };

  render();
}

/* =========================
   9. OVERIGE GAMES (PIMPAMPET, TRUTH OR DARE, ETC.)
   ========================= */
function initTriviant() {
  // 6 categorieën in exacte kleuren van het wielbord op de screenshot
  // 0: Blauw (boven), 1: Roze (rechtsboven), 2: Geel (rechtsonder), 3: Bruin/Oranje-bruin (onder), 4: Groen (linksonder), 5: Oranje (linksboven)
  const CATS = [
    { name: 'Aardrijkskunde', color: '#0ea5e9', icon: '🌍' },
    { name: 'Entertainment', color: '#ec4899', icon: '🎬' },
    { name: 'Geschiedenis', color: '#eab308', icon: '🏛️' },
    { name: 'Kunst & Smaak', color: '#b45309', icon: '🍷' },
    { name: 'Natuur & Wetenschap', color: '#10b981', icon: '🧬' },
    { name: 'Sport & Spel', color: '#f97316', icon: '⚽' }
  ];

  // Graaf van het echte Triviant-wielbord:
  // 'center' in het midden -> 6 spaken van elk 3 vakjes (spoke_s_0, spoke_s_1, spoke_s_2) -> 6 hoofdkwartieren (hq_0..hq_5)
  // Buitenring: tussen elk hoofdkwartier zitten 5 vakjes (waarvan het middelste, i=2, een 'Opnieuw gooien' 🎲 vakje is!) -> 36 ringvakjes totaal
  const nodes = {};
  const adj = {};

  function addNode(id, x, y, type, catIdx, isHq = false) {
    nodes[id] = { id, x, y, type, catIdx, isHq };
    adj[id] = [];
  }

  function linkNodes(a, b) {
    if (!adj[a].includes(b)) adj[a].push(b);
    if (!adj[b].includes(a)) adj[b].push(a);
  }

  const CX = 160, CY = 160;
  const RING_R = 136;
  const SPOKE_RADII = [46, 76, 106];

  addNode('center', CX, CY, 'center', -1, false);

  // 6 spaken en 6 hoofdkwartieren
  for (let s = 0; s < 6; s++) {
    const ang = (s / 6) * Math.PI * 2 - Math.PI / 2;
    let prevId = 'center';
    for (let step = 0; step < 3; step++) {
      const r = SPOKE_RADII[step];
      const sid = `spoke_${s}_${step}`;
      const catIdx = (s + step + 2) % 6;
      addNode(sid, CX + Math.cos(ang) * r, CY + Math.sin(ang) * r, 'cat', catIdx, false);
      linkNodes(prevId, sid);
      prevId = sid;
    }
    const hqId = `hq_${s}`;
    addNode(hqId, CX + Math.cos(ang) * RING_R, CY + Math.sin(ang) * RING_R, 'hq', s, true);
    linkNodes(prevId, hqId);
  }

  // Buitenring: 6 segmenten van elk 5 tussenvakjes tussen hq_s en hq_{(s+1)%6}
  for (let s = 0; s < 6; s++) {
    const startAng = (s / 6) * Math.PI * 2 - Math.PI / 2;
    const endAng = ((s + 1) / 6) * Math.PI * 2 - Math.PI / 2;
    let prevId = `hq_${s}`;
    for (let k = 1; k <= 5; k++) {
      const frac = k / 6;
      const startX = CX + Math.cos(startAng) * RING_R;
      const startY = CY + Math.sin(startAng) * RING_R;
      const endX = CX + Math.cos(endAng) * RING_R;
      const endY = CY + Math.sin(endAng) * RING_R;
      const rid = `ring_${s}_${k}`;
      const isRollAgain = (k === 3); // Het middelste vakje op elke zijde geeft een extra worp.
      const catIdx = (s + k) % 6;
      addNode(rid, startX + (endX - startX) * frac, startY + (endY - startY) * frac, isRollAgain ? 'roll' : 'cat', catIdx, false);
      linkNodes(prevId, rid);
      prevId = rid;
    }
    linkNodes(prevId, `hq_${(s + 1) % 6}`);
  }

  // BFS om alle exact bereikbare vakjes op afstand `steps` zonder terugkeren te vinden
  function getReachableNodes(startId, steps) {
    const results = new Set();
    function dfs(curId, prevId, rem) {
      if (rem === 0) {
        results.add(curId);
        return;
      }
      for (const nxt of adj[curId]) {
        if (nxt !== prevId) {
          dfs(nxt, curId, rem - 1);
        }
      }
    }
    dfs(startId, null, steps);
    return Array.from(results);
  }

  const tPlayers = state.players.map(p => ({
    name: p.name,
    avatar: p.avatar,
    pos: 'center',
    wedges: [false, false, false, false, false, false]
  }));

  let tTurn = 0;
  state.turnIndex = 0;
  let diceVal = null;
  let validTargets = [];
  let activeQ = null;
  let answeredIdx = null;
  let statusMsg = `${tPlayers[0].avatar} ${tPlayers[0].name} begint in het midden! Gooi de dobbelsteen.`;

  function miniPieSvg(wedges) {
    let slices = '';
    for (let i = 0; i < 6; i++) {
      const a1 = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const a2 = ((i + 1) / 6) * Math.PI * 2 - Math.PI / 2;
      const x1 = 16 + Math.cos(a1) * 14;
      const y1 = 16 + Math.sin(a1) * 14;
      const x2 = 16 + Math.cos(a2) * 14;
      const y2 = 16 + Math.sin(a2) * 14;
      const fill = wedges[i] ? CATS[i].color : '#1b1d2e';
      slices += `<path d="M16 16 L${x1.toFixed(1)} ${y1.toFixed(1)} A14 14 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${fill}" stroke="#334155" stroke-width="1"/>`;
    }
    return `<svg viewBox="0 0 32 32" style="width:24px;height:24px;flex-shrink:0;">${slices}</svg>`;
  }

  function renderBoard() {
    const cur = tPlayers[tTurn];
    const wedgeCount = cur.wedges.filter(Boolean).length;
    const modeBadge = state.mode === 'punten' ? '🏆 PUNTEN' : '🍻 DRANK';

    // Spelerskaarten bovenaan (tot 4 naast elkaar, of horizontaal scrollbaar bij >4 spelers)
    const playerCardsHtml = `
      <div style="display:grid;grid-template-columns:repeat(${Math.min(tPlayers.length, 4)}, 1fr);gap:6px;flex-shrink:0;">
        ${tPlayers.map((pl, idx) => {
          const isActive = idx === tTurn;
          const cnt = pl.wedges.filter(Boolean).length;
          return `
            <div style="background:${isActive ? 'rgba(250,204,21,0.1)' : 'rgba(20,22,34,0.9)'};border:1.5px solid ${isActive ? '#facc15' : 'rgba(255,255,255,0.1)'};border-radius:14px;padding:6px 5px;text-align:center;">
              <div style="font-size:0.72rem;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:3px;">
                ${pl.avatar} ${pl.name}
              </div>
              <div style="display:flex;align-items:center;justify-content:center;gap:4px;">
                ${miniPieSvg(pl.wedges)}
                <span style="font-family:'Fredoka',sans-serif;font-size:0.82rem;color:#facc15;">${cnt}/6</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    // Hersenspinsels gebruikt nu een zeshoekige route met dezelfde 6 takken en spelregels.
    const hexPoints = Array.from({ length: 6 }, (_, i) => {
      const ang = (i / 6) * Math.PI * 2 - Math.PI / 2;
      return `${(CX + Math.cos(ang) * RING_R).toFixed(1)},${(CY + Math.sin(ang) * RING_R).toFixed(1)}`;
    }).join(' ');
    const innerHexPoints = Array.from({ length: 6 }, (_, i) => {
      const ang = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const r = RING_R - 14;
      return `${(CX + Math.cos(ang) * r).toFixed(1)},${(CY + Math.sin(ang) * r).toFixed(1)}`;
    }).join(' ');
    let svgInner = `
      <polygon points="${hexPoints}" fill="none" stroke="#070c17" stroke-width="34" stroke-linejoin="round"/>
      <polygon points="${hexPoints}" fill="none" stroke="#183446" stroke-width="27" stroke-linejoin="round"/>
      <polygon points="${hexPoints}" fill="none" stroke="#3b6478" stroke-width="2" stroke-linejoin="round" opacity=".8"/>
      <polygon points="${innerHexPoints}" fill="none" stroke="#28485b" stroke-width="1.2" stroke-dasharray="3 5" stroke-linejoin="round" opacity=".8"/>
    `;

    // 6 Spaken-lijnen vanuit het midden naar de 6 hoofdkwartieren
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2 - Math.PI / 2;
      const x2 = CX + Math.cos(ang) * RING_R;
      const y2 = CY + Math.sin(ang) * RING_R;
      svgInner += `<line x1="${CX}" y1="${CY}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#262b40" stroke-width="16" stroke-linecap="round"/>`;
    }

    // Alle vakjes tekenen (spaken, ring en hoofdkwartieren)
    Object.values(nodes).forEach(nd => {
      if (nd.id === 'center') return;
      const isTarget = validTargets.includes(nd.id);
      const r = nd.isHq ? 10.5 : 8.2;
      const fill = nd.type === 'roll' ? '#e2e8f0' : CATS[nd.catIdx].color;
      const stroke = isTarget ? '#ffffff' : '#0b0d17';
      const strokeW = isTarget ? 3 : 1.5;
      const marker = nd.isHq
        ? `<path d="M${nd.x.toFixed(1)} ${(nd.y-r).toFixed(1)} L${(nd.x+r*.86).toFixed(1)} ${(nd.y-r*.5).toFixed(1)} L${(nd.x+r*.86).toFixed(1)} ${(nd.y+r*.5).toFixed(1)} L${nd.x.toFixed(1)} ${(nd.y+r).toFixed(1)} L${(nd.x-r*.86).toFixed(1)} ${(nd.y+r*.5).toFixed(1)} L${(nd.x-r*.86).toFixed(1)} ${(nd.y-r*.5).toFixed(1)} Z" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}"/>
             <text x="${nd.x.toFixed(1)}" y="${(nd.y+3.4).toFixed(1)}" text-anchor="middle" fill="#09090f" font-size="9" font-weight="900">★</text>`
        : `<circle cx="${nd.x.toFixed(1)}" cy="${nd.y.toFixed(1)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}"/>`;

      svgInner += `
        <g onclick="event.stopPropagation();selectTrivSpace('${nd.id}')" style="cursor:${isTarget ? 'pointer' : 'default'};">
          ${isTarget ? `<circle cx="${nd.x.toFixed(1)}" cy="${nd.y.toFixed(1)}" r="${r + 4.3}" fill="none" stroke="#ffffff" stroke-width="1.8" opacity="0.9"/>` : ''}
          ${marker}
          ${nd.type === 'roll' ? `<text x="${nd.x.toFixed(1)}" y="${(nd.y+3.4).toFixed(1)}" text-anchor="middle" font-size="9">🎲</text>` : ''}
        </g>
      `;
    });

    // Midden-hub (eindvak met gouden ring en taartpunt-verdeling)
    const centerTarget = validTargets.includes('center');
    svgInner += `
      <g onclick="event.stopPropagation();selectTrivSpace('center')" style="cursor:${centerTarget ? 'pointer' : 'default'};">
        <circle cx="${CX}" cy="${CY}" r="22" fill="#131626" stroke="${centerTarget ? '#ffffff' : '#facc15'}" stroke-width="${centerTarget ? 3.5 : 2.5}"/>
        <circle cx="${CX}" cy="${CY}" r="17" fill="none" stroke="rgba(0,245,212,0.55)" stroke-width="1.2"/>
        <text x="${CX}" y="${CY+5}" text-anchor="middle" font-size="17">🧠</text>
      </g>
    `;

    // Pionnen op het bord tekenen (in het midden mooi geclusterd)
    const groupedByPos = {};
    tPlayers.forEach(pl => {
      if (!groupedByPos[pl.pos]) groupedByPos[pl.pos] = [];
      groupedByPos[pl.pos].push(pl);
    });

    Object.entries(groupedByPos).forEach(([posId, pls]) => {
      const nd = nodes[posId];
      if (!nd) return;
      pls.forEach((pl, i) => {
        let ox = 0, oy = 0;
        if (pls.length > 1) {
          const a = (i / pls.length) * Math.PI * 2 - Math.PI / 4;
          const dist = posId === 'center' ? 7.5 : 5;
          ox = Math.cos(a) * dist;
          oy = Math.sin(a) * dist;
        }
        svgInner += `
          <text x="${(nd.x + ox).toFixed(1)}" y="${(nd.y + oy + 5).toFixed(1)}" text-anchor="middle" font-size="${posId === 'center' ? '14' : '15'}" style="pointer-events:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,0.95));">${pl.avatar}</text>
        `;
      });
    });

    document.getElementById('game-stage').innerHTML = `
      <div class="turn-pill" style="border-color:rgba(0,245,212,0.45);">
        <span>${cur.avatar}</span>
        <span>Beurt: <strong>${cur.name}</strong></span>
        <span style="color:#facc15;font-weight:900;">• ${wedgeCount}/6 taartpunten</span>
        <span class="mode-tag ${state.mode}">${modeBadge}</span>
      </div>

      ${playerCardsHtml}

      <div class="triviant-board-wrap hersenspinsels-board-wrap" onclick="window.rollTrivDice()" style="cursor:pointer;flex:1;width:100%;max-width:390px;max-height:390px;min-height:0;">
        <svg viewBox="0 0 320 320" style="width:100%;height:100%;">${svgInner}</svg>
      </div>

      <div style="background:rgba(20,22,36,0.94);border:1.5px solid rgba(255,255,255,0.14);border-radius:16px;padding:9px 12px;font-size:0.82rem;font-weight:800;text-align:center;color:#f8fafc;">
        ${statusMsg}
      </div>

      <div style="text-align:center;font-size:0.76rem;color:var(--neon-cyan);font-weight:800;">
        ${!diceVal ? '👆 Tik op het bord om de dobbelsteen te rollen' : '✨ Tik op een oplichtend vakje op het bord'}
      </div>
    `;
  }

  window.rollTrivDice = () => {
    if (diceVal) return;
    const cur = tPlayers[tTurn];
    const roll = Math.floor(Math.random() * 6) + 1;
    playTone(620, 'triangle', 0.12);
    const overlay = document.getElementById('goose-dice-overlay');
    const diceFaces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
    if (overlay) {
      document.getElementById('goose-dice-val').textContent = diceFaces[roll - 1];
      document.getElementById('goose-dice-sub').textContent = `${cur.avatar} ${cur.name} gooide ${roll}!`;
      overlay.classList.add('show');
    }
    setTimeout(() => {
      if (overlay) overlay.classList.remove('show');
      diceVal = roll;
      validTargets = getReachableNodes(cur.pos, diceVal);
      statusMsg = `🎲 ${cur.name} gooide <strong>${diceVal}</strong>! Tik op een oplichtend vakje op het wiel.`;
      renderBoard();
    }, 520);
  };
  const _unusedTrivRoll = () => {
    statusMsg = `🎲 ${cur.name} gooide <strong>${diceVal}</strong>! Tik op een oplichtend vakje op het wiel.`;
    renderBoard();
  };

  window.selectTrivSpace = (targetId) => {
    if (!diceVal || !validTargets.includes(targetId)) return;
    const cur = tPlayers[tTurn];
    cur.pos = targetId;
    const nd = nodes[targetId];
    diceVal = null;
    validTargets = [];

    // Wit dobbelsteen-vakje op de ring = direct opnieuw gooien!
    if (nd.type === 'roll') {
      playAlarmBellSound();
      statusMsg = `🎲 ${cur.avatar} ${cur.name} landt op Opnieuw Gooien! Gooi nog een keer!`;
      renderBoard();
      return;
    }

    const allWedges = cur.wedges.every(Boolean);
    const catIdx = nd.type === 'center' ? Math.floor(Math.random() * 6) : nd.catIdx;
    const catObj = CATS[catIdx];
    const pool = DATA_POOLS.triviant.filter(q => q.cat === catObj.name);
    const chosenQ = drawUnique('triviant_' + catIdx, pool);
    if (!chosenQ) return endQuestionGame();


    activeQ = {
      ...chosenQ,
      catIdx,
      isHq: nd.isHq,
      isFinalCenter: (nd.type === 'center' && allWedges)
    };
    answeredIdx = null;
    renderQuestion();
  };

  function renderQuestion() {
    const cur = tPlayers[tTurn];
    const isCorrect = answeredIdx !== null && answeredIdx === activeQ.ans;
    document.getElementById('game-stage').innerHTML = `
      <div style="text-align:center;font-family:'Fredoka',sans-serif;font-size:1.2rem;color:${activeQ.color};">
        ${activeQ.icon} ${activeQ.cat} ${activeQ.isHq ? '★ (Taartpunt-vak!)' : activeQ.isFinalCenter ? '👑 (Eindvraag!)' : ''}
      </div>

      <div class="turn-pill" style="padding:5px 14px;font-size:0.8rem;">
        <span>${cur.avatar} ${cur.name}</span>
      </div>

      <div style="background:#151728;border:1.5px solid ${activeQ.color}66;border-radius:20px;padding:14px;font-family:'Fredoka',sans-serif;font-size:1.12rem;line-height:1.3;text-align:center;">
        ${activeQ.q}
      </div>

      <div style="display:flex;flex-direction:column;gap:7px;">
        ${activeQ.opts.map((opt, i) => {
          let cls = 'triv-option-btn';
          if (answeredIdx !== null) {
            if (i === activeQ.ans) cls += ' correct';
            else if (i === answeredIdx) cls += ' wrong';
          }
          return `<button class="${cls}" onclick="answerTriv(${i})">${String.fromCharCode(65 + i)}. ${opt}</button>`;
        }).join('')}
      </div>

      ${answeredIdx !== null ? `
        <div style="text-align:center;font-size:0.84rem;font-weight:800;color:${isCorrect ? 'var(--neon-green)' : 'var(--neon-pink)'};">
          ${isCorrect
            ? (state.mode === 'drank' ? '✅ Goed! Deel 2 slokken uit en gooi nog een keer!' : '✅ Goed! Je mag nog een keer gooien!')
            : (state.mode === 'drank' ? '❌ Fout! Neem 2 slokken. Volgende speler!' : '❌ Helaas fout! De beurt gaat door.')}
        </div>
        <button class="primary-btn cyan" style="padding:12px;" onclick="continueTriv(${isCorrect})">Verder spelen →</button>
      ` : ''}
    `;
  }

  window.answerTriv = (idx) => {
    if (answeredIdx !== null) return;
    answeredIdx = idx;
    const cur = tPlayers[tTurn];
    if (idx === activeQ.ans) {
      playTone(760, 'triangle', 0.16);
      if (activeQ.isFinalCenter) {
        playAlarmBellSound();
        window.showBoardAnnouncement?.('👑 Hersenspinsels', `${cur.avatar} ${cur.name} wint Hersenspinsels!`);
      } else if (activeQ.isHq && !cur.wedges[activeQ.catIdx]) {
        cur.wedges[activeQ.catIdx] = true;
        playAlarmBellSound();
        window.showBoardAnnouncement?.('🍰 Taartpunt', `${cur.name} verdient een taartpunt voor ${activeQ.cat}!`);
      }
    } else {
      playTone(200, 'sawtooth', 0.2);
      window.showBoardAnnouncement?.('❌ Helaas fout', `${cur.name} heeft het antwoord fout.`);
    }
    renderQuestion();
  };

  window.continueTriv = (wasCorrect) => {
    const cur = tPlayers[tTurn];
    if (wasCorrect && activeQ && activeQ.isFinalCenter) {
      activeQ = null;
      statusMsg = `👑 ${cur.avatar} ${cur.name} heeft Hersenspinsels gewonnen!`;
      renderBoard();
      return;
    }
    activeQ = null;
    if (!wasCorrect) {
      tTurn = (tTurn + 1) % tPlayers.length;
      state.turnIndex = tTurn;
      if (window.roomEngine?.connected && window.roomSession?.isHost) window.roomEngine.publishTurn().catch(() => {});
    }
    const nxt = tPlayers[tTurn];
    statusMsg = wasCorrect
      ? `✅ Goed geantwoord! ${nxt.avatar} ${nxt.name} mag nog een keer gooien.`
      : `${nxt.avatar} ${nxt.name} is aan de beurt! Gooi de dobbelsteen.`;
    renderBoard();
  };

  renderBoard();
}

function initVierkant() {
  // 29 kaarten op een 7x7 kruis-/vierkantbord zoals op de screenshot
  const ACTIVE_COORDS = [
    // Bovenste arm (rij 0)
    [0,1],[0,2],[0,3],[0,4],[0,5],
    // Rij 1
    [1,0],[1,3],[1,6],
    // Rij 2
    [2,0],[2,3],[2,6],
    // Middelste horizontale balk (rij 3)
    [3,0],[3,1],[3,2],[3,3],[3,4],[3,5],[3,6],
    // Rij 4
    [4,0],[4,3],[4,6],
    // Rij 5
    [5,0],[5,3],[5,6],
    // Onderste arm (rij 6)
    [6,1],[6,2],[6,3],[6,4],[6,5]
  ];

  const coordToIdx = {};
  const cards = ACTIVE_COORDS.map(([r, c], i) => {
    coordToIdx[`${r},${c}`] = i;
    const isCenter = (r === 3 && c === 3);
    return {
      r,
      c,
      val: Math.floor(Math.random() * 12) + 1,
      open: isCenter,
      justOpened: false
    };
  });

  let selectedIdx = null;
  let compareFromIdx = null;
  let streakCount = 0;
  let vkRoll = null;
  let vkRemaining = 0;
  let vkResolving = false;
  let statusMsg = `Startkaart in het midden is ${cards[coordToIdx['3,3']].val}. Gooi eerst de dobbelsteen. Het aantal ogen bepaalt hoeveel kaarten je deze beurt mag proberen. Kies daarna een aansluitende kaart en raad hoger of lager.`;

  function getAdjacentIndices(idx) {
    const { r, c } = cards[idx];
    const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
    const res = [];
    dirs.forEach(([dr, dc]) => {
      const k = `${r + dr},${c + dc}`;
      if (coordToIdx[k] !== undefined) res.push(coordToIdx[k]);
    });
    return res;
  }

  function isSelectableClosed(idx) {
    if (!vkRoll || !vkRemaining || vkResolving || cards[idx].open) return false;
    return getAdjacentIndices(idx).some(n => cards[n].open);
  }

  function checkQuadrantComplete(quad) {
    const check = (r, c) => {
      if (quad === 'tl') return r <= 2 && c <= 2;
      if (quad === 'tr') return r <= 2 && c >= 4;
      if (quad === 'bl') return r >= 4 && c <= 2;
      if (quad === 'br') return r >= 4 && c >= 4;
      return false;
    };
    const qCards = cards.filter(x => check(x.r, x.c));
    return qCards.length > 0 && qCards.every(x => x.open);
  }

  function render() {
    const p = currentPlayer();
    const stakeNum = streakCount + 1;
    const stakeLabel = state.mode === 'punten'
      ? `Inzet: +${stakeNum} ${stakeNum === 1 ? 'punt' : 'punten'}`
      : `Inzet: ${stakeNum} ${stakeNum === 1 ? 'slok' : 'slokken'}`;

    const quads = [
      { id: 'tl', label: 'Linksboven' },
      { id: 'tr', label: 'Rechtsboven' },
      { id: 'bl', label: 'Linksonder' },
      { id: 'br', label: 'Rechtsonder' }
    ];

    let gridHtml = '';
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const idx = coordToIdx[`${r},${c}`];
        if (idx === undefined) {
          gridHtml += `<div></div>`;
          continue;
        }
        const card = cards[idx];
        const canPick = isSelectableClosed(idx);
        const isSel = selectedIdx === idx;
        const isRef = compareFromIdx === idx;

        let cls = 'vk-tile ';
        if (card.open) cls += 'open';
        else if (canPick) cls += 'adjacent';
        else cls += 'closed';

        if (isSel) cls += ' selected';
        if (isRef) cls += ' ref-highlight';

        gridHtml += `<div class="${cls}" onclick="event.stopPropagation();clickVkTile(${idx})">${card.open ? card.val : ''}</div>`;
      }
    }

    document.getElementById('game-stage').innerHTML = `
      <div class="turn-pill" style="border-color:rgba(255,255,255,0.16);">
        <span>${p.avatar}</span>
        <span>Beurt: <strong>${p.name}</strong></span>
        <span style="color:var(--neon-yellow);font-weight:900;">• ${stakeLabel}</span>
        <span class="mode-tag ${state.mode}">${state.mode === 'punten' ? '🏆 PUNTEN' : '🍻 DRANK'}</span>
      </div>

      <div class="vk-quad-bar">
        ${quads.map(q => {
          const done = checkQuadrantComplete(q.id);
          return `<div class="vk-quad-chip ${done ? 'done' : ''}"><span>${done ? '✅' : '⬜'}</span><span>${q.label}</span></div>`;
        }).join('')}
      </div>

      <div class="vk-board-panel" onclick="window.rollVkDice()">
        <div class="vk-7x7-grid">${gridHtml}</div>
      </div>

      <button type="button" class="primary-btn cyan" onclick="rollVkDice()" ${vkRoll ? 'disabled' : ''}>
        🎲 ${vkRoll ? 'Gegooid: ' + vkRoll + ' · ' + vkRemaining + ' kaarten over' : 'Gooi de dobbelsteen'}
      </button>
      <div id="vk-msg-box" style="background:rgba(20,22,36,0.94);border:1.5px solid rgba(255,255,255,0.14);border-radius:16px;padding:10px 14px;font-size:0.84rem;font-weight:800;text-align:center;color:#f8fafc;">
        ${statusMsg}
      </div>

      ${selectedIdx !== null && compareFromIdx !== null ? `
        <div class="btn-row">
          <button class="primary-btn cyan" onclick="guessVkTile('lower')">⬇️ LAGER dan ${cards[compareFromIdx].val}</button>
          <button class="primary-btn" onclick="guessVkTile('higher')">⬆️ HOGER dan ${cards[compareFromIdx].val}</button>
        </div>
      ` : streakCount > 0 ? `
        <button class="primary-btn green" onclick="passVkTurn()">Beurt Doorgeven (Veilig) →</button>
      ` : `
        <div class="btn-row">
          <button class="sub-btn" style="background:rgba(255,255,255,0.06);border-color:rgba(255,255,255,0.16);font-weight:700;" onclick="initVierkant()">Nieuw Bord 🔄</button>
          <button class="sub-btn" style="background:rgba(255,255,255,0.06);border-color:rgba(255,255,255,0.16);font-weight:700;" onclick="openRules('vierkant')">📖 Uitleg</button>
        </div>
      `}
    `;
  }

  window.rollVkDice = () => {
    if (vkRoll || vkResolving) return;
    vkRoll = Math.floor(Math.random() * 6) + 1;
    vkRemaining = vkRoll;
    statusMsg = '🎲 ' + currentPlayer().name + ' gooide ' + vkRoll + '. Kies een aansluitende kaart.';
    playTone(620, 'triangle', 0.12);
    render();
  };

  window.clickVkTile = (idx) => {
    if (!vkRoll || vkResolving || !cards[idx]) return;
    const card = cards[idx];
    if (card.open) {
      if (selectedIdx !== null) {
        const adj = getAdjacentIndices(selectedIdx);
        if (adj.includes(idx)) {
          compareFromIdx = idx;
          statusMsg = `Vergelijk met kaart ${card.val}: wordt de kaart Hoger of Lager?`;
          render();
        }
      }
      return;
    }

    if (!isSelectableClosed(idx)) {
      showToast('Kies een oplichtende kaart naast een open kaart!');
      return;
    }

    const openAdj = getAdjacentIndices(idx).filter(n => cards[n].open);
    selectedIdx = idx;
    compareFromIdx = openAdj[0];
    statusMsg = openAdj.length > 1
      ? `Meerdere open buren! Tik eventueel op een andere open buurkaart, of kies Hoger/Lager t.o.v. ${cards[openAdj[0]].val}.`
      : `Wordt de kaart Hoger of Lager dan ${cards[openAdj[0]].val}?`;
    render();
  };

  window.guessVkTile = (dir) => {
    if (!vkRoll || !vkRemaining || vkResolving || selectedIdx === null || compareFromIdx === null) return;
    vkRemaining--;
    const target = cards[selectedIdx];
    const refVal = cards[compareFromIdx].val;
    const ok = (dir === 'higher' && target.val > refVal) || (dir === 'lower' && target.val < refVal);

    target.open = true;
    target.justOpened = true;

    if (ok) {
      streakCount++;
      playTone(720, 'triangle', 0.14);
      statusMsg = `✅ Goed! Het was ${target.val}. Ga door of geef de beurt door!`;
      selectedIdx = null;
      compareFromIdx = null;
      if (!vkRemaining) { window.passVkTurn(); return; }
      render();
    } else {
      vkResolving = true;
      playExplosionSound();
      const pen = streakCount + 1;
      const curP = currentPlayer();
      if (state.mode === 'punten') {
        curP.score += pen;
        statusMsg = `❌ Fout! Het was ${target.val}. ${curP.name} krijgt +${pen} punt(en)!`;
      } else {
        statusMsg = `❌ Fout! Het was ${target.val}. ${curP.name} neemt ${pen} slok(ken)!`;
      }
      window.showBoardAnnouncement?.('❌ Fout', statusMsg.replace(/<[^>]*>/g, ''));
      render();
      setTrackedTimeout(() => {
        vkResolving = false;
        vkRoll = null;
        vkRemaining = 0;
        cards.forEach((c, i) => {
          if (c.justOpened && i !== coordToIdx['3,3']) {
            c.open = false;
            c.justOpened = false;
            c.val = Math.floor(Math.random() * 12) + 1;
          }
        });
        streakCount = 0;
        selectedIdx = null;
        compareFromIdx = null;
        nextTurn();
        statusMsg = `Nieuwe beurt voor ${currentPlayer().name}! Kies een aansluitende dichte kaart.`;
        render();
      }, 1500);
    }
  };

  window.passVkTurn = () => {
    if (vkResolving) return;
    vkRoll = null;
    vkRemaining = 0;
    cards.forEach(c => { c.justOpened = false; });
    streakCount = 0;
    selectedIdx = null;
    compareFromIdx = null;
    nextTurn();
    statusMsg = `Beurt doorgegeven aan ${currentPlayer().name}!`;
    render();
  };

  render();
}

function initMensErgerJeNiet() {
  const numPlayers = Math.min(4, state.players.length);
  if (!numPlayers) return;
  const COLORS = [
    { name: 'Rood', hex: '#ef4444', startIdx: 0, entryCoord: [4, 0], homeCoords: [[5,1],[5,2],[5,3],[5,4]], yardCoords: [[0,0],[0,1],[1,0],[1,1]] },
    { name: 'Blauw', hex: '#38bdf8', startIdx: 10, entryCoord: [0, 6], homeCoords: [[1,5],[2,5],[3,5],[4,5]], yardCoords: [[0,9],[0,10],[1,9],[1,10]] },
    { name: 'Geel', hex: '#facc15', startIdx: 20, entryCoord: [6, 10], homeCoords: [[5,9],[5,8],[5,7],[5,6]], yardCoords: [[9,9],[9,10],[10,9],[10,10]] },
    { name: 'Groen', hex: '#22c55e', startIdx: 30, entryCoord: [10, 4], homeCoords: [[9,5],[8,5],[7,5],[6,5]], yardCoords: [[9,0],[9,1],[10,0],[10,1]] }
  ];

  // 40-vakjes buitenring op 11x11 kruisbord
  const TRACK = [
    [4,0],[4,1],[4,2],[4,3],[4,4],
    [3,4],[2,4],[1,4],[0,4],[0,5],
    [0,6],[1,6],[2,6],[3,6],[4,6],
    [4,7],[4,8],[4,9],[4,10],[5,10],
    [6,10],[6,9],[6,8],[6,7],[6,6],
    [7,6],[8,6],[9,6],[10,6],[10,5],
    [10,4],[9,4],[8,4],[7,4],[6,4],
    [6,3],[6,2],[6,1],[6,0],[5,0]
  ];

  const mPlayers = Array.from({ length: numPlayers }, (_, i) => ({
    idx: i,
    name: state.players[i].name,
    avatar: state.players[i].avatar,
    color: COLORS[i],
    // progress: -1 = in starthok, 0..39 = op het bord (steps vanaf eigen startIdx), 40..43 = in eigen eindvakjes
    pawns: [-1, -1, -1, -1]
  }));

  let turn = 0;
  let lastDice = null;
  let waitingForPawnChoice = false;
  let isRolling = false;
  let winner = null;
  let statusTxt = 'Tik op de dobbelsteen om te gooien!';

  function absTrackPos(pIdx, progress) {
    return (COLORS[pIdx].startIdx + progress) % 40;
  }

  function getValidPawnIndices(pIdx, roll) {
    const pl = mPlayers[pIdx];
    const valid = [];
    pl.pawns.forEach((prog, idx) => {
      if (prog === -1) {
        if (roll === 6) {
          // Mag naar 0 als daar niet al een eigen pion staat
          if (!pl.pawns.includes(0)) valid.push(idx);
        }
      } else if (prog >= 0 && prog + roll <= 43) {
        const target = prog + roll;
        // Mag niet op eigen pion landen
        if (!pl.pawns.includes(target)) valid.push(idx);
      }
    });
    return valid;
  }

  function executePawnMove(pIdx, pawnIdx, roll) {
    const pl = mPlayers[pIdx];
    const curProg = pl.pawns[pawnIdx];
    const nextProg = curProg === -1 ? 0 : curProg + roll;
    pl.pawns[pawnIdx] = nextProg;
    playTone(680, 'triangle', 0.11);

    let capturedMsg = '';
    if (nextProg >= 0 && nextProg <= 39) {
      const landedAbs = absTrackPos(pIdx, nextProg);
      mPlayers.forEach((other, oIdx) => {
        if (oIdx === pIdx) return;
        other.pawns.forEach((oProg, opIdx) => {
          if (oProg >= 0 && oProg <= 39 && absTrackPos(oIdx, oProg) === landedAbs) {
            other.pawns[opIdx] = -1;
            capturedMsg = ` 💥 ${pl.name} slaat een pion van ${other.name} terug naar start!`;
            playExplosionSound();
          }
        });
      });
    }

    if (capturedMsg) window.showBoardAnnouncement?.('💥 Pion terug', capturedMsg.trim());
    if (pl.pawns.every(v => v >= 40)) {
      winner = pl;
      playAlarmBellSound();
      statusTxt = `👑 ${pl.avatar} ${pl.name} heeft alle 4 de pionnen binnen en WINT!`;
      window.showBoardAnnouncement?.('👑 Gewonnen', `${pl.name} heeft alle 4 de pionnen binnen!`);
      waitingForPawnChoice = false;
      render();
      return;
    }

    waitingForPawnChoice = false;
    if (roll === 6) {
      statusTxt = `🎲 6 gegooid! ${pl.name} mag nog een keer gooien — tik op de dobbelsteen!${capturedMsg}`;
    } else {
      turn = (turn + 1) % mPlayers.length;
      statusTxt = `Beurt voor ${mPlayers[turn].avatar} ${mPlayers[turn].name} — tik op de dobbelsteen!${capturedMsg}`;
    }
    render();
  }

  window.rollMejnBoard = () => {
    if (isRolling || winner) return;
    if (waitingForPawnChoice) {
      showToast('👆 Tik eerst op een oplichtende pion om te lopen!');
      return;
    }
    isRolling = true;
    const cur = mPlayers[turn];
    const roll = Math.floor(Math.random() * 6) + 1;
    lastDice = roll;
    playTone(620, 'triangle', 0.14);

    const overlay = document.getElementById('goose-dice-overlay');
    const diceFaces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
    document.getElementById('goose-dice-val').textContent = diceFaces[roll - 1];
    document.getElementById('goose-dice-sub').textContent = `${cur.avatar} ${cur.name} gooide ${roll}!`;
    overlay.classList.add('show');

    setTrackedTimeout(() => {
      overlay.classList.remove('show');
      isRolling = false;
      const valid = getValidPawnIndices(turn, roll);
      if (valid.length === 0) {
        if (roll === 6) {
          statusTxt = `🎲 ${cur.name} gooide 6 maar kan niet zetten — gooi nog een keer!`;
        } else {
          turn = (turn + 1) % mPlayers.length;
          statusTxt = `Geen mogelijke zet! Beurt naar ${mPlayers[turn].avatar} ${mPlayers[turn].name}.`;
        }
        render();
      } else if (valid.length === 1) {
        executePawnMove(turn, valid[0], roll);
      } else {
        waitingForPawnChoice = true;
        statusTxt = `🎲 ${cur.name} gooide ${roll}! Tik op een oplichtende pion om te verplaatsen.`;
        render();
      }
    }, 650);
  };

  window.pickMejnPawn = (e, pIdx, pawnIdx) => {
    e.stopPropagation();
    if (!waitingForPawnChoice || pIdx !== turn) return;
    const valid = getValidPawnIndices(turn, lastDice);
    if (!valid.includes(pawnIdx)) return;
    executePawnMove(pIdx, pawnIdx, lastDice);
  };

  function render() {
    const previousTurn = state.turnIndex;
    state.turnIndex = turn;
    if (previousTurn !== turn && window.roomEngine?.connected && window.roomSession?.isHost) window.roomEngine.publishTurn().catch(() => {});
    const cur = mPlayers[turn];
    const validPawns = waitingForPawnChoice ? getValidPawnIndices(turn, lastDice) : [];

    // Bouw 11x11 bord
    const cellMap = {};
    TRACK.forEach(([r, c], idx) => {
      cellMap[`${r},${c}`] = { kind: 'track', trackIdx: idx, bg: null };
    });
    COLORS.forEach((col, pIdx) => {
      cellMap[`${col.entryCoord[0]},${col.entryCoord[1]}`].bg = col.hex + '55';
      col.homeCoords.forEach(([r, c], hIdx) => {
        cellMap[`${r},${c}`] = { kind: 'home', pIdx, homeIdx: hIdx, bg: col.hex + '44', border: col.hex };
      });
      col.yardCoords.forEach(([r, c], yIdx) => {
        cellMap[`${r},${c}`] = { kind: 'yard', pIdx, yardIdx: yIdx, bg: col.hex + '33', border: col.hex };
      });
    });
    cellMap['5,5'] = { kind: 'center', bg: 'linear-gradient(135deg,#ef4444,#38bdf8,#facc15,#22c55e)' };

    // Plaats pionnen op hun coördinaat
    const pawnAtCoord = {};
    mPlayers.forEach((pl, pIdx) => {
      pl.pawns.forEach((prog, pawnIdx) => {
        let coord = null;
        if (prog === -1) coord = pl.color.yardCoords[pawnIdx];
        else if (prog >= 0 && prog <= 39) coord = TRACK[absTrackPos(pIdx, prog)];
        else coord = pl.color.homeCoords[prog - 40];
        if (coord) {
          pawnAtCoord[`${coord[0]},${coord[1]}`] = {
            pIdx,
            pawnIdx,
            color: pl.color.hex,
            avatar: pl.avatar,
            movable: waitingForPawnChoice && pIdx === turn && validPawns.includes(pawnIdx)
          };
        }
      });
    });

    let gridHtml = '';
    for (let r = 0; r < 11; r++) {
      for (let c = 0; c < 11; c++) {
        const key = `${r},${c}`;
        const cell = cellMap[key];
        const pawn = pawnAtCoord[key];
        if (!cell) {
          gridHtml += `<div></div>`;
          continue;
        }
        if (cell.kind === 'center') {
          gridHtml += `<div class="mejn-cell" style="background:${cell.bg};border-radius:10px;font-size:0.85rem;">👑</div>`;
          continue;
        }
        const styleBg = cell.bg ? `background:${cell.bg};` : '';
        const styleBorder = cell.border ? `border:1.5px solid ${cell.border};` : '';
        if (pawn) {
          gridHtml += `
            <div class="mejn-cell track ${pawn.movable ? 'movable' : ''}"
                 style="background:${pawn.color};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.65);"
                 ${pawn.movable ? `onclick="pickMejnPawn(event, ${pawn.pIdx}, ${pawn.pawnIdx})"` : ''}>
              <span style="font-size:0.78rem;line-height:1;">${pawn.avatar}</span>
            </div>
          `;
        } else {
          gridHtml += `<div class="mejn-cell track" style="${styleBg}${styleBorder}"></div>`;
        }
      }
    }

    document.getElementById('game-stage').innerHTML = `
      <div class="turn-pill">
        <span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${cur.color.hex};"></span>
        <span>${cur.avatar} <strong style="color:var(--neon-yellow);">${cur.name}</strong> (${cur.color.name})</span>
        ${lastDice ? `<span>• 🎲 <strong>${lastDice}</strong></span>` : ''}
      </div>

      <div class="mejn-dice-control">
        <button type="button" class="mejn-dice-button" onclick="rollMejnBoard()" ${isRolling || waitingForPawnChoice || winner ? 'disabled' : ''} aria-label="Gooi de dobbelsteen">
          ${lastDice ? ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][lastDice - 1] : '🎲'}
        </button>
        <div class="mejn-dice-copy">
          <strong>${waitingForPawnChoice ? 'Kies een pion' : isRolling ? 'Dobbelsteen rolt…' : lastDice ? `Gegooid: ${lastDice}` : 'Gooi de dobbelsteen'}</strong>
          <span>${waitingForPawnChoice ? 'Tik op een oplichtende pion' : 'Tik op de dobbelsteen om te gooien'}</span>
        </div>
      </div>

      <div class="mejn-board-frame">
        <div class="mejn-11x11-grid">${gridHtml}</div>
      </div>

      <div class="vk-status-bar">${statusTxt}</div>

      ${winner ? `<button class="primary-btn gold" onclick="initMensErgerJeNiet()">Nieuw Potje Starten 🔄</button>` : ''}
    `;
  }

  render();
}


/* =========================
   12. 300 LEUKE WEETJES
   ========================= */
WEETJES_300 = ["Octopussen hebben drie harten, negen hersenen en blauw bloed.", "Honing bederft nooit; archeologen hebben eetbare honing van meer dan 3.000 jaar oud gevonden.", "Een slak kan tot wel drie jaar achter elkaar slapen als het weer te droog is.", "Bananen zijn botanisch gezien bessen, maar aardbeien niet.", "Koeien hebben beste vrienden en raken gestrest als ze van elkaar worden gescheiden.", "Op Venus duurt één dag langer dan één heel jaar op Venus.", "Zeeotters houden elkaars handje vast terwijl ze slapen zodat ze niet wegdrijven.", "Het menselijk hart klopt gemiddeld ongeveer 100.000 keer per dag.", "Een flamingo kan alleen eten als zijn kop ondersteboven in het water hangt.", "Wombats zijn de enige bekende dieren ter wereld die kubusvormige poep produceren.", "Katten kunnen geen zoete smaken proeven omdat ze een smaakreceptor missen.", "De Eiffeltoren kan in de zomer tot wel 15 centimeter hoger worden door uitzetting van het ijzer.", "Een groep flamingo's wordt in het Engels een 'flamboyance' genoemd.", "Haaien bestonden al op aarde voordat er bomen groeiden.", "De vingerafdrukken van een koala lijken zo sterk op die van een mens dat ze zelfs op een plaats delict verwarring kunnen veroorzaken.", "Een vlo kan tot wel 200 keer zijn eigen lichaamslengte ver springen.", "IJsberen hebben een zwarte huid onder hun transparante, wit ogende vacht.", "De menselijke neus kan naar schatting meer dan een biljoen verschillende geuren onderscheiden.", "Krokodillen kunnen hun tong niet uitsteken omdat die vastzit aan de bodem van hun bek.", "Een kolibrie is de enige vogel die achteruit kan vliegen.", "Olifanten zijn de enige zoogdieren die niet kunnen springen.", "Het geluid van een zweep is eigenlijk een kleine sonische knal omdat het uiteinde sneller gaat dan het geluid.", "In Zwitserland is het verboden om slechts één cavia te houden omdat ze snel eenzaam worden.", "Een mens deelt ongeveer 60% van zijn DNA met een banaan.", "De blauwe vinvis heeft een tong die ongeveer net zo zwaar is als een volwassen olifant.", "Kikkers drinken geen water via hun mond, maar nemen het op via hun huid.", "Een dag op Mars duurt 24 uur en 37 minuten, bijna net zo lang als op aarde.", "Vlinders proeven met hun pootjes.", "Het woord 'robot' komt van het Tsjechische woord 'robota', wat dwangarbeid betekent.", "Een struisvogel heeft ogen die groter zijn dan zijn eigen hersenen.", "De eerste wekker ter wereld kon maar op één tijdstip afgaan: 4 uur 's ochtends.", "Dolfijnen geven elkaar unieke fluitnamen en roepen elkaar daar ook mee.", "Het duurt ongeveer 8 minuten en 20 seconden voordat zonlicht de aarde bereikt.", "In Japan bestaan er meer huisdieren dan kinderen onder de 15 jaar.", "Pinguïns doen een huwelijksaanzoek door hun partner het mooiste kiezelsteentje te geven dat ze kunnen vinden.", "Een menselijk lichaam geeft in 30 minuten genoeg warmte af om een liter water aan de kook te brengen.", "De Nederlandse wortel was oorspronkelijk paars, geel of wit; de oranje wortel werd in de 17e eeuw gekweekt ter ere van het Huis van Oranje.", "Kameleons veranderen niet vooral van kleur om zich te camoufleren, maar om hun stemming en lichaamstemperatuur te regelen.", "Een goudvis heeft een geheugen van maanden, niet slechts drie seconden.", "Het kleinste botje in je lichaam zit in je oor en heet de stijgbeugel (ongeveer 3 millimeter lang).", "Op Jupiter en Saturnus regent het waarschijnlijk diamanten.", "Bijen kunnen menselijke gezichten herkennen.", "De uitvinder van de Pringles-bus werd na zijn overlijden deels begraven in een Pringles-bus.", "Een wolk weegt gemiddeld rond de 500.000 kilogram.", "Schildpadden kunnen via hun achterwerk ademen als ze onder water overwinteren.", "De meeste lippenstiften bevatten visschubben voor de glans.", "Een kangoeroe kan niet achteruit lopen.", "Het oorspronkelijke logo van Apple toonde Isaac Newton zittend onder een appelboom.", "Mieren slapen nooit acht uur achter elkaar, maar doen honderden korte dutjes van één minuut per dag.", "De maan beweegt elk jaar ongeveer 3,8 centimeter verder van de aarde af.", "Een ananas doet er bijna twee jaar over om te groeien.", "In het oude Rome werd urine gebruikt als mondwater omdat de ammoniak tanden witter maakte.", "De letter Q is de enige letter die niet voorkomt in de naam van een Amerikaanse staat.", "Een luiaard doet er tot wel twee weken over om één maaltijd te verteren.", "De grootste levende organisme op aarde is een honingzwam in Oregon van bijna 9 vierkante kilometer.", "Kippen en struisvogels zijn de dichtstbijzijnde nog levende verwanten van de Tyrannosaurus Rex.", "Je kunt niet neuriën terwijl je je neus dichtknijpt.", "In Space Jam had Michael Jordan een eigen basketbalveld laten bouwen op de filmset zodat hij tussendoor kon trainen.", "Een cheeta brult niet zoals een leeuw, maar miauwt en spint als een huiskat.", "Het water op aarde is ouder dan de zon.", "De eerste webcam ter wereld werd gemaakt om te kijken of de koffiepot op de universiteit van Cambridge nog vol zat.", "Een giraf heeft precies evenveel nekwervels als een mens: zeven.", "Pinda's zijn geen noten, maar peulvruchten die onder de grond groeien.", "De kans dat je door een vallende kokosnoot wordt geraakt is groter dan door een haai te worden aangevallen.", "Een varken kan fysiek gezien niet omhoog naar de lucht kijken.", "De kleur oranje is vernoemd naar de sinaasappel (orange), niet andersom.", "In 1932 verloor het Australische leger een 'oorlog' tegen duizenden emoes.", "Het menselijk oog kan ongeveer 10 miljoen verschillende kleuren onderscheiden.", "Een kreeft plast via zijn gezicht.", "De naam 'Google' is ontstaan uit een spelfout van het wiskundige getal 'googol' (een 1 met honderd nullen).", "Zeesterren hebben geen hersenen en geen bloed.", "In Finland zijn er meer sauna's dan auto's.", "Een mensenhaar is zo sterk dat een hele bos haar het gewicht van twee olifanten zou kunnen dragen.", "De aardappel was de eerste groente die ooit in de ruimte werd gekweekt (in 1995).", "Een eekhoorn plant per ongeluk duizenden bomen per jaar omdat hij vergeet waar hij zijn nootjes heeft begraven.", "Het hart van een garnaal zit in zijn kop.", "De langste hik-aanval ooit duurde 68 jaar.", "In Denemarken gooien vrienden kaneel over je heen als je op je 25e verjaardag nog vrijgezel bent.", "Een mens knippert gemiddeld 15 tot 20 keer per minuut met zijn ogen.", "Chocolade werd door de Maya's en Azteken als betaalmiddel gebruikt.", "Een bever heeft oranje tanden omdat het glazuur rijk is aan ijzer.", "De Pacifische Oceaan is breder dan de maan.", "Katten hebben 32 spieren in elk oor om ze onafhankelijk te kunnen draaien.", "Een regenworm heeft vijf hartbogen.", "Het eerste bericht dat ooit via internet werd verstuurd was 'LO' — het systeem crashte voordat 'LOGIN' af was.", "Sneeuwvlokken zijn niet echt wit, maar doorzichtig; het weerkaatste licht maakt ze wit.", "Een vogelbekdier heeft geen maag; zijn slokdarm loopt direct over in zijn darmen.", "De gemiddelde persoon loopt in zijn leven ongeveer vijf keer de omtrek van de aarde.", "In Venetië is het verboden om duiven te voeren op het San Marcoplein.", "Een krokodil krijgt zijn hele leven lang nieuwe tanden; soms wel 3.000 stuks.", "Het geluid van krakende knokkels komt door gasbelletjes die in het gewrichtsvocht knappen.", "De eerste auto's hadden geen stuurwiel, maar werden bestuurd met een hendel.", "Een dag op Mercurius duurt twee Mercurius-jaren.", "De menselijke lever is het enige inwendige orgaan dat zichzelf volledig kan regenereren.", "Een groep uilen heet in het Engels een 'parliament'.", "Ketchup werd in de jaren 1830 verkocht als medicijn tegen buikklachten.", "De meeste stofdeeltjes in huis bestaan uit dode huidcellen.", "Een zeepaardje is het enige dier waarbij het mannetje zwanger wordt en de jongen baart.", "De eerste foto van een mens werd in 1838 in Parijs gemaakt omdat iemand zijn schoenen liet poetsen en lang genoeg stilstond.", "Een octopus kan door elke opening kruipen die groter is dan zijn harde snavel.", "Het woord 'avocado' komt van het Azteekse woord voor teelbal.", "Een slak heeft duizenden microscopisch kleine tandjes op zijn tong.", "In Schotland is het nationale dier de eenhoorn.", "Een blauwe walvis kan een geluid maken van 188 decibel, harder dan een straalvliegtuig.", "De aarde is de enige planeet in ons zonnestelsel die niet naar een Griekse of Romeinse god is vernoemd.", "Mensen zijn de enige bekende diersoort die blozen.", "Een kakkerlak kan nog weken doorleven zonder kop, tot hij sterft van de dorst.", "De eerste Nintendo-producten in 1889 waren handgemaakte speelkaarten.", "Een ijsberg bestaat uit zoet water, niet uit zout zeewater.", "De kortste oorlog in de geschiedenis duurde 38 minuten (tussen Groot-Brittannië en Zanzibar in 1896).", "Een giraf slaapt gemiddeld maar 30 minuten per dag.", "De menselijke tong heeft een unieke afdruk, net als een vingerafdruk.", "In het midden van een regenboog is het altijd lichter dan erbuiten.", "Een haai heeft geen enkel bot in zijn lichaam; zijn skelet bestaat volledig uit kraakbeen.", "De eerste smiley :-) werd in 1982 bedacht door computerwetenschapper Scott Fahlman.", "Een pinguïn kan zeewater drinken omdat een speciale klier het zout uit zijn bloed filtert.", "De grootste piramide ter wereld staat niet in Egypte, maar in Cholula in Mexico.", "Een kolibrie weegt minder dan een muntstuk van 10 eurocent.", "In Noorwegen werd een koningspinguïn genaamd Nils Olav geridderd en bevorderd tot generaal-majoor.", "Het duurt ongeveer 100.000 jaar voordat een foton vanuit de kern van de zon het oppervlak bereikt.", "Katten brengen ongeveer 70% van hun leven slapend door.", "Een olifant kan water ruiken op een afstand van bijna 20 kilometer.", "De eerste videogames hadden geen geluid en draaiden op oscilloscopen.", "In Zweden bestaat een ijshotel dat elk voorjaar smelt en elke winter opnieuw wordt opgebouwd.", "Een mens produceert in zijn hele leven genoeg speeksel om twee zwembaden te vullen.", "De naam 'Bluetooth' is vernoemd naar de 10e-eeuwse Deense koning Harald Blauwtand.", "Een vlinder heeft geen mond om te kauwen, alleen een oprolbare roltong om te drinken.", "Op Uranus en Neptunus bestaan oceanen van vloeibare diamant.", "De Eiffeltoren werd oorspronkelijk ontworpen voor Barcelona, maar werd daar afgewezen.", "Een vlieg zoemt altijd in de muzieknoot F.", "Mensen delen ongeveer 50% van hun genen met kool.", "De eerste computerbug was in 1947 een echte mot die vastzat in een relais van de Harvard Mark II.", "Een dolfijn slaapt met één oog open en één hersenhelft wakker.", "De Sahara was zo'n 6.000 jaar geleden een groen gebied met meren en rivieren.", "Een mier kan 50 keer zijn eigen lichaamsgewicht tillen.", "De uitvinder van de magnetron ontdekte het principe toen een chocoladereep in zijn broekzak smolt naast een radarbuis.", "In Japan zijn vierkante watermeloenen gekweekt zodat ze makkelijker in koelkasten passen.", "Een struisvogel kan harder rennen dan een paard.", "Het oudste nog werkende hotel ter wereld staat in Japan en opende in het jaar 705.", "Een mens heeft bij zijn geboorte ongeveer 300 botten, maar als volwassene nog maar 206 omdat sommige samengroeien.", "De naam 'Lego' komt van de Deense woorden 'leg godt', wat 'speel goed' betekent.", "Een rat kan langer zonder water overleven dan een kameel.", "De kleuren van de Olympische ringen zijn gekozen omdat minstens één van die kleuren op elke nationale vlag ter wereld staat.", "Een vogel kan niet in de ruimte slikken omdat daar geen zwaartekracht is.", "De menselijke hersenen bestaan voor ongeveer 75% uit water.", "In Australië zijn er meer kangoeroes dan mensen.", "Een bij moet ongeveer twee miljoen bloemen bezoeken om één potje honing van 500 gram te maken.", "Het eerste product dat ooit met een streepjescode werd gescand was een pakje Wrigley's kauwgom in 1974.", "Een kameleon kan zijn twee ogen onafhankelijk van elkaar in twee verschillende richtingen bewegen.", "De hoogste berg van ons zonnestelsel is Olympus Mons op Mars: bijna drie keer zo hoog als de Mount Everest.", "Een kat kan niet naar beneden uit een boom klimmen met zijn kop omlaag omdat zijn klauwen achterover gebogen zijn.", "In 1977 ontving een radiotelescoop het beroemde 'Wow!-signaal' uit de ruimte waarvan de oorsprong nog steeds onbekend is.", "Een mens kan ongeveer drie weken zonder eten, maar slechts drie dagen zonder water.", "De letter E is de meest gebruikte letter in zowel het Nederlands als het Engels.", "Een nijlpaard zweet een rode, olieachtige vloeistof die werkt als natuurlijke zonnebrand.", "De eerste animatiefilm ooit was het Franse 'Pauvre Pierrot' uit 1892.", "Een libelle heeft zes poten, maar kan er helemaal niet mee lopen.", "De diepste plek in de oceaan, de Marianentrog, is dieper dan de Mount Everest hoog is.", "In het oude Egypte schoren mensen hun wenkbrauwen af als hun kat overleed uit rouw.", "Een bliksemschicht is vijf keer heter dan het oppervlak van de zon.", "De meeste orang-oetans bouwen elke avond een nieuw slaapnest hoog in de bomen.", "Het woord 'nerd' werd voor het eerst gebruikt in een kinderboek van Dr. Seuss uit 1950.", "Een walvis hart is zo groot als een kleine personenauto.", "In Spanje heeft het volkslied geen officiële tekst.", "Een zebra is zwart met witte strepen, niet wit met zwarte strepen.", "De eerste email werd in 1971 verstuurd door Ray Tomlinson naar zichzelf.", "Een egel heeft gemiddeld tussen de 5.000 en 7.000 stekels.", "Op Titan, een maan van Saturnus, is de zwaartekracht zo laag dat een mens met vleugels aan zijn armen zou kunnen vliegen.", "De eerste mens die de geluidsbarrière doorbrak was Chuck Yeager in 1947.", "Een koala slaapt tot wel 20 uur per dag omdat eucalyptusbomen weinig energie leveren.", "In Zwitserland is het op zondag verboden om gras te maaien of de was buiten op te hangen in veel gemeenten.", "Een octopus heeft smaakpapillen op al zijn acht tentakels.", "Het oudste bekende muziekinstrument ter wereld is een 40.000 jaar oude fluit gemaakt van een vogelbot.", "Een kip kan herinneren en onderscheid maken tussen meer dan 100 verschillende gezichten.", "De gemiddelde wolk drijft met een snelheid van zo'n 50 kilometer per uur door de lucht.", "In Bolivia ligt Salar de Uyuni, de grootste zoutvlakte ter wereld, die bij regen verandert in een gigantische spiegel.", "Een specht heeft een tong die zich om zijn schedel wikkelt om zijn hersenen te beschermen tegen schokken.", "De eerste postzegel ter wereld was de Britse 'Penny Black' uit 1840.", "Een mens verliest gemiddeld 50 tot 100 hoofdharen per dag.", "In Antarctica groeit maar twee soorten bloeiende planten.", "Een goudvis heeft geen maag.", "De uitvinder van de Rubik's Kubus deed er zelf een maand over om zijn eigen puzzel voor het eerst op te lossen.", "Een pauw met de mooiste en grootste staartveren maakt de meeste kans bij vrouwtjes.", "De eerste televisie-uitzending in Nederland was op 2 oktober 1951.", "Een vleermuis is het enige zoogdier dat echt kan vliegen.", "In Singapore is de verkoop en import van kauwgom verboden.", "Een krokodil kan niet kauwen; hij scheurt stukken af en slikt ze heel door.", "De naam 'Titanic' betekent gigantisch, maar het schip had maar drie werkende schoorstenen — de vierde was puur voor de sier.", "Een menselijke niessnelheid kan oplopen tot meer dan 150 kilometer per uur.", "In Canada bestaan er meer meren dan in de rest van de wereld bij elkaar.", "Een panda eet tot wel 14 uur per dag bamboe.", "De eerste telefoon had geen bel, dus de beller moest eerst hard tegen de hoorn tikken of fluiten.", "Een zeekomkommer kan zijn eigen ingewanden uitspugen om vijanden af te schrikken en groeit ze daarna weer terug.", "De kleur blauw was in de oudheid zo zeldzaam in pigmentvorm dat veel oude talen geen apart woord voor blauw hadden.", "Een cheetah kan in drie seconden optrekken van 0 naar 100 kilometer per uur.", "In Iceland hebben mensen geen traditionele achternamen, maar gebruiken ze de voornaam van hun vader of moeder gevolgd door -son of -dóttir.", "Een muis kan zich door een gaatje wurmen dat net zo klein is als een balpen.", "De eerste astronauten op de maan moesten na terugkomst op aarde een douaneformulier invullen.", "Een boom kan via ondergrondse schimmelnetwerken voedingsstoffen en waarschuwingen delen met andere bomen.", "Het woord 'salade' komt van het Latijnse 'sal', wat zout betekent.", "Een zwaan heeft meer dan 25.000 veren op zijn lichaam.", "In de ruimte worden astronauten tot wel 5 centimeter langer doordat hun wervelkolom ontspant zonder zwaartekracht.", "De eerste roltrap werd in 1896 neergezet als kermisattractie op Coney Island.", "Een tijger heeft niet alleen strepen op zijn vacht, maar ook op zijn huid.", "In Denemarken is een brug die onder water duikt in een tunnel zodat schepen en vliegtuigen er niet door gehinderd worden.", "Een giraf kan zijn eigen oren schoonmaken met zijn 50 centimeter lange tong.", "De gemiddelde bliksemflits is maar zo dik als een duim.", "In Japan zijn treinen zo punctueel dat een vertraging van één minuut al wordt gezien als nieuws.", "Een kangoeroe kan pas springen als zijn staart de grond raakt voor balans.", "Het eerste boek dat ooit met losse letters werd gedrukt was de Gutenbergbijbel rond 1455.", "Een bijenkoningin kan tot wel 2.000 eitjes per dag leggen.", "De eerste GPS-satellieten werden in de jaren 70 gelanceerd voor het Amerikaanse leger.", "Een pelikaan kan meer dan 10 liter water in zijn snavelzak houden.", "In 1969 was de computer aan boord van de Apollo 11 minder krachtig dan een moderne rekenmachine.", "Een wasbeer maakt zijn eten vaak nat omdat water zijn tastzin in zijn voorpoten versterkt.", "De langste plaatsnaam ter wereld ligt in Nieuw-Zeeland en telt 85 letters.", "Een kikker moet zijn ogen dichtknijpen om voedsel door te slikken omdat zijn oogballen het eten naar beneden duwen.", "De uitvinder van de Frisbee werd na zijn dood verwerkt in een limited-edition Frisbee.", "Een flamingo wordt grijs geboren; hij wordt pas roze door de garnalen en algen die hij eet.", "In het midden van de 19e eeuw was aluminium duurder dan goud.", "Een slak kan over het scherp van een scheermes kruipen zonder zichzelf te snijden dankzij zijn slijmlaag.", "De eerste sms ter wereld werd verstuurd op 3 december 1992 en luidde 'Merry Christmas'.", "Een ijsbeer ruikt een zeehond op meer dan 30 kilometer afstand.", "De maan heeft geen dampkring, waardoor voetstappen van astronauten er miljoenen jaren blijven staan.", "Een dolfijn kan geluiden horen die tien keer hoger zijn dan wat een mens kan waarnemen.", "In Griekenland is het dragen van hoge hakken verboden op sommige oude archeologische vindplaatsen om de stenen te beschermen.", "Een luiaard beweegt zo langzaam dat er algen op zijn vacht groeien, wat hem extra camouflage geeft.", "De eerste camera had een belichtingstijd van acht uur voor één enkele foto.", "Een honingdas staat in het Guinness Book of Records als het meest onverschrokken dier ter wereld.", "In Monaco is het inwoners verboden om zelf te gokken in het beroemde casino van Monte Carlo.", "Een mens kan niet tegelijk ademen en slikken.", "De uitvinder van de suikerspin was een tandarts genaamd William Morrison.", "Een uil kan zijn kop niet 360 graden draaien, maar wel 270 graden.", "De eerste olympische medailles van puur goud werden uitgereikt in 1912.", "Een walrus gebruikt zijn slagtanden om zichzelf uit het ijskoude water op het ijs te hijsen.", "In het heelal zijn er meer sterren dan zandkorrels op alle stranden van de aarde samen.", "Een kameleon-tong kan twee keer zo lang zijn als zijn eigen lichaam.", "De naam 'Sandwich' komt van de graaf van Sandwich, die vlees tussen twee sneetjes brood at zodat hij door kon kaarten.", "Een adelaar kan een konijn zien lopen vanaf meer dan drie kilometer hoogte.", "In Bhutan wordt niet het bruto binnenlands product gemeten, maar het Bruto Nationaal Geluk.", "Een octopus heeft blauw bloed omdat het koper bevat in plaats van ijzer.", "De eerste film met geluid was 'The Jazz Singer' uit 1927.", "Een eekhoorn kan vallen vanaf 30 meter hoogte zonder gewond te raken.", "In Nederland zijn er meer fietsen dan inwoners.", "Een kogelvis kan zichzelf opblazen tot drie keer zijn normale grootte.", "De oudste boom ter wereld is een dennenboom in Californië van bijna 5.000 jaar oud.", "Een pauw kan vliegen, ondanks zijn enorme staart.", "De eerste kredietkaart werd bedacht nadat een zakenman zijn portemonnee vergat tijdens een etentje in New York.", "Een kameel kan in tien minuten meer dan 100 liter water opdrinken.", "In Zwitserland is elk huis verplicht toegang te hebben tot een atoomschuilkelder.", "Een vliegende vis kan tot wel 200 meter boven het water zweven.", "De menselijke maag maakt elke drie tot vier dagen een nieuwe slijmlaag aan zodat hij zichzelf niet verteert.", "In 1903 duurde de allereerste gemotoriseerde vlucht van de gebroeders Wright slechts 12 seconden.", "Een zeehond kan onder water slapen en komt automatisch naar boven om adem te halen zonder wakker te worden.", "De naam 'Wikipedia' is een samenvoeging van het Hawaiiaanse woord 'wiki' (snel) en encyclopedie.", "Een krokodil heeft de krachtigste beet van alle dieren op aarde.", "In Noorwegen wordt kerstavond door veel gezinnen gevierd met het verstoppen van bezems zodat heksen ze niet stelen.", "Een duif kan zichzelf herkennen in een spiegel.", "De eerste tandenborstel met nylon haren werd pas in 1938 op de markt gebracht.", "Een nijlpaard kan onder water tot vijf minuten zijn adem inhouden.", "In de ruimte huilen astronauten zonder dat de tranen naar beneden rollen; ze blijven als waterbolletjes op hun ogen zitten.", "Een kreeft groeit zijn hele leven door en wordt niet zwakker naarmate hij ouder wordt.", "De eerste rol film in een bioscoop werd vertoond door de gebroeders Lumière in Parijs in 1895.", "Een vogelspin kan wel twee jaar zonder eten overleven.", "In Nieuw-Zeeland wonen ongeveer vijf keer zoveel schapen als mensen.", "Een zeeschildpad keert vaak terug naar precies hetzelfde strand waar hij geboren is om zelf eieren te leggen.", "De uitvinder van de vaatwasser, Josephine Cochrane, bedacht het apparaat omdat haar bedienden haar dure servies braken.", "Een mens heeft unieke oorafdrukken, net zoals vingerafdrukken.", "In 1958 werd de eerste hartpacemaker geïmplanteerd in Zweden.", "Een toekan heeft een enorme snavel die van binnen bijna helemaal hol en vederlicht is.", "De kleur geel en rood samen wekken eetlust op, daarom gebruiken veel fastfoodketens die kleuren.", "Een luipaard kan een prooi die zwaarder is dan hijzelf mee een boom in slepen.", "In het midden van de 17e eeuw waren tulpenbollen in Nederland soms meer waard dan een grachtenpand in Amsterdam.", "Een kip legt meer eieren als ze naar rustige muziek luistert.", "De eerste satelliet in een baan om de aarde was Spoetnik 1 in 1957.", "Een stokstaartje gebruikt zijn zwarte oogringen als natuurlijke zonnebril tegen de felle woestijnzon.", "In Italië bestaat een fontein waar 24 uur per dag gratis rode wijn uit stroomt voor pelgrims.", "Een walvishaai is de grootste vis ter wereld en kan tot 18 meter lang worden.", "De eerste computermuis was gemaakt van hout.", "Een flamingo kan slapen terwijl hij op één poot staat zonder om te vallen.", "In Groenland ligt het grootste nationale park ter wereld, groter dan de meeste landen.", "Een albatros kan urenlang vliegen zonder één keer met zijn vleugels te slaan.", "De menselijke pink zorgt voor ongeveer 50% van de grijpkracht van je hele hand.", "In 1816 was er een 'jaar zonder zomer' door een enorme vulkaanuitbarsting in Indonesië.", "Een krab heeft zijn tanden in zijn maag zitten.", "De eerste wolkenkrabber ter wereld stond in Chicago en had slechts tien verdiepingen.", "Een pinguïn kan tot wel twee meter hoog uit het water springen om op het ijs te landen.", "In Japan bestaat een eiland dat volledig wordt bewoond door honderden tamme konijnen (Okunoshima).", "Een menselijk skelet vernieuwt zichzelf ongeveer elke tien jaar volledig.", "De naam 'Spa' voor bronwater komt van het Belgische kuuroord Spa.", "Een neushoorn-hoorn is niet gemaakt van bot, maar van keratine — hetzelfde materiaal als je vingernagels.", "In 1928 ontdekte Alexander Fleming bij toeval penicilline door een beschimmelde petrischaal.", "Een eend heeft drie oogleden per oog.", "De eerste autogordel met driepuntsbevestiging werd in 1959 uitgevonden door Volvo, die het patent gratis deelde om levens te redden.", "Een koraalrif is een levend organisme dat vanuit de ruimte zichtbaar is.", "In Thailand wordt elk jaar een speciaal buffet georganiseerd voor duizenden apen.", "Een reuzeninktvis heeft ogen zo groot als een basketbal.", "De eerste elektrische stofzuiger uit 1901 was zo groot dat hij door paarden door de straat moest worden getrokken.", "Een bij kan met een snelheid van ongeveer 25 kilometer per uur vliegen.", "Je weet nu 300 unieke feitjes — genoeg om elke pubquiz of verjaardag te domineren!"];


function releaseGameWebGL() {
  const release = window._releaseGameWebGL;
  window._releaseGameWebGL = null;
  if (release) release();
}
function trackGameWebGL(renderer, scene, canvas, onLost) {
  releaseGameWebGL();
  const lost = event => { event.preventDefault(); releaseGameWebGL(); onLost(); };
  canvas.addEventListener('webglcontextlost', lost);
  window._releaseGameWebGL = () => {
    canvas.removeEventListener('webglcontextlost', lost);
    const geometries = new Set(), materials = new Set(), textures = new Set();
    scene.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      const list = Array.isArray(object.material) ? object.material : [object.material];
      list.forEach(material => {
        if (!material) return;
        materials.add(material);
        if (material.map) textures.add(material.map);
      });
    });
    textures.forEach(texture => texture.dispose());
    materials.forEach(material => material.dispose());
    geometries.forEach(geometry => geometry.dispose());
    renderer.dispose();
    renderer.forceContextLoss?.();
  };
}

function initKrokodil(roomMirror = false) {
  clearActiveTimers();
  releaseGameWebGL();
  const totalTeeth = 10;
  let teethLeft = totalTeeth;
  let badTooth = Math.floor(Math.random() * totalTeeth);
  let snapped = false;
  const fishRound = String(Date.now()) + Math.random().toString(36).slice(2);
  let isDragging = false;
  let dragMoved = false;
  let dragStartX = 0;
  let prevX = 0;

  function updateHeader(msgHtml) {
    const p = currentPlayer();
    const pill = document.getElementById('croc-turn-pill');
    if (pill) {
      pill.innerHTML = `
        <span>${p.avatar}</span>
        <span>Beurt: <strong>${p.name}</strong></span>
        <span style="color:var(--neon-cyan);font-weight:900;">• ${teethLeft}/${totalTeeth} tanden</span>
        <span class="mode-tag ${state.mode}">${state.mode === 'punten' ? '🏆 PUNTEN' : '🍻 DRANKSPEL'}</span>
      `;
    }
    const badge = document.getElementById('croc-top-badge');
    if (badge) {
      badge.textContent = snapped ? '💥 HAP! De goudvis beet!' : `🦷 Tik op een tand (${teethLeft} over)`;
    }
    if (msgHtml) {
      const msgEl = document.getElementById('croc-msg');
      if (msgEl) msgEl.innerHTML = msgHtml;
    }
  }

  document.getElementById('game-stage').innerHTML = `
    <div id="croc-turn-pill" class="turn-pill" style="border-color:rgba(255,255,255,0.16);"></div>

    <div id="croc-stage" class="canvas-stage" style="border:1.5px solid rgba(245,158,11,0.48);background:radial-gradient(circle at 50% 42%, #30200b 0%, #06080d 78%);">
      <div id="croc-top-badge" style="position:absolute;top:12px;left:50%;transform:translateX(-50%);background:rgba(12,16,22,0.88);border:1.5px solid rgba(245,158,11,0.65);color:#f3f4f6;padding:6px 14px;border-radius:999px;font-size:0.78rem;font-weight:800;white-space:nowrap;z-index:4;box-shadow:0 4px 14px rgba(0,0,0,0.6);">
        🦷 Tik op een tand (10 over)
      </div>

      <canvas id="croc-canvas"></canvas>

      <div style="position:absolute;bottom:12px;left:50%;transform:translateX(-50%);background:rgba(12,16,22,0.88);border:1.5px solid rgba(0,245,212,0.45);color:#cbd5e1;padding:6px 14px;border-radius:999px;font-size:0.74rem;font-weight:800;white-space:nowrap;z-index:4;box-shadow:0 4px 14px rgba(0,0,0,0.6);">
        🔄 Sleep met je vinger om de schijf 360° te draaien
      </div>
    </div>

    <div id="croc-msg" style="background:rgba(13,18,28,0.92);border:1.5px solid rgba(0,245,212,0.55);border-radius:18px;padding:11px 14px;font-size:0.84rem;font-weight:800;text-align:center;color:#f8fafc;box-shadow:0 0 18px rgba(0,245,212,0.14);">
      ${currentPlayer().avatar} ${currentPlayer().name} begint! Draai de goudvis of tik op een tand.
    </div>

    <div class="btn-row">
      <button class="sub-btn" style="background:rgba(255,255,255,0.06);border-color:rgba(255,255,255,0.16);font-weight:700;" onclick="initKrokodil()">Nieuwe Ronde 🔄</button>
      <button class="sub-btn" style="background:rgba(255,255,255,0.06);border-color:rgba(255,255,255,0.16);font-weight:700;" onclick="openRules('krokodil')">📖 Blub Bijt-info</button>
    </div>
  `;

  updateHeader();

  const wrap = document.getElementById('croc-stage');
  const canvas = document.getElementById('croc-canvas');
  const teeth = [];
  const touchTeeth = Array.from({ length: totalTeeth }, (_, index) => ({ userData: { index, pressed: false, targetY: 0 } }));
  const touchGrid = document.createElement('div');
  touchGrid.className = 'fish-touch-teeth fish-live-teeth';
  touchGrid.setAttribute('aria-label', 'Kies een tand');
  for (let i = 0; i < totalTeeth; i++) {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = '🦷';
    button.dataset.fishTooth = String(i);
    button.setAttribute('aria-label', 'Tand ' + (i + 1));
    button.onclick = () => window.pressFishTooth?.(i);
    touchGrid.appendChild(button);
  }
  window.pressFishTooth = i => {
    if (!Number.isInteger(i) || i < 0 || i >= totalTeeth || snapped || touchTeeth[i].userData.pressed) return;
    if (roomMirror) {
      const room = window.roomEngine;
      if (!room?.connected || document.getElementById('game-stage')?.dataset.turnLocked === 'true') return;
      room.submitAction({ type: 'fish', index: i }).catch(() => showToast('Zet doorsturen is niet gelukt. Probeer opnieuw.'));
      return;
    }
    pressFishTooth(touchTeeth[i]);
  };
  function publishFishState() {
    const room = window.roomEngine;
    if (roomMirror || !room?.connected || !window.roomSession?.isHost) return;
    const loser = snapped ? currentPlayer() : null;
    const data = { round: fishRound, epoch: room.gameEpoch, pressed: touchTeeth.filter(t => t.userData.pressed).map(t => t.userData.index), snapped,
      loser: loser ? { name: loser.name, avatar: loser.avatar } : null };
    room.writeSessionChild('fishState', data).catch(() => {});
  }
  if (roomMirror) {
    window.applyRoomFishState = data => {
      if (!data || !Array.isArray(data.pressed)) return;
      touchTeeth.forEach(t => {
        const i = t.userData.index, pressed = data.pressed.includes(i);
        t.userData.pressed = pressed;
        const button = touchGrid.querySelector('[data-fish-tooth="' + i + '"]');
        if (button) button.disabled = pressed || Boolean(data.snapped);
        if (teeth[i]) { teeth[i].userData.pressed = pressed; teeth[i].userData.targetY = pressed ? 0.14 : 0.34; }
      });
      teethLeft = totalTeeth - data.pressed.length;
      snapped = Boolean(data.snapped);
      updateHeader(snapped ? '💥 HAP! ' + (data.loser?.name || 'Speler') + ' heeft verloren.' : 'Kies een vrije tand als je aan de beurt bent.');
      if (snapped && !document.getElementById('croc-loser-banner')) {
        const banner = document.createElement('div');
        banner.id = 'croc-loser-banner';
        banner.style.cssText = 'position:fixed;inset:18px;z-index:70;background:rgba(15,17,30,.97);border:2px solid #ff2a85;border-radius:26px;padding:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;';
        const title = document.createElement('strong');
        title.style.cssText = 'font-size:2rem;color:#fee440';
        title.textContent = '🐠💥 ' + (data.loser?.avatar || '') + ' ' + (data.loser?.name || 'Speler') + ' heeft verloren!';
        const hint = document.createElement('div');
        hint.textContent = 'Wacht op de nieuwe ronde van de spelleider.';
        banner.append(title, hint);
        document.getElementById('game-stage')?.appendChild(banner);
      }
    };
  } else {
    publishFishState();
  }
  function mountFishFallback() {
    canvas.style.display = 'none';
    const panel = document.createElement('div');
    panel.className = 'fish-touch-fallback';
    if (wrap.querySelector('.fish-touch-fallback')) return;
    panel.innerHTML = '<div class="fish-touch-icon">🐠</div><small>3D is niet beschikbaar. Tik op een tand.</small>';
    panel.appendChild(touchGrid);
    wrap.appendChild(panel);
  }

  function pressFishTooth(tooth) {
      if (!tooth || tooth.userData.pressed) return;
      if (snapped) return;
      tooth.userData.pressed = true;
      tooth.userData.targetY = 0.14;
      const index = tooth.userData.index;
      const button = touchGrid.querySelector('[data-fish-tooth="' + index + '"]');
      if (button) button.disabled = true;
      if (teeth[index]) { teeth[index].userData.pressed = true; teeth[index].userData.targetY = 0.14; }
      teethLeft--;

      if (tooth.userData.index === badTooth) {
        snapped = true;
        playExplosionSound();
        const loser = currentPlayer();
        const penaltyTxt = state.mode === 'punten'
          ? `${loser.name} krijgt +3 strafpunten!`
          : `${loser.name} neemt 3 slokken!`;
        if (state.mode === 'punten') loser.score += 3;
        updateHeader(`💥 <strong>HAP!!</strong> Rotte kies geraakt! ${penaltyTxt}`);
        if (!document.getElementById('croc-loser-banner')) {
          const banner = document.createElement('div');
          banner.id = 'croc-loser-banner';
          banner.style.cssText = 'position:fixed;inset:18px;z-index:70;background:rgba(15,17,30,0.97);border:2px solid #ff2a85;border-radius:26px;padding:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,0.9);';
          banner.innerHTML = `
            <div style="font-size:4rem;">🐠💥</div>
            <div style="font-size:0.8rem;font-weight:900;color:#ff85b8;letter-spacing:1.2px;text-transform:uppercase;">VERLOREN!</div>
            <div style="font-family:Fredoka,sans-serif;font-size:2rem;color:#fee440;">${loser.avatar} ${loser.name}</div>
            <div style="font-family:Fredoka,sans-serif;font-size:1.25rem;color:#fff;">${penaltyTxt}</div>
            <button class="primary-btn cyan" data-room-host-only="true" style="margin-top:8px;max-width:260px;" onclick="document.getElementById('croc-loser-banner')?.remove();initKrokodil();">Opnieuw Spelen 🔄</button>
          `;
          document.getElementById('game-stage')?.appendChild(banner);
        }
        publishFishState();
        if (window.roomEngine?.connected && window.roomSession?.isHost) window.roomEngine.publishTurn().catch(() => {});
      } else {
        playTone(740, 'triangle', 0.11);
        nextTurn();
        const nxt = currentPlayer();
        updateHeader(`✅ Veilige tand! Nu is ${nxt.avatar} <strong>${nxt.name}</strong> aan de beurt.`);
        publishFishState();
      }
  }


  if (!window.THREE) { mountFishFallback(); return; }

  const W = wrap.clientWidth || 340;
  const H = wrap.clientHeight || 360;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);
  camera.position.set(0, 3.35, 6.45);
  camera.lookAt(0, 0.38, 0.35);

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (error) { mountFishFallback(); return; }
  trackGameWebGL(renderer, scene, canvas, () => { clearActiveTimers(); mountFishFallback(); });
  renderer.setPixelRatio(window.roomEngine?.connected
    ? Math.min(window.devicePixelRatio || 1, 1.35)
    : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H);

  // Warme studio-belichting voor de glanzende gouden speelgoedvis.
  scene.add(new THREE.HemisphereLight(0xfff2d1, 0x21150b, 0.56));
  const keyLight = new THREE.DirectionalLight(0xfff5dc, 0.8);
  keyLight.position.set(3.5, 8.5, 6.5);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xffb84d, 0.36);
  fillLight.position.set(-5, 4, 3);
  scene.add(fillLight);

  const pinkGlow = new THREE.PointLight(0xff2a85, 0.85, 6.5);
  pinkGlow.position.set(0, -0.25, 2.55);
  scene.add(pinkGlow);

  const crocGroup = new THREE.Group();
  crocGroup.rotation.y = -0.42;
  scene.add(crocGroup);

  // 1. RONDE DRAAISCHIJF MET CYAN NEON RING
  const baseDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(2.85, 3.0, 0.34, 48),
    new THREE.MeshStandardMaterial({ color: 0x151b28, metalness: 0.35, roughness: 0.42 })
  );
  baseDisc.position.y = -0.82;
  crocGroup.add(baseDisc);

  const neonRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.86, 0.06, 16, 64),
    new THREE.MeshStandardMaterial({ color: 0x00f5d4, emissive: 0x00c9a7, emissiveIntensity: 0.75, roughness: 0.2 })
  );
  neonRing.rotation.x = Math.PI / 2;
  neonRing.position.y = -0.64;
  crocGroup.add(neonRing);

  for (let m = 0; m < 12; m++) {
    const ang = (m / 12) * Math.PI * 2;
    const tickMat = new THREE.MeshStandardMaterial({
      color: m === 0 ? 0xfee440 : 0x38bdf8,
      emissive: m === 0 ? 0xf59e0b : 0x0284c7,
      emissiveIntensity: 0.65
    });
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.32), tickMat);
    tick.position.set(Math.sin(ang) * 2.52, -0.63, Math.cos(ang) * 2.52);
    tick.rotation.y = ang;
    crocGroup.add(tick);
  }

  // Speelgoedmaterialen voor een goudvis met een open bek en porseleinen tanden.
  const goldPlastic = new THREE.MeshPhongMaterial({ color: 0xf5a623, shininess: 72, specular: 0xffe6a3 });
  const goldShade = new THREE.MeshPhongMaterial({ color: 0xd97706, shininess: 58, specular: 0xffd166 });
  const bellyGold = new THREE.MeshPhongMaterial({ color: 0xffd166, shininess: 44, specular: 0xfff0b3 });
  const gumRed = new THREE.MeshPhongMaterial({ color: 0xb01222, shininess: 30, specular: 0x692930 });
  const throatDarkRed = new THREE.MeshPhongMaterial({ color: 0x8f0d1a, shininess: 45 });
  const toothWhite = new THREE.MeshPhongMaterial({ color: 0xe8ecf2, shininess: 28, specular: 0x4a5260 });
  const nostrilDark = new THREE.MeshPhongMaterial({ color: 0x26292e, shininess: 35 });
  const irisPurple = new THREE.MeshPhongMaterial({ color: 0xe87516, shininess: 80 });
  const pupilBlack = new THREE.MeshPhongMaterial({ color: 0x14151a, shininess: 120 });

  // Helper: U-vormige extrusie voor onderkaak, tandvlees en bovenkaak
  function createUShapeExtrude(width, straightLen, depth, bevelSize) {
    const hw = width / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(-hw, straightLen);
    shape.absarc(0, straightLen, hw, Math.PI, 0, true);
    shape.lineTo(hw, 0);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth,
      bevelEnabled: true,
      bevelSegments: 6,
      steps: 1,
      bevelSize: bevelSize,
      bevelThickness: bevelSize
    });
    geo.rotateX(Math.PI / 2); // Ligt nu vlak in XZ-vlak, neus wijst naar +Z
    return geo;
  }

  // 2. GOUDVIS-LICHAAM, VINNEN EN ONDERLIP
  const lowerJawGroup = new THREE.Group();
  lowerJawGroup.position.set(0, -0.34, -0.25);
  crocGroup.add(lowerJawGroup);

  // Ronde, goudkleurige speelgoedvis achter de open bek.
  const fishBody = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 32), goldPlastic);
  fishBody.scale.set(1.34, 1.02, 1.34);
  fishBody.position.set(0, 0.37, -0.68);
  lowerJawGroup.add(fishBody);

  const fishBelly = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 28), bellyGold);
  fishBelly.scale.set(1.00, 0.54, 1.02);
  fishBelly.position.set(0, -0.13, -0.47);
  lowerJawGroup.add(fishBelly);

  // De onderlip blijft openstaan zodat de tanden goed zichtbaar zijn.
  const lowerOuterGeo = createUShapeExtrude(2.02, 0.98, 0.32, 0.11);
  const lowerOuterMesh = new THREE.Mesh(lowerOuterGeo, goldPlastic);
  lowerOuterMesh.position.set(0, 0.12, 0);
  lowerJawGroup.add(lowerOuterMesh);

  const innerRedGeo = createUShapeExtrude(1.78, 0.91, 0.16, 0.06);
  const innerRedMesh = new THREE.Mesh(innerRedGeo, gumRed);
  innerRedMesh.position.set(0, 0.24, 0.04);
  lowerJawGroup.add(innerRedMesh);

  const tonguePad = new THREE.Mesh(new THREE.SphereGeometry(0.48, 24, 18), throatDarkRed);
  tonguePad.scale.set(1.15, 0.12, 1.5);
  tonguePad.position.set(0, 0.30, 0.86);
  lowerJawGroup.add(tonguePad);

  [-1.12, 1.12].forEach(hx => {
    const hingeOuter = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), goldShade);
    hingeOuter.scale.set(0.42, 1, 1.12);
    hingeOuter.position.set(hx, 0.26, 0.04);
    lowerJawGroup.add(hingeOuter);
  });

  // Gespleten staartvin, rugvin en twee zijvinnen maken de goudvis herkenbaar.
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.bezierCurveTo(-0.26, 0.10, -0.58, 0.72, -1.02, 0.88);
  tailShape.bezierCurveTo(-1.22, 0.94, -1.13, 0.45, -0.72, 0.08);
  tailShape.bezierCurveTo(-1.10, 0.06, -1.34, 0.02, -1.42, 0);
  tailShape.bezierCurveTo(-1.34, -0.02, -1.10, -0.06, -0.72, -0.08);
  tailShape.bezierCurveTo(-1.13, -0.45, -1.22, -0.94, -1.02, -0.88);
  tailShape.bezierCurveTo(-0.58, -0.72, -0.26, -0.10, 0, 0);
  tailShape.closePath();
  const tailFin = new THREE.Mesh(new THREE.ExtrudeGeometry(tailShape, { depth: 0.16, bevelEnabled: true, bevelSegments: 5, bevelSize: 0.06, bevelThickness: 0.05 }), new THREE.MeshPhongMaterial({ color: 0xf97316, shininess: 62, specular: 0xffd166, side: THREE.DoubleSide }));
  tailFin.position.set(0, 0.37, -1.82);
  lowerJawGroup.add(tailFin);

  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(-0.62, 0);
  dorsalShape.bezierCurveTo(-0.50, 0.26, -0.44, 0.68, -0.18, 0.73);
  dorsalShape.bezierCurveTo(0.02, 0.76, 0.02, 0.42, 0.20, 0.38);
  dorsalShape.bezierCurveTo(0.38, 0.34, 0.42, 0.62, 0.52, 0.56);
  dorsalShape.bezierCurveTo(0.65, 0.48, 0.62, 0.20, 0.66, 0);
  dorsalShape.closePath();
  const dorsalFin = new THREE.Mesh(new THREE.ExtrudeGeometry(dorsalShape, { depth: 0.13, bevelEnabled: true, bevelSegments: 5, bevelSize: 0.05, bevelThickness: 0.04 }), new THREE.MeshPhongMaterial({ color: 0xef6c12, shininess: 62, specular: 0xffd166, side: THREE.DoubleSide }));
  dorsalFin.position.set(0, 1.02, -0.82);
  lowerJawGroup.add(dorsalFin);

  const sideFinShape = new THREE.Shape();
  sideFinShape.moveTo(0, 0.06);
  sideFinShape.bezierCurveTo(-0.18, 0.34, -0.82, 0.62, -0.88, 0.30);
  sideFinShape.bezierCurveTo(-0.91, 0.12, -0.60, 0.03, -0.49, 0);
  sideFinShape.bezierCurveTo(-0.64, -0.12, -0.86, -0.45, -0.66, -0.51);
  sideFinShape.bezierCurveTo(-0.38, -0.57, -0.12, -0.18, 0, -0.08);
  sideFinShape.closePath();
  [-1, 1].forEach(side => {
    const fin = new THREE.Mesh(new THREE.ExtrudeGeometry(sideFinShape, { depth: 0.11, bevelEnabled: true, bevelSegments: 5, bevelSize: 0.045, bevelThickness: 0.035 }), new THREE.MeshPhongMaterial({ color: 0xf97316, shininess: 62, specular: 0xffd166, side: THREE.DoubleSide }));
    fin.rotation.y = side * Math.PI / 2;
    fin.position.set(side * 1.13, 0.28, -0.38);
    lowerJawGroup.add(fin);
  });

  // Drie gebogen kieuwlijntjes aan beide zijden.
  [-1, 1].forEach(side => {
    for (let g = 0; g < 3; g++) {
      const gill = new THREE.Mesh(new THREE.TorusGeometry(0.30 - g * 0.025, 0.022, 8, 24, Math.PI * 0.78), goldShade);
      gill.rotation.y = side * Math.PI / 2;
      gill.rotation.z = Math.PI * 0.12;
      gill.position.set(side * 1.12, 0.28, -0.12 - g * 0.12);
      lowerJawGroup.add(gill);
    }
  });

  // 3. GOUDKLEURIGE BOVENKOP, BOLLE OGEN EN BEWEGENDE BOVENLIP
  const upperHeadPivot = new THREE.Group();
  upperHeadPivot.position.set(0, 0.22, -0.05);
  const openAngle = -0.46;
  upperHeadPivot.rotation.x = openAngle;
  lowerJawGroup.add(upperHeadPivot);

  const fishHead = new THREE.Mesh(new THREE.SphereGeometry(1.0, 40, 32), goldPlastic);
  fishHead.scale.set(1.16, 0.96, 0.92);
  fishHead.position.set(0, 0.56, -0.25);
  upperHeadPivot.add(fishHead);

  // Bolle wangen en een korte, ronde kop geven het silhouet een echte goudvisvorm.
  [-1, 1].forEach(side => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.45, 28, 22), bellyGold);
    cheek.scale.set(0.74, 0.82, 0.60);
    cheek.position.set(side * 0.73, 0.43, 0.35);
    upperHeadPivot.add(cheek);
  });

  const upperLipGeo = createUShapeExtrude(2.0, 0.96, 0.26, 0.11);
  const upperLip = new THREE.Mesh(upperLipGeo, goldPlastic);
  upperLip.position.set(0, 0.30, 0.02);
  upperHeadPivot.add(upperLip);

  const palateGeo = createUShapeExtrude(1.72, 0.88, 0.07, 0.035);
  const palateMesh = new THREE.Mesh(palateGeo, throatDarkRed);
  palateMesh.position.set(0, 0.12, 0.07);
  upperHeadPivot.add(palateMesh);

  // Kleine neusgaatjes boven de lip.
  [-0.20, 0.20].forEach(nx => {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 12), nostrilDark);
    nostril.scale.set(1.25, 0.42, 0.7);
    nostril.position.set(nx, 0.51, 0.82);
    upperHeadPivot.add(nostril);
  });

  // Grote, vriendelijke goudvisogen aan weerszijden van de kop.
  [-0.72, 0.72].forEach(ex => {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.43, 26, 22), goldShade);
    socket.scale.set(0.78, 1.02, 0.9);
    socket.position.set(ex, 0.99, 0.02);
    upperHeadPivot.add(socket);

    const eyeball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 26, 22), toothWhite);
    eyeball.scale.set(0.78, 1.0, 0.72);
    eyeball.position.set(ex * 1.02, 1.0, 0.29);
    upperHeadPivot.add(eyeball);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.21, 22, 18), irisPurple);
    iris.scale.set(0.82, 1, 0.58);
    iris.position.set(ex * 1.04, 0.99, 0.46);
    upperHeadPivot.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 18), pupilBlack);
    pupil.position.set(ex * 1.05, 0.98, 0.55);
    upperHeadPivot.add(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 12), toothWhite);
    glint.position.set(ex * 1.05 - 0.05, 1.05, 0.60);
    upperHeadPivot.add(glint);
  });

  // 4. 10 AFGERONDE WITTE TANDEN IN DE OPEN VISSENBEK
  for (let i = 0; i < totalTeeth; i++) {
    const t = i / (totalTeeth - 1);
    const angle = -1.27 + t * 2.54;
    const tx = Math.sin(angle) * 0.72;
    const tz = 0.62 + Math.cos(angle) * 0.72;

    const toothGroup = new THREE.Group();
    const baseCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.22, 18), toothWhite);
    const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), toothWhite);
    topCap.scale.set(1, 0.72, 1);
    topCap.position.y = 0.11;
    toothGroup.add(baseCyl);
    toothGroup.add(topCap);

    toothGroup.position.set(tx, 0.34, tz);
    toothGroup.scale.setScalar(1.35); // Grotere raakvlakken voor tikken op telefoons.
    toothGroup.userData = { index: i, pressed: false, targetY: 0.34 };
    baseCyl.userData.parentTooth = toothGroup;
    topCap.userData.parentTooth = toothGroup;

    lowerJawGroup.add(toothGroup);
    teeth.push(toothGroup);
  }
  lowerJawGroup.scale.setScalar(1.12); // De goudvis vult het mobiele speelvlak iets beter.
  // 5. DRAAIEN + TAND INDRUKKEN
  canvas.addEventListener('pointerdown', (e) => {
    try { canvas.setPointerCapture(e.pointerId); } catch (error) {}
    isDragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    prevX = e.clientX;
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - prevX;
    if (Math.abs(e.clientX - dragStartX) > 6) dragMoved = true;
    crocGroup.rotation.y += dx * 0.013;
    prevX = e.clientX;
  });

  canvas.addEventListener('pointerup', (e) => {
    const wasClick = isDragging && !dragMoved;
    isDragging = false;
    if (!wasClick || snapped) return;

    const rect = canvas.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(teeth, true);
    if (hits.length > 0) {
      const hitObj = hits[0].object;
      const tooth = hitObj.userData.parentTooth || hitObj.parent;
      window.pressFishTooth(tooth.userData.index);
    }
  });

  canvas.addEventListener('pointercancel', () => { isDragging = false; });

  let targetJawRot = openAngle;
  function animate() {
    if (snapped) targetJawRot = -0.02;
    upperHeadPivot.rotation.x += (targetJawRot - upperHeadPivot.rotation.x) * 0.25;

    teeth.forEach(t => {
      t.position.y += (t.userData.targetY - t.position.y) * 0.28;
    });

    renderer.render(scene, camera);
    requestTrackedAnimationFrame(animate);
  }
  animate();
}

function initKopOfMunt() {
  let pickedSide = 'kop';
  let coinFallback = false;
  let flipping = false;
  let lastResult = null;
  let statusText = 'Kies Kop (Goud) of Munt (Zilver) en tik op de munt!';

  function makeCoinFaceTexture(isHeads) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.clearRect(0, 0, 512, 512);
    const grad = ctx.createRadialGradient(190, 170, 30, 256, 256, 240);
    if (isHeads) {
      grad.addColorStop(0, '#fef9c3');
      grad.addColorStop(0.55, '#facc15');
      grad.addColorStop(1, '#ca8a04');
    } else {
      grad.addColorStop(0, '#f8fafc');
      grad.addColorStop(0.55, '#cbd5e1');
      grad.addColorStop(1, '#94a3b8');
    }

    ctx.beginPath();
    ctx.arc(256, 256, 236, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.lineWidth = 10;
    ctx.strokeStyle = isHeads ? '#eab308' : '#64748b';
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([18, 16]);
    ctx.lineWidth = 7;
    ctx.strokeStyle = isHeads ? '#a16207' : '#475569';
    ctx.beginPath();
    ctx.arc(256, 256, 196, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = '900 72px Fredoka, sans-serif';
    ctx.fillText(isHeads ? 'KOP' : 'MUNT', 256, 255);

    ctx.font = '800 22px Nunito, sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText(isHeads ? 'GOUD • HEADS' : 'ZILVER • TAILS', 256, 294);

    ctx.font = '32px sans-serif';
    ctx.fillText(isHeads ? '👑' : '⚡', 132, 252);

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function renderUI() {
    const isKopSel = pickedSide === 'kop';
    const isMuntSel = pickedSide === 'munt';
    const modeBadge = state.mode === 'punten' ? '🏆 NORMAAL' : '🍻 DRANK';

    document.getElementById('game-stage').innerHTML = `
      <div class="turn-pill" style="border-color:rgba(255,255,255,0.16);">
        <span>🪙</span>
        <span><strong>Kop of Munt</strong></span>
        <span class="mode-tag ${state.mode}" style="background:${state.mode === 'punten' ? 'rgba(0,245,212,0.2)' : 'rgba(255,42,133,0.25)'};color:${state.mode === 'punten' ? '#00f5d4' : '#ff85b8'};">${modeBadge}</span>
      </div>

      <div id="coin-stage" onclick="flip3DCoin()" title="Tik op de munt om te flippen" class="canvas-stage" style="cursor:pointer;border:1.5px solid rgba(250,204,21,0.35);background:radial-gradient(circle at 50% 48%, #161830 0%, #070810 82%);">
        <div id="coin-top-pill" style="position:absolute;top:14px;left:50%;transform:translateX(-50%);background:rgba(14,16,26,0.9);border:1.5px solid rgba(250,204,21,0.65);color:#fef08a;padding:6px 16px;border-radius:999px;font-size:0.8rem;font-weight:900;white-space:nowrap;z-index:4;box-shadow:0 4px 16px rgba(0,0,0,0.65);">
          ${lastResult ? `✨ UITSLAG: ${lastResult.toUpperCase()}!` : `🪙 Gekozen: ${pickedSide.toUpperCase()} • Tik op munt`}
        </div>

        <canvas id="coin-canvas"></canvas>
      </div>

      <div class="btn-row" style="gap:8px;">
        <button onclick="pickCoinSide('kop')" style="padding:12px 10px;border-radius:16px;font-family:'Fredoka',sans-serif;font-size:0.98rem;font-weight:700;cursor:pointer;border:1.5px solid ${isKopSel ? '#facc15' : 'rgba(255,255,255,0.14)'};background:${isKopSel ? 'linear-gradient(180deg,#fde047,#eab308)' : 'rgba(255,255,255,0.06)'};color:${isKopSel ? '#09090f' : '#ffffff'};box-shadow:${isKopSel ? '0 0 20px rgba(250,204,21,0.35)' : 'none'};">
          👑 KOP (Goud)
        </button>
        <button onclick="pickCoinSide('munt')" style="padding:12px 10px;border-radius:16px;font-family:'Fredoka',sans-serif;font-size:0.98rem;font-weight:700;cursor:pointer;border:1.5px solid ${isMuntSel ? '#e2e8f0' : 'rgba(255,255,255,0.14)'};background:${isMuntSel ? 'linear-gradient(180deg,#f1f5f9,#94a3b8)' : 'rgba(255,255,255,0.06)'};color:${isMuntSel ? '#09090f' : '#ffffff'};box-shadow:${isMuntSel ? '0 0 20px rgba(226,232,240,0.3)' : 'none'};">
          ⚡ MUNT (Zilver)
        </button>
      </div>

      <div id="coin-status-pill" style="background:rgba(20,22,36,0.92);border:1.5px solid rgba(255,255,255,0.14);border-radius:16px;padding:10px 14px;font-size:0.84rem;font-weight:800;text-align:center;color:#f8fafc;">
        ${statusText}
      </div>
    `;

    mount3DCoin();
  }


  function mountCoinFallback(wrap, canvas) {
    canvas.style.display = 'none';
    const coin = document.createElement('div');
    coin.className = 'coin-touch-fallback';
    coin.textContent = lastResult === 'munt' ? '⚡ MUNT' : '👑 KOP';
    wrap.appendChild(coin);
    window.flip3DCoin = () => {
      if (flipping) return;
      flipping = true; coin.classList.add('flipping');
      const outcome = Math.random() < 0.5 ? 'kop' : 'munt';
      setTrackedTimeout(() => {
        flipping = false; lastResult = outcome;
        const curP = currentPlayer();
        if (pickedSide === outcome) {
          playAlarmBellSound();
          if (state.mode === 'punten') { curP.score += 1; statusText = '🎉 ' + outcome.toUpperCase() + '! Goed geraden, +1 punt voor ' + curP.name + '!'; }
          else statusText = '🎉 ' + outcome.toUpperCase() + '! Goed geraden, deel 2 slokken uit!';
        } else { playExplosionSound(); statusText = '💥 ' + outcome.toUpperCase() + '! Helaas, mis geraden.'; }
        nextTurn(); renderUI();
      }, 700);
    };
  }
  function mount3DCoin() {
    releaseGameWebGL();
    const wrap = document.getElementById('coin-stage');
    const canvas = document.getElementById('coin-canvas');
    if (!wrap || !canvas) return;
    if (coinFallback || !window.THREE) { coinFallback = true; mountCoinFallback(wrap, canvas); return; }

    const W = wrap.clientWidth || 340;
    const H = wrap.clientHeight || 340;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 100);
    camera.position.set(0, 3.85, 5.4);
    camera.lookAt(0, 0.05, 0.25);

    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (error) { coinFallback = true; mountCoinFallback(wrap, canvas); return; }
    trackGameWebGL(renderer, scene, canvas, () => { clearActiveTimers(); flipping = false; coinFallback = true; mountCoinFallback(wrap, canvas); });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H);

    scene.add(new THREE.AmbientLight(0xffffff, 0.72));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
    keyLight.position.set(3, 8, 5);
    scene.add(keyLight);

    const cyanGlow = new THREE.PointLight(0x00f5d4, 1.5, 9);
    cyanGlow.position.set(-2.5, -0.3, 1.8);
    scene.add(cyanGlow);

    const arenaMat = new THREE.MeshBasicMaterial({ color: 0x161c33 });
    const arenaDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.55, 0.06, 48), arenaMat);
    arenaDisc.scale.set(1.18, 1, 0.86);
    arenaDisc.position.y = -0.35;
    scene.add(arenaDisc);

    const goldRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.56, 0.032, 16, 64),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    goldRing.rotation.x = Math.PI / 2;
    goldRing.scale.set(1.18, 0.86, 1);
    goldRing.position.y = -0.32;
    scene.add(goldRing);

    const headsTex = makeCoinFaceTexture(true);
    const tailsTex = makeCoinFaceTexture(false);
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.28 });
    const topMat = new THREE.MeshStandardMaterial({ map: headsTex, metalness: 0.35, roughness: 0.35 });
    const botMat = new THREE.MeshStandardMaterial({ map: tailsTex, metalness: 0.35, roughness: 0.35 });

    const coinGroup = new THREE.Group();
    const coinMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.38, 1.38, 0.22, 48),
      [edgeMat, topMat, botMat]
    );
    coinGroup.add(coinMesh);
    scene.add(coinGroup);

    if (lastResult === 'kop') {
      coinMesh.rotation.x = 0;
    } else {
      coinMesh.rotation.x = Math.PI;
    }

    let velY = 0;
    let spinVelX = 0;
    let spinVelY = 0;
    let targetOutcome = lastResult || 'munt';

    window.flip3DCoin = () => {
      if (flipping) return;
      clearActiveTimers();
      flipping = true;
      velY = 0.24;
      spinVelX = 0.45;
      spinVelY = 0.14;
      targetOutcome = Math.random() < 0.5 ? 'kop' : 'munt';
      playTone(740, 'triangle', 0.14);

      const pill = document.getElementById('coin-top-pill');
      if (pill) pill.textContent = '🪙 MUNT IN DE LUCHT...';
      const st = document.getElementById('coin-status-pill');
      if (st) st.textContent = 'De 3D-munt draait hoog de lucht in!';

      function animFlip() {
        coinGroup.position.y += velY;
        velY -= 0.0115;
        coinMesh.rotation.x += spinVelX;
        coinMesh.rotation.y += spinVelY;

        if (coinGroup.position.y <= 0 && velY < 0) {
          coinGroup.position.y = 0;
          flipping = false;
          lastResult = targetOutcome;
          coinMesh.rotation.y = 0;
          coinMesh.rotation.x = targetOutcome === 'kop' ? 0 : Math.PI;
          renderer.render(scene, camera);

          const matched = pickedSide === targetOutcome;
          const curP = currentPlayer();
          if (matched) {
            playAlarmBellSound();
            if (state.mode === 'punten') {
              curP.score += 1;
              statusText = `🎉 HET IS ${targetOutcome.toUpperCase()}! Goed geraden (+1 punt voor ${curP.name})! Tik op de munt voor nog een worp.`;
            } else {
              statusText = `🎉 HET IS ${targetOutcome.toUpperCase()}! Goed geraden — deel 2 slokken uit! Tik op de munt voor nog een worp.`;
            }
          } else {
            playExplosionSound();
            statusText = `💥 HET IS ${targetOutcome.toUpperCase()}! Helaas, mis geraden! Tik op de munt om opnieuw te gooien.`;
          }
          nextTurn();
          renderUI();
          return;
        }

        renderer.render(scene, camera);
        requestTrackedAnimationFrame(animFlip);
      }
      animFlip();
    };

    renderer.render(scene, camera);
  }

  window.pickCoinSide = (side) => {
    if (flipping) return;
    pickedSide = side;
    playTone(620, 'sine', 0.08);
    statusText = `Gekozen: ${side.toUpperCase()}. Tik op de munt om te flippen!`;
    renderUI();
  };

  renderUI();
}

function renderChess() {
  const board = [
    ['♜','♞','♝','♛','♚','♝','♞','♜'],
    ['♟','♟','♟','♟','♟','♟','♟','♟'],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['♙','♙','♙','♙','♙','♙','♙','♙'],
    ['♖','♘','♗','♕','♔','♗','♘','♖']
  ];
  let turn = 'white';
  let sel = null;
  let chessAi = true;
  let gameOverMsg = '';

  const isWhite = p => '♙♖♘♗♕♔'.includes(p);
  const isBlack = p => '♟♜♞♝♛♚'.includes(p);

  function getPseudoMoves(r, c) {
    const piece = board[r][c];
    if (!piece) return [];
    const white = isWhite(piece);
    const moves = [];
    const inside = (rr, cc) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8;
    const isEnemy = (rr, cc) => board[rr][cc] && (white ? isBlack(board[rr][cc]) : isWhite(board[rr][cc]));
    const isEmpty = (rr, cc) => !board[rr][cc];

    if (piece === '♙') {
      if (inside(r-1,c) && isEmpty(r-1,c)) {
        moves.push([r-1,c]);
        if (r === 6 && isEmpty(r-2,c)) moves.push([r-2,c]);
      }
      if (inside(r-1,c-1) && isEnemy(r-1,c-1)) moves.push([r-1,c-1]);
      if (inside(r-1,c+1) && isEnemy(r-1,c+1)) moves.push([r-1,c+1]);
    } else if (piece === '♟') {
      if (inside(r+1,c) && isEmpty(r+1,c)) {
        moves.push([r+1,c]);
        if (r === 1 && isEmpty(r+2,c)) moves.push([r+2,c]);
      }
      if (inside(r+1,c-1) && isEnemy(r+1,c-1)) moves.push([r+1,c-1]);
      if (inside(r+1,c+1) && isEnemy(r+1,c+1)) moves.push([r+1,c+1]);
    } else if (piece === '♘' || piece === '♞') {
      [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr,dc]) => {
        const rr = r+dr, cc = c+dc;
        if (inside(rr,cc) && (isEmpty(rr,cc) || isEnemy(rr,cc))) moves.push([rr,cc]);
      });
    } else if (piece === '♔' || piece === '♚') {
      [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]].forEach(([dr,dc]) => {
        const rr = r+dr, cc = c+dc;
        if (inside(rr,cc) && (isEmpty(rr,cc) || isEnemy(rr,cc))) moves.push([rr,cc]);
      });
    } else {
      const dirs = [];
      if ('♖♜♕♛'.includes(piece)) dirs.push([-1,0],[1,0],[0,-1],[0,1]);
      if ('♗♝♕♛'.includes(piece)) dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
      dirs.forEach(([dr,dc]) => {
        let rr = r+dr, cc = c+dc;
        while (inside(rr,cc)) {
          if (isEmpty(rr,cc)) { moves.push([rr,cc]); }
          else { if (isEnemy(rr,cc)) moves.push([rr,cc]); break; }
          rr += dr; cc += dc;
        }
      });
    }
    return moves;
  }

  function applyMove(r1, c1, r2, c2) {
    const moving = board[r1][c1];
    const target = board[r2][c2];
    board[r2][c2] = moving;
    board[r1][c1] = '';
    if (moving === '♙' && r2 === 0) board[r2][c2] = '♕';
    if (moving === '♟' && r2 === 7) board[r2][c2] = '♛';
    if (target === '♔') gameOverMsg = '🤖 Zwart (AI) slaat de koning en wint!';
    if (target === '♚') gameOverMsg = '🏆 Wit wint door de zwarte koning te slaan!';
  }

  function runBlackAiMove() {
    if (turn !== 'black' || gameOverMsg) return;
    const allMoves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (isBlack(board[r][c])) {
          getPseudoMoves(r, c).forEach(([tr, tc]) => {
            const cap = board[tr][tc];
            const score = cap === '♔' ? 100 : (cap ? 10 : Math.random() * 2);
            allMoves.push({ r1: r, c1: c, r2: tr, c2: tc, score });
          });
        }
      }
    }
    if (allMoves.length === 0) {
      gameOverMsg = '🏆 Wit wint!';
      render();
      return;
    }
    allMoves.sort((a, b) => b.score - a.score);
    const pick = allMoves[0];
    applyMove(pick.r1, pick.c1, pick.r2, pick.c2);
    turn = 'white';
    playTone(520, 'sine', 0.08);
    render();
  }

  window.toggleChessAiMode = () => {
    chessAi = !chessAi;
    playTone(620, 'sine', 0.07);
    render();
  };

  function render() {
    const legal = sel ? getPseudoMoves(sel.r, sel.c) : [];
    let html = '';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const isSel = sel && sel.r === r && sel.c === c;
        const isHint = legal.some(([lr, lc]) => lr === r && lc === c);
        html += `<div class="chess-sq ${(r + c) % 2 === 0 ? 'light' : 'dark'} ${isSel ? 'selected' : ''}" style="${isHint ? 'box-shadow:inset 0 0 0 3px #00e676;' : ''}" onclick="clickChess(${r},${c})">${board[r][c]}</div>`;
      }
    }
    document.getElementById('game-stage').innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
        <div class="turn-pill"><span>♟️ ${gameOverMsg || ('Aan zet: ' + (turn === 'white' ? 'Wit' : (chessAi ? 'Zwart (AI)' : 'Zwart')))}</span></div>
        <button class="preset-chip" onclick="toggleChessAiMode()">${chessAi ? '🤖 Tegen AI: AAN' : '👥 2 Spelers'}</button>
      </div>
      <div style="font-size:0.72rem;color:#cbd5e1;text-align:center;">
        Regels: Tik op een stuk om groene zetten te zien, tik opnieuw op een groen vak om te lopen en sla de koning!
      </div>
      <div class="chess-grid">${html}</div>
      <button class="sub-btn" onclick="renderChess()">Bord Resetten 🔄</button>
    `;
  }

  window.clickChess = (r, c) => {
    if (gameOverMsg) return;
    if (chessAi && turn === 'black') return;
    const piece = board[r][c];
    if (sel) {
      if (sel.r === r && sel.c === c) { sel = null; render(); return; }
      const allowed = getPseudoMoves(sel.r, sel.c).some(([lr, lc]) => lr === r && lc === c);
      if (allowed) {
        applyMove(sel.r, sel.c, r, c);
        sel = null;
        turn = turn === 'white' ? 'black' : 'white';
        playTone(620, 'sine', 0.08);
        render();
        if (chessAi && turn === 'black' && !gameOverMsg) {
          setTrackedTimeout(runBlackAiMove, 360);
        }
        return;
      }
      if ((turn === 'white' && isWhite(piece)) || (turn === 'black' && isBlack(piece))) {
        sel = { r, c };
        render();
        return;
      }
      sel = null;
      render();
    } else if ((turn === 'white' && isWhite(piece)) || (turn === 'black' && isBlack(piece))) {
      sel = { r, c };
      render();
    }
  };

  render();
}

function initVierOpEenRij() {
  const ROWS = 6, COLS = 7;
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  let curP = 1;
  let winner = 0;

  function checkWin(p) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (grid[r][c] !== p) continue;
        if (c + 3 < COLS && grid[r][c+1] === p && grid[r][c+2] === p && grid[r][c+3] === p) return true;
        if (r + 3 < ROWS && grid[r+1][c] === p && grid[r+2][c] === p && grid[r+3][c] === p) return true;
        if (r + 3 < ROWS && c + 3 < COLS && grid[r+1][c+1] === p && grid[r+2][c+2] === p && grid[r+3][c+3] === p) return true;
        if (r - 3 >= 0 && c + 3 < COLS && grid[r-1][c+1] === p && grid[r-2][c+2] === p && grid[r-3][c+3] === p) return true;
      }
    }
    return false;
  }

  function dropInCol(col, p) {
    for (let r = ROWS - 1; r >= 0; r--) {
      if (grid[r][col] === 0) {
        grid[r][col] = p;
        return true;
      }
    }
    return false;
  }

  function aiMove() {
    for (let c = 0; c < COLS; c++) {
      if (grid[0][c] === 0) {
        dropInCol(c, 2);
        return;
      }
    }
  }

  function render() {
    let cells = '';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cls = grid[r][c] === 1 ? 'c4-cell p1' : grid[r][c] === 2 ? 'c4-cell p2' : 'c4-cell';
        cells += `<div class="${cls}" onclick="playC4(${c})"></div>`;
      }
    }
    const p1Name = state.players[0]?.name || 'Speler 1';
    const p2Name = state.vsAiMode === 'ai' ? 'Computer 🤖' : (state.players[1]?.name || 'Speler 2');
    document.getElementById('game-stage').innerHTML = `
      <div class="turn-pill">
        <span>${winner ? `🏆 Winnaar: ${winner === 1 ? state.players[0].name : p2Name}` : `Beurt: ${curP === 1 ? '🟡 ' + p1Name : '🔴 ' + p2Name}`}</span>
      </div>
      <div class="c4-board">${cells}</div>
      <button class="primary-btn cyan" data-room-host-only="true" onclick="initVierOpEenRij()">Nieuw Potje 🔄</button>
    `;
  }

  window.playC4 = (col) => {
    if (winner) return;
    if (!dropInCol(col, curP)) return;
    playTone(640, 'triangle', 0.08);
    if (checkWin(curP)) { winner = curP; playAlarmBellSound(); render(); return; }
    curP = curP === 1 ? 2 : 1;
    if (window.roomEngine?.connected && window.roomSession?.isHost) {
      state.turnIndex = curP - 1;
      window.roomEngine.publishTurn().catch(() => {});
    }
    render();
    if (state.vsAiMode === 'ai' && curP === 2 && !winner) {
      setTimeout(() => {
        aiMove();
        if (checkWin(2)) { winner = 2; playAlarmBellSound(); }
        else curP = 1;
        render();
      }, 350);
    }
  };

  render();
}

function initBoterKaasEieren() {
  const cells = Array(9).fill('');
  let turn = 'X';
  let winner = null;

  function checkWinner() {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    for (const [a,b,c] of lines) {
      if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) return cells[a];
    }
    if (cells.every(Boolean)) return 'DRAW';
    return null;
  }

  function render() {
    const p1Name = state.players[0]?.name || 'Speler 1';
    const p2Name = state.vsAiMode === 'ai' ? 'Computer 🤖' : (state.players[1]?.name || 'Speler 2');
    document.getElementById('game-stage').innerHTML = `
      <div class="turn-pill">
        <span>${winner ? (winner === 'DRAW' ? '🤝 Gelijkspel!' : `🏆 ${winner === 'X' ? p1Name : p2Name} wint!`) : `Beurt: ${turn === 'X' ? '❌ ' + p1Name : '⭕ ' + p2Name}`}</span>
      </div>
      <div class="ttt-board">
        ${cells.map((v, i) => `
          <div class="ttt-cell" style="color:${v === 'X' ? 'var(--neon-pink)' : 'var(--neon-yellow)'};" onclick="playTtt(${i})">${v}</div>
        `).join('')}
      </div>
      <button class="primary-btn cyan" data-room-host-only="true" onclick="initBoterKaasEieren()">Opnieuw Spelen 🔄</button>
    `;
  }

  window.playTtt = (idx) => {
    if (winner || cells[idx]) return;
    cells[idx] = turn;
    playTone(680, 'triangle', 0.08);
    winner = checkWinner();
    if (winner) { render(); return; }
    turn = turn === 'X' ? 'O' : 'X';
    if (window.roomEngine?.connected && window.roomSession?.isHost) {
      state.turnIndex = turn === 'X' ? 0 : 1;
      window.roomEngine.publishTurn().catch(() => {});
    }
    render();

    if (state.vsAiMode === 'ai' && turn === 'O' && !winner) {
      setTimeout(() => {
        const empty = cells.map((v, i) => v === '' ? i : -1).filter(i => i !== -1);
        if (empty.length > 0) {
          cells[empty[Math.floor(Math.random() * empty.length)]] = 'O';
          winner = checkWinner();
          turn = 'X';
          render();
        }
      }, 300);
    }
  };

  render();
}

/* =========================
   10. EVENT LISTENERS & BOOT
   ========================= */

function initAirhockey() {
  const isAi = state.airhockeyAiMode === 'ai';
  const topName = isAi ? 'Computer 🤖' : state.players[0].name;
  const botName = isAi ? state.players[0].name : state.players[1].name;

  document.getElementById('game-stage').innerHTML = `
    <div class="turn-pill">
      <span>🔴 ${topName}: <strong id="ah-s1">0</strong></span>
      <span>•</span>
      <span>🔵 ${botName}: <strong id="ah-s2">0</strong></span>
    </div>
    <div id="ah-stage" class="canvas-stage">
      <canvas id="ah-canvas"></canvas>
    </div>
  `;

  const wrap = document.getElementById('ah-stage');
  const canvas = document.getElementById('ah-canvas');
  const ctx = canvas.getContext('2d');
  let W = 320, H = 440;
  let s1 = 0, s2 = 0;
  const p1 = { x: 160, y: 70, r: 24 };
  const p2 = { x: 160, y: 370, r: 24 };
  const puck = { x: 160, y: 220, vx: 3.5, vy: 4.2, r: 15 };

  function resize() {
    W = wrap.clientWidth || 320;
    H = wrap.clientHeight || 440;
    canvas.width = W;
    canvas.height = H;
    p1.x = W / 2;
    p2.x = W / 2;
    p2.y = H - 70;
  }
  resize();

  function handlePointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(26, Math.min(W - 26, clientX - rect.left));
    const y = clientY - rect.top;
    if (isAi) {
      p2.x = x;
      p2.y = Math.max(H / 2 + 26, Math.min(H - 26, y));
    } else {
      if (y < H / 2) {
        p1.x = x;
        p1.y = Math.max(26, Math.min(H / 2 - 26, y));
      } else {
        p2.x = x;
        p2.y = Math.max(H / 2 + 26, Math.min(H - 26, y));
      }
    }
  }

  canvas.addEventListener('mousemove', e => { if (e.buttons) handlePointer(e.clientX, e.clientY); });
  canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    for (let i = 0; i < e.touches.length; i++) handlePointer(e.touches[i].clientX, e.touches[i].clientY);
  }, { passive: false });

  function resetPuck(dirY) {
    puck.x = W / 2;
    puck.y = H / 2;
    puck.vx = (Math.random() - 0.5) * 6;
    puck.vy = dirY * 4.5;
  }

  function collidePaddle(pad) {
    const dx = puck.x - pad.x;
    const dy = puck.y - pad.y;
    const dist = Math.hypot(dx, dy);
    if (dist < puck.r + pad.r && dist > 0) {
      const nx = dx / dist;
      const ny = dy / dist;
      const speed = Math.min(11, Math.hypot(puck.vx, puck.vy) + 1.1);
      puck.vx = nx * speed;
      puck.vy = ny * speed;
      puck.x = pad.x + nx * (puck.r + pad.r + 1);
      puck.y = pad.y + ny * (puck.r + pad.r + 1);
      playTone(760, 'sine', 0.06);
    }
  }

  function updateAiPaddle() {
    if (!isAi) return;
    const targetX = puck.y < H * 0.62 ? puck.x : W / 2;
    const targetY = puck.y < H * 0.48 ? Math.max(32, Math.min(H / 2 - 30, puck.y - 12)) : 68;
    const dx = targetX - p1.x;
    const dy = targetY - p1.y;
    p1.x += Math.max(-4.3, Math.min(4.3, dx * 0.14));
    p1.y += Math.max(-3.6, Math.min(3.6, dy * 0.12));
    p1.x = Math.max(26, Math.min(W - 26, p1.x));
    p1.y = Math.max(26, Math.min(H / 2 - 26, p1.y));
  }

  function loop() {
    updateAiPaddle();
    puck.x += puck.vx;
    puck.y += puck.vy;
    puck.vx *= 0.996;
    puck.vy *= 0.996;

    if (puck.x < puck.r || puck.x > W - puck.r) {
      puck.vx *= -1;
      puck.x = Math.max(puck.r, Math.min(W - puck.r, puck.x));
    }

    const goalW = W * 0.42;
    const inGoalX = Math.abs(puck.x - W / 2) < goalW / 2;
    if (puck.y < puck.r) {
      if (inGoalX) {
        s2++;
        const s2El = document.getElementById('ah-s2');
        if (s2El) s2El.textContent = s2;
        playAlarmBellSound();
        if (s2 >= 7) { showToast(`🔵 ${botName} wint Airhockey!`); s1 = 0; s2 = 0; }
        resetPuck(-1);
      } else { puck.vy *= -1; puck.y = puck.r; }
    } else if (puck.y > H - puck.r) {
      if (inGoalX) {
        s1++;
        const s1El = document.getElementById('ah-s1');
        if (s1El) s1El.textContent = s1;
        playAlarmBellSound();
        if (s1 >= 7) { showToast(`🔴 ${topName} wint Airhockey!`); s1 = 0; s2 = 0; }
        resetPuck(1);
      } else { puck.vy *= -1; puck.y = H - puck.r; }
    }

    collidePaddle(p1);
    collidePaddle(p2);

    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,42,133,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();

    ctx.fillStyle = '#00f5d4';
    ctx.fillRect((W - goalW) / 2, 0, goalW, 6);
    ctx.fillRect((W - goalW) / 2, H - 6, goalW, 6);

    ctx.fillStyle = '#ff2a85';
    ctx.beginPath(); ctx.arc(p1.x, p1.y, p1.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#00f5d4';
    ctx.beginPath(); ctx.arc(p2.x, p2.y, p2.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fee440';
    ctx.beginPath(); ctx.arc(puck.x, puck.y, puck.r, 0, Math.PI * 2); ctx.fill();

    requestTrackedAnimationFrame(loop);
  }
  loop();
}

function renderFruitNinja() {
  document.getElementById('game-stage').innerHTML = `
    <div class="turn-pill">
      <span>✨ Score: <strong id="fn-score">0</strong></span>
      <span>• 🐭 Muizen: <strong id="fn-mice" style="color:#ff2a85;">0</strong>/3</span>
      <span>• ⏱️ <strong id="fn-time">30</strong>s</span>
    </div>
    <div id="fn-stage" class="canvas-stage">
      <canvas id="fn-canvas"></canvas>
    </div>
  `;

  const wrap = document.getElementById('fn-stage');
  const canvas = document.getElementById('fn-canvas');
  const ctx = canvas.getContext('2d');
  let W = wrap.clientWidth || 320, H = wrap.clientHeight || 400;
  canvas.width = W; canvas.height = H;

  let score = 0;
  let miceHits = 0;
  const maxMice = 3;
  let timeLeft = 30;
  let gameOver = false;
  const items = [];
  // 6 verschillende leuke dingetjes (geen fruit!) + muis (🐭)
  const funItems = ['💎', '⭐', '🎈', '🍩', '🧸', '🎉'];

  function endGame(reasonTitle, reasonSub) {
    if (gameOver) return;
    gameOver = true;
    clearActiveTimers();
    const p = currentPlayer();
    document.getElementById('game-stage').innerHTML = `
      <div class="prompt-card" style="gap:12px;border-color:var(--neon-pink);">
        <div style="font-size:3.5rem;">🐭💥</div>
        <div class="prompt-text" style="color:var(--neon-pink);">${reasonTitle}</div>
        <p style="color:#e5e7eb;font-size:0.92rem;font-weight:800;">${p.avatar} ${p.name} • Score: ${score} punten</p>
        <p style="color:var(--text-muted);font-size:0.82rem;">${reasonSub}</p>
      </div>
      <div class="btn-row">
        <button class="sub-btn" onclick="nextTurn();renderFruitNinja();">Volgende Speler →</button>
        <button class="primary-btn cyan" onclick="renderFruitNinja()">Opnieuw 🔄</button>
      </div>
    `;
  }

  const spawner = setInterval(() => {
    if (gameOver) return;
    const isMouse = Math.random() < 0.24;
    const emoji = isMouse ? '🐭' : funItems[Math.floor(Math.random() * funItems.length)];
    items.push({
      x: 42 + Math.random() * Math.max(40, W - 84),
      y: H + 20,
      vx: (Math.random() - 0.5) * 4.2,
      vy: -(9.2 + Math.random() * 4.2),
      emoji,
      isMouse,
      sliced: false
    });
  }, 620);
  activeTimers.push(spawner);

  const countdown = setInterval(() => {
    if (gameOver) return;
    timeLeft--;
    const tEl = document.getElementById('fn-time');
    if (tEl) tEl.textContent = timeLeft;
    if (timeLeft <= 0) {
      playAlarmBellSound();
      endGame('TIJD OM!', `Je scoorde ${score} punten met de 6 leuke dingetjes!`);
    }
  }, 1000);
  activeTimers.push(countdown);

  function sliceAt(clientX, clientY) {
    if (gameOver) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    items.forEach(it => {
      if (!it.sliced && Math.hypot(it.x - x, it.y - y) < 36) {
        it.sliced = true;
        if (it.isMouse) {
          miceHits++;
          playExplosionSound();
          const mEl = document.getElementById('fn-mice');
          if (mEl) mEl.textContent = miceHits;
          showToast(`🐭 Muis geraakt! (${miceHits}/${maxMice})`);
          if (miceHits >= maxMice) {
            endGame('GAME OVER!', 'Je hebt 3 muizen geraakt!');
          }
        } else {
          score += 1;
          playTone(780, 'sine', 0.08);
          const sEl = document.getElementById('fn-score');
          if (sEl) sEl.textContent = score;
        }
      }
    });
  }

  canvas.addEventListener('mousemove', e => { if (e.buttons) sliceAt(e.clientX, e.clientY); });
  canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    sliceAt(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: false });

  function loop() {
    if (gameOver) return;
    ctx.clearRect(0, 0, W, H);
    ctx.font = '38px sans-serif';
    ctx.textAlign = 'center';
    items.forEach(it => {
      it.x += it.vx;
      it.y += it.vy;
      it.vy += 0.25;
      if (!it.sliced) ctx.fillText(it.emoji, it.x, it.y);
    });
    requestTrackedAnimationFrame(loop);
  }
  loop();
}


window.mountRoomFish = function(data) {
  if (!data || !data.round || Number(data.epoch) !== Number(window.roomEngine?.gameEpoch)) return;
  if (window._roomFishRound !== data.round || !document.getElementById('croc-canvas')) {
    initKrokodil(true);
    window._roomFishRound = data.round;
  }
  window.applyRoomFishState?.(data);
};
