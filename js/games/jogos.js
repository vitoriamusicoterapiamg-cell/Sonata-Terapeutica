// ---------- jogo da velha musical ----------
let tttBoard = [];
let tttTurn = '🎵';
let tttOver = false;
const tttLines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

function startTicTacToe(){
  lastGame = 'tictactoe';
  tttBoard = Array(9).fill(null);
  tttTurn = '🎵';
  tttOver = false;
  renderTttBoard();
  document.getElementById('tttStatus').textContent = 'Vez de 🎵';
  showScreen('tictactoe');
}

function renderTttBoard(){
  const grid = document.getElementById('tttGrid');
  grid.innerHTML = '';
  tttBoard.forEach((val, i)=>{
    const b = document.createElement('button');
    b.className = 'mem-card ttt-cell';
    b.textContent = val || '';
    b.addEventListener('click', ()=> handleTttClick(i));
    grid.appendChild(b);
  });
}

function handleTttClick(i){
  if(tttOver || tttBoard[i]) return;
  tttBoard[i] = tttTurn;
  renderTttBoard();
  const winLine = tttLines.find(line=> line.every(idx=> tttBoard[idx] === tttTurn));
  if(winLine){
    tttOver = true;
    document.getElementById('tttStatus').textContent = tttTurn + ' venceu! 🎉';
    return;
  }
  if(tttBoard.every(c=> c)){
    tttOver = true;
    document.getElementById('tttStatus').textContent = 'Empate! 🤝';
    return;
  }
  tttTurn = tttTurn === '🎵' ? '🥁' : '🎵';
  document.getElementById('tttStatus').textContent = 'Vez de ' + tttTurn;
}

document.getElementById('tttResetBtn').addEventListener('click', startTicTacToe);

// ---------- caça-palavras musical ----------
const wsWords = ['TAMBOR','VIOLAO','FLAUTA','PIANO','SINO','HARPA'];
const WS_SIZE = 9;
let wsGridData = [];
let wsFound = [];
let wsSelStart = null;

function buildWsGrid(){
  wsGridData = Array.from({length:WS_SIZE}, ()=> Array(WS_SIZE).fill(null));
  wsWords.forEach(word=>{
    let placed = false, attempts = 0;
    while(!placed && attempts < 100){
      attempts++;
      const horizontal = Math.random() < 0.5;
      const row = Math.floor(Math.random()*WS_SIZE);
      const col = Math.floor(Math.random()*WS_SIZE);
      const len = word.length;
      if(horizontal && col + len <= WS_SIZE){
        let ok = true;
        for(let i=0;i<len;i++){ const c = wsGridData[row][col+i]; if(c && c !== word[i]) ok = false; }
        if(ok){ for(let i=0;i<len;i++) wsGridData[row][col+i] = word[i]; placed = true; }
      } else if(!horizontal && row + len <= WS_SIZE){
        let ok = true;
        for(let i=0;i<len;i++){ const c = wsGridData[row+i][col]; if(c && c !== word[i]) ok = false; }
        if(ok){ for(let i=0;i<len;i++) wsGridData[row+i][col] = word[i]; placed = true; }
      }
    }
  });
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for(let r=0;r<WS_SIZE;r++) for(let c=0;c<WS_SIZE;c++){
    if(!wsGridData[r][c]) wsGridData[r][c] = alphabet[Math.floor(Math.random()*alphabet.length)];
  }
}

function startWordSearch(){
  lastGame = 'wordsearch';
  wsFound = [];
  wsSelStart = null;
  buildWsGrid();
  renderWsWordList();
  renderWsGrid();
  document.getElementById('wsStatus').textContent = 'Toque na primeira e na última letra de uma palavra';
  showScreen('wordsearch');
}

function renderWsWordList(){
  document.getElementById('wsWordList').innerHTML = wsWords.map(w=>
    wsFound.includes(w) ? ('<s>' + w + '</s>') : w
  ).join(' &nbsp;·&nbsp; ');
}

function renderWsGrid(){
  const grid = document.getElementById('wsGrid');
  grid.innerHTML = '';
  for(let r=0;r<WS_SIZE;r++){
    for(let c=0;c<WS_SIZE;c++){
      const b = document.createElement('button');
      b.className = 'search-cell ws-cell';
      b.textContent = wsGridData[r][c];
      b.dataset.r = r; b.dataset.c = c;
      b.addEventListener('click', ()=> handleWsClick(r,c,b));
      grid.appendChild(b);
    }
  }
}

function handleWsClick(r,c,el){
  if(el.classList.contains('found')) return;
  if(!wsSelStart){
    wsSelStart = {r,c,el};
    el.classList.add('selecting');
    return;
  }
  if(wsSelStart.r === r && wsSelStart.c === c){
    el.classList.remove('selecting');
    wsSelStart = null;
    return;
  }
  const sameRow = wsSelStart.r === r;
  const sameCol = wsSelStart.c === c;
  let cells = [];
  if(sameRow){
    const [c1,c2] = [wsSelStart.c, c].sort((a,b)=>a-b);
    for(let cc=c1; cc<=c2; cc++) cells.push({r, c:cc});
  } else if(sameCol){
    const [r1,r2] = [wsSelStart.r, r].sort((a,b)=>a-b);
    for(let rr=r1; rr<=r2; rr++) cells.push({r:rr, c});
  }
  wsSelStart.el.classList.remove('selecting');

  if(cells.length){
    const word = cells.map(p=> wsGridData[p.r][p.c]).join('');
    const reversed = word.split('').reverse().join('');
    const match = wsWords.find(w=> (w === word || w === reversed) && !wsFound.includes(w));
    if(match){
      wsFound.push(match);
      cells.forEach(p=>{
        const cellEl = document.querySelector(`.ws-cell[data-r="${p.r}"][data-c="${p.c}"]`);
        if(cellEl) cellEl.classList.add('found');
      });
      renderWsWordList();
      if(wsFound.length === wsWords.length){
        document.getElementById('wsStatus').textContent = 'Você encontrou todas as palavras! 🎉';
      }
    }
  }
  wsSelStart = null;
}

document.getElementById('wsResetBtn').addEventListener('click', startWordSearch);

// ---------- labirinto sonoro ----------
const mazeLayout = [
  [0,0,0,1,0],
  [1,1,0,1,0],
  [0,0,0,0,0],
  [0,1,1,1,0],
  [0,0,0,0,0],
];
let mzPos = {r:0,c:0};

function playMazeTone(good){
  if(good) tocarNotaOuSint('marimba', 'C6', {volume: 0.8});
  else if(!tocarNota('violoncelo', 'C2', {volume: 0.9, duracao: 0.25})) tocarNotaOuSint('piano', 140, {duracao: 0.25});
}

function startMaze(){
  lastGame = 'maze';
  mzPos = {r:0,c:0};
  document.getElementById('mzStatus').textContent = 'Use as setas pra chegar até a porta 🚪';
  renderMaze();
  showScreen('maze');
}

function renderMaze(){
  const grid = document.getElementById('mzGrid');
  grid.innerHTML = '';
  for(let r=0;r<5;r++){
    for(let c=0;c<5;c++){
      const cell = document.createElement('div');
      cell.className = 'search-cell maze-cell';
      if(r === mzPos.r && c === mzPos.c) cell.textContent = '🧒';
      else if(r === 4 && c === 4) cell.textContent = '🚪';
      else if(mazeLayout[r][c] === 1) cell.textContent = '⬛';
      else cell.textContent = '';
      grid.appendChild(cell);
    }
  }
}

function moveMaze(dr, dc){
  const nr = mzPos.r + dr, nc = mzPos.c + dc;
  if(nr < 0 || nr > 4 || nc < 0 || nc > 4 || mazeLayout[nr][nc] === 1){
    playMazeTone(false);
    return;
  }
  mzPos = {r:nr, c:nc};
  playMazeTone(true);
  renderMaze();
  if(nr === 4 && nc === 4){
    document.getElementById('mzStatus').textContent = 'Você chegou! 🎉';
  }
}

document.getElementById('mzUp').addEventListener('click', ()=> moveMaze(-1,0));
document.getElementById('mzDown').addEventListener('click', ()=> moveMaze(1,0));
document.getElementById('mzLeft').addEventListener('click', ()=> moveMaze(0,-1));
document.getElementById('mzRight').addEventListener('click', ()=> moveMaze(0,1));

// ---------- bingo musical ----------
let bgCard = [];
let bgCalledName = null;
const bgLines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

function startBingo(){
  lastGame = 'bingo';
  bgCard = Array.from({length:9}, ()=> ({...instruments[Math.floor(Math.random()*instruments.length)], marked:false}));
  bgCalledName = null;
  document.getElementById('bgStatus').textContent = 'Chamado: —';
  renderBingoCard();
  showScreen('bingo');
}

function renderBingoCard(){
  const grid = document.getElementById('bgGrid');
  grid.innerHTML = '';
  bgCard.forEach((cell, i)=>{
    const b = document.createElement('button');
    b.className = 'mem-card bingo-cell' + (cell.marked ? ' marked' : '');
    b.innerHTML = `<span class="bicon">${cell.icon}</span><span>${cell.name}</span>`;
    b.addEventListener('click', ()=> markBingoCell(i));
    grid.appendChild(b);
  });
}

function markBingoCell(i){
  if(!bgCalledName || bgCard[i].marked) return;
  if(bgCard[i].name === bgCalledName){
    bgCard[i].marked = true;
    renderBingoCard();
    const won = bgLines.some(line=> line.every(idx=> bgCard[idx].marked));
    if(won) document.getElementById('bgStatus').textContent = '🎉 BINGO!';
  }
}

document.getElementById('bgCallBtn').addEventListener('click', ()=>{
  const inst = instruments[Math.floor(Math.random()*instruments.length)];
  bgCalledName = inst.name;
  playInstrument(inst.name);
  document.getElementById('bgStatus').textContent = 'Chamado: ' + inst.icon + ' ' + inst.name;
});

// ---------- adivinhe a mímica musical ----------
const mimicCards = [
  '🥁 Toque bateria!', '🎸 Toque violão!', '🎤 Cante no microfone!',
  '🪈 Toque flauta!', '🎻 Toque violino!', '🎹 Toque piano!',
  '🎺 Toque trompete!', '🧑‍🎤 Seja um roqueiro!', '🩰 Dance como um bailarino!',
  '🎼 Seja o regente de uma orquestra!',
];

function startMimicCards(){
  lastGame = 'mimic';
  document.getElementById('mcCard').textContent = 'Toque para sortear!';
  showScreen('mimic');
}

document.getElementById('mcDrawBtn').addEventListener('click', ()=>{
  document.getElementById('mcCard').textContent = mimicCards[Math.floor(Math.random()*mimicCards.length)];
});
