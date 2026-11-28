const NIVELES_CODIGO = [
  {
    nombre: "31 de mayo",
    imagen: "./img/morral.jpg",
    filas: 12,
    columnas: 8,
    bombas: [
      [1, 4],
      [3, 4],
      [5, 4],
      [7, 4],
      [9, 4],
    ],
  },
  {
    nombre: "Tu oportunidad de vivir",
    imagen: "./../img/amenaza.png",
    filas: 9,
    columnas: 12,
    bombas: [
      [3, 0],
      [2, 0],
      [1, 0],
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [0, 5],
      [0, 6],
      [0, 7],
      [0, 8],
      [0, 9],
      [0, 10],
      [0, 11],
      [1, 11],
      [2, 11],
      [3, 11],
    ],
  },
  {
    nombre: "Museo del Prado, 1936",
    imagen: "./img/prado.jpg",
    filas: 13,
    columnas: 20,
    bombas: [
      [0, 3],
      [11, 6],
      [5, 4],
      [6, 3],
      [7, 3],
      [7, 16],
      [6, 17],
      [6, 18],
      [4, 9],
      [6, 5],
    ],
  },
];

const DEFAULT_ROWS = 12;
const DEFAULT_COLS = 12;
const SAVED_LEVELS_KEY = "buscaminas_custom_levels";
const LEGACY_LEVEL_KEY = "buscaminas_custom_level";
const CUSTOM_PREFIX = "custom-";
const DEFAULT_LEVEL_ID = "0";

const BOMB_IMG = "./img/orsini.png";
const FLOWER_IMG = "./img/flor.png";

const FLAG_HTML = `<svg class="flag" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <polygon points="9,2 9,9 3,5.5" fill="#e50914"/>
    <rect x="9" y="2" width="2" height="10" fill="#000"/>
    <rect x="5" y="12" width="8" height="2" fill="#000"/>
</svg>`;

const state = {
  level: null,
  rows: DEFAULT_ROWS,
  cols: DEFAULT_COLS,
  board: [],
  isGameOver: false,
  revealedCount: 0,
  flagsLeft: 0,
  seconds: 0,
  timerId: null,
  flowerMode: false,
};

const bombSrc = () => (state.flowerMode ? FLOWER_IMG : BOMB_IMG);
const bombHtml = () => `<img class="bomb" src="${bombSrc()}" alt="">`;

const byId = (id) => document.getElementById(id);

const tileButton = (row, col) => byId(`tile-${row}-${col}`);

console.log(
  "%c clara was here ",
  "color: #d63384;  font-size: 12px; padding: 8px 12px; border: 1px solid #f783ac;"
);


const formatCounter = (number) =>
  String(Math.max(0, Math.min(999, number))).padStart(3, "0");

const showMinesLeft = () => {
  byId("gameMinesLCD").textContent = formatCounter(state.flagsLeft);
};

const showTime = () => {
  byId("gameTimerLCD").textContent = formatCounter(state.seconds);
};

// Niveles creados en el editor (localStorage).
// Si existe el formato antiguo (un único nivel), se lee como lista.
const loadSavedLevels = () => {
  try {
    const levels = JSON.parse(localStorage.getItem(SAVED_LEVELS_KEY));
    if (Array.isArray(levels)) return levels;
    const legacy = JSON.parse(localStorage.getItem(LEGACY_LEVEL_KEY));
    return legacy ? [legacy] : [];
  } catch {
    return [];
  }
};

const isCustomLevelId = (levelId) => levelId.startsWith(CUSTOM_PREFIX);

const findLevel = (levelId) =>
  isCustomLevelId(levelId)
    ? loadSavedLevels()[Number(levelId.slice(CUSTOM_PREFIX.length))]
    : NIVELES_CODIGO[levelId];

const isInsideBoard = (row, col) =>
  row >= 0 && row < state.rows && col >= 0 && col < state.cols;

const getNeighbors = (row, col) => {
  const neighbors = [];
  for (let rowOffset = -1; rowOffset <= 1; rowOffset++) {
    for (let colOffset = -1; colOffset <= 1; colOffset++) {
      const isSelf = rowOffset === 0 && colOffset === 0;
      const neighborRow = row + rowOffset;
      const neighborCol = col + colOffset;
      if (!isSelf && isInsideBoard(neighborRow, neighborCol)) {
        neighbors.push([neighborRow, neighborCol]);
      }
    }
  }
  return neighbors;
};

const createEmptyTile = () => ({
  hasBomb: false,
  isRevealed: false,
  hasFlag: false,
  bombsAround: 0,
});

const createEmptyBoard = () =>
  Array.from({ length: state.rows }, () =>
    Array.from({ length: state.cols }, createEmptyTile),
  );

const placeBombs = (board, bombPositions) => {
  bombPositions.forEach(([row, col]) => {
    if (isInsideBoard(row, col)) board[row][col].hasBomb = true;
  });
};

const countBombsAround = (board, row, col) =>
  getNeighbors(row, col).filter(([r, c]) => board[r][c].hasBomb).length;

const calculateNumbers = (board) => {
  board.forEach((tiles, row) =>
    tiles.forEach((tile, col) => {
      tile.bombsAround = countBombsAround(board, row, col);
    }),
  );
};

const buildBoard = (bombPositions) => {
  const board = createEmptyBoard();
  placeBombs(board, bombPositions);
  calculateNumbers(board);
  return board;
};

const setGridSize = (rows, cols) => {
  document.documentElement.style.setProperty("--rows", rows);
  document.documentElement.style.setProperty("--cols", cols);
};

const startTimer = () => {
  state.timerId = setInterval(() => {
    state.seconds++;
    showTime();
  }, 1000);
};

const stopTimer = () => {
  clearInterval(state.timerId);
  state.timerId = null;
};

const isTimerRunning = () => state.timerId !== null;

const createTileButton = (row, col) => {
  const button = document.createElement("button");
  button.id = `tile-${row}-${col}`;
  button.className = "tile-covered";
  button.onclick = () => handleLeftClick(row, col);
  button.oncontextmenu = (event) => {
    event.preventDefault();
    handleRightClick(row, col);
  };
  return button;
};

const renderBoard = () => {
  const gridElement = byId("gameGrid");
  gridElement.innerHTML = "";
  for (let row = 0; row < state.rows; row++) {
    for (let col = 0; col < state.cols; col++) {
      gridElement.appendChild(createTileButton(row, col));
    }
  }
};

const paintRevealedTile = (row, col) => {
  const button = tileButton(row, col);
  const { bombsAround } = state.board[row][col];
  button.className = "tile-uncovered";
  if (bombsAround > 0) {
    button.textContent = bombsAround;
    button.classList.add("tile-number", "num-style", `num-${bombsAround}`);
  }
};

const paintBomb = (row, col, isExploded) => {
  const button = tileButton(row, col);
  button.className = "tile-uncovered tile-number";
  if (isExploded) button.classList.add("tile-exploded");
  button.innerHTML = bombHtml();
};

const paintFlag = (row, col, hasFlag) => {
  tileButton(row, col).innerHTML = hasFlag ? FLAG_HTML : "";
};

const paintWrongFlag = (row, col) => {
  tileButton(row, col).classList.add("flag-wrong");
};

const revealTile = (row, col) => {
  const tile = state.board[row][col];
  if (tile.isRevealed || tile.hasFlag) return;

  tile.isRevealed = true;
  state.revealedCount++;
  paintRevealedTile(row, col);

  const isEmptyTile = tile.bombsAround === 0;
  if (isEmptyTile) {
    getNeighbors(row, col).forEach(([r, c]) => revealTile(r, c));
  }
};

const countBombs = () =>
  state.board.flat().filter((tile) => tile.hasBomb).length;

const hasWon = () =>
  state.revealedCount === state.rows * state.cols - countBombs();

const revealWholeBoard = (explodedRow, explodedCol) => {
  state.board.forEach((tiles, row) =>
    tiles.forEach((tile, col) => {
      const isExploded = row === explodedRow && col === explodedCol;
      if (tile.hasBomb && !tile.hasFlag) {
        paintBomb(row, col, isExploded);
      } else if (!tile.hasBomb && tile.hasFlag) {
        paintWrongFlag(row, col);
      } else if (!tile.hasBomb && !tile.isRevealed) {
        tile.isRevealed = true;
        paintRevealedTile(row, col);
      }
    }),
  );
};

const endGame = (explodedRow = -1, explodedCol = -1) => {
  state.isGameOver = true;
  stopTimer();
  revealWholeBoard(explodedRow, explodedCol);
};

const handleLeftClick = (row, col) => {
  const tile = state.board[row][col];
  if (state.isGameOver || tile.isRevealed || tile.hasFlag) return;

  if (!isTimerRunning()) startTimer();

  if (tile.hasBomb) {
    endGame(row, col);
    return;
  }

  revealTile(row, col);
  if (hasWon()) endGame();
};

const handleRightClick = (row, col) => {
  const tile = state.board[row][col];
  if (state.isGameOver || tile.isRevealed) return;

  const isPlacingFlag = !tile.hasFlag;
  if (isPlacingFlag && state.flagsLeft === 0) return;

  tile.hasFlag = isPlacingFlag;
  state.flagsLeft += isPlacingFlag ? -1 : 1;
  paintFlag(row, col, tile.hasFlag);
  showMinesLeft();
};

const startLevel = (level) => {
  stopTimer();
  state.level = level;
  state.rows = level.filas ?? DEFAULT_ROWS;
  state.cols = level.columnas ?? DEFAULT_COLS;
  state.board = buildBoard(level.bombas ?? []);
  state.isGameOver = false;
  state.revealedCount = 0;
  state.flagsLeft = countBombs();
  state.seconds = 0;

  byId("gameTitleText").textContent = level.nombre;
  setGridSize(state.rows, state.cols);
  byId("gameContainer").style.backgroundImage = `url('${level.imagen}')`;
  showMinesLeft();
  showTime();
  renderBoard();
};

const restartGame = () => startLevel(state.level);

const toggleFlowerMode = () => {
  state.flowerMode = !state.flowerMode;
  byId("minesLabel").textContent = state.flowerMode ? "Flores" : "Minas";
  document
    .querySelectorAll("#gameGrid .bomb")
    .forEach((img) => (img.src = bombSrc()));
};

const markActiveLevel = (levelId) => {
  document.querySelectorAll(".level-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.level === levelId);
  });
};

const selectLevel = (levelId) => {
  const level = findLevel(levelId);
  if (!level) return false;
  markActiveLevel(levelId);
  startLevel(level);
  return true;
};

const createLevelLink = (levelId, name, isCustom = false) => {
  const item = document.createElement("li");
  const button = document.createElement("button");
  button.className = isCustom ? "level-btn level-btn-custom" : "level-btn";
  button.dataset.level = levelId;
  button.textContent = name;
  button.onclick = () => selectLevel(levelId);
  item.appendChild(button);
  return item;
};

const renderLevelList = () => {
  const list = byId("levelSelect");
  list.innerHTML = "";
  NIVELES_CODIGO.forEach((level, index) => {
    list.appendChild(createLevelLink(String(index), level.nombre));
  });
  loadSavedLevels().forEach((level, index) => {
    list.appendChild(
      createLevelLink(`${CUSTOM_PREFIX}${index}`, level.nombre, true),
    );
  });
};

const initialLevelId = () =>
  new URLSearchParams(location.search).get("nivel") ?? DEFAULT_LEVEL_ID;

window.onload = () => {
  renderLevelList();
  if (!selectLevel(initialLevelId())) selectLevel(DEFAULT_LEVEL_ID);
};