// node test-gokspellen.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(__dirname + '/gokspellen.js', 'utf8');

function table(currentGameId, mode, draws = [], values = []) {
  const timers = [];
  const stage = {innerHTML:'', querySelector:() => null};
  const players = [{name:'A', score:0}, {name:'B', score:2}];
  const state = {mode, players, currentGameId, turnIndex:0};
  const context = {
    state, window:{}, document:{getElementById:() => stage},
    Math:Object.assign(Object.create(Math), {random:() => draws.shift() ?? 0}),
    setTrackedTimeout:fn => timers.push(fn),
    currentPlayer:() => players[state.turnIndex],
    nextTurn:() => state.turnIndex++,
    playTone() {}, playAlarmBellSound() {},
    createDeck52:() => values.map(val => ({val, txt:String(val), suit:'S', sym:'♠', suitName:'Schoppen'})).reverse(),
    renderPlayingCardHtml:c => c?.txt || '?'
  };
  vm.runInNewContext(source + '\ninitGokspellen()', context);
  return {
    state, act:context.window.gokActie,
    scores:() => players.map(p => p.score),
    html:() => stage.innerHTML,
    finish() {
      assert.match(stage.innerHTML, /data-gok-phase="reveal"/);
      while (timers.length) timers.shift()();
      assert.match(stage.innerHTML, /data-gok-phase="done"/);
    }
  };
}

// A wint, B verliest met verschillende inzetten. Ook bij herstart slechts eenmaal scoren.
const games = [
  ['paardenrace', [], [2,3,4,5,6,7,8]],
  ['roulette', [1/37]],
  ['eenentwintig', [], [10,8,14,9,10,7]],
  ['fruitautomaat', [0,0,0]],
  ['zeven', [0,0]],
  ['balletjeBalletje', [0]],
  ['kaartduel', [], [14,13]],
  ['lotto', [0,.99,.99,.99]],
  ['plinko', [0,0,0,0,0,0,0,0]]
];
for (const mode of ['punten','drank']) {
  games.forEach(([id, draws, cards]) => {
    const t = table(id, mode, [...draws], cards);
    assert.match(t.html(), /data-gok-phase="bets"/);
    assert.doesNotMatch(t.html(), /gok-grid|Alle gokspellen/);
    t.act('stake', 3);
    t.act('confirm');
    if (id === 'eenentwintig') t.act('stand');
    assert.equal(t.state.turnIndex,1);
    t.act(mode === 'punten' ? 'sips' : 'points');
    t.act('pick', 1);
    t.act('stake', 5);
    t.act('confirm');
    if (id === 'eenentwintig') t.act('stand');
    t.act('confirm');
    t.finish();
    assert.match(t.html(), /data-outcome="1"/);
    assert.match(t.html(), /data-outcome="-1"/);
    assert.match(t.html(), mode === 'punten' ? /−5 punten/ : /3 slokken uitdelen/);
    const expected = mode === 'punten' ? [3,-3] : [0,2];
    assert.deepEqual(t.scores(), expected);
    t.act('again');
    assert.equal(t.state.turnIndex,0);
    assert.doesNotMatch(t.html(), /data-outcome=/);
    t.act(mode === 'punten' ? 'sips' : 'points');
    assert.match(t.html(), mode === 'punten' ? /1 slok/ : /1 punt/);
    assert.deepEqual(t.scores(), expected);
    assert.equal(t.state.mode, mode);
  });
}

for (const [game,draws,cards] of [[1,[0]], [4,[0,.99]], [6,[],[10,10]], [2,[],[10,8,14,7,9,9]]]) {
  const t = table(games[game][0],'punten',draws,cards);
  for (let i=0;i<2;i++) {
    t.act('confirm');
    if (game===2) t.act('stand');
  }
  t.finish();
  assert.deepEqual(t.scores(),[0,2]);
  assert.equal(t.html().match(/data-outcome="0"/g).length,2);
}

// De bank gaat boven 21. Een dubbele aas telt flexibel, een te hoge hand verliest sowieso.
const t = table('eenentwintig','punten',[],[10,6,14,14,9,10,9,4,10]);
t.act('confirm');
t.act('hit');
t.act('confirm');
t.act('hit');
t.finish();
assert.deepEqual(t.scores(),[1,1]);
console.log('Geslaagd: 9 spellen in beide modi, beurtwissels, herstart, gelijkspel en aaswaarden.');
