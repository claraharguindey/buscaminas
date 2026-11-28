const DEFAULT_ROWS = 12;
const DEFAULT_COLS = 8;
const MIN_SIZE = 2;
const MAX_SIZE = 60;
const SAVED_LEVELS_KEY = "buscaminas_custom_levels";
const LEGACY_LEVEL_KEY = "buscaminas_custom_level";
const DEFAULT_NAME = "archivo orsini";
const DEFAULT_IMAGE = "./../img/morral.jpg";
const UPLOADED_IMAGE_PLACEHOLDER = "./../img/morral.jpg";
const BOMB_HTML = `<img class="bomb" src="./../img/orsini.png" alt="">`;

const state = {
  image: DEFAULT_IMAGE,
  imageWidth: 0,
  imageHeight: 0,
  rows: DEFAULT_ROWS,
  cols: DEFAULT_COLS,
  bombs: new Set(),
};

console.log(
  "%c clara was here ",
  "color: #d63384;  font-size: 12px; padding: 8px 12px; border: 1px solid #f783ac;"
);


const byId = (id) => document.getElementById(id);

const levelName = () => byId("edTitle").value || DEFAULT_NAME;

const isUploadedImage = (src) => src.startsWith("data:");

const clampSize = (value, fallback) => {
  const number = parseInt(value, 10);
  if (Number.isNaN(number)) return fallback;
  return Math.max(MIN_SIZE, Math.min(MAX_SIZE, number));
};

const toKey = (row, col) => `${row},${col}`;

const fromKey = (key) => key.split(",").map(Number);

const isInsideGrid = ([row, col]) =>
  row >= 0 && row < state.rows && col >= 0 && col < state.cols;

const hasBomb = (row, col) => state.bombs.has(toKey(row, col));

const toggleBomb = (row, col) => {
  const key = toKey(row, col);
  if (state.bombs.has(key)) state.bombs.delete(key);
  else state.bombs.add(key);
};

const bombPositions = () => [...state.bombs].map(fromKey);

const dropBombsOutsideGrid = () => {
  state.bombs = new Set(
    bombPositions()
      .filter(isInsideGrid)
      .map(([row, col]) => toKey(row, col)),
  );
};

// Lista de niveles guardados en localStorage.
// Si existe el formato antiguo (un único nivel), se migra a la lista.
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

const currentLevel = () => ({
  nombre: levelName(),
  imagen: state.image,
  filas: state.rows,
  columnas: state.cols,
  bombas: bombPositions(),
});

const saveLevel = () => {
  const level = currentLevel();
  const levels = loadSavedLevels().filter(
    (saved) => saved.nombre !== level.nombre,
  );
  levels.push(level);
  try {
    localStorage.setItem(SAVED_LEVELS_KEY, JSON.stringify(levels));
    localStorage.removeItem(LEGACY_LEVEL_KEY);
    return levels.length - 1;
  } catch {
    alert(
      "No se ha podido guardar: localStorage está lleno (¿imagen subida demasiado grande?)",
    );
    return -1;
  }
};

const restoreSavedLevel = () => {
  const saved = loadSavedLevels().at(-1);
  if (!saved) return;

  byId("edTitle").value = saved.nombre;
  state.image = saved.imagen || DEFAULT_IMAGE;
  state.rows = clampSize(saved.filas, DEFAULT_ROWS);
  state.cols = clampSize(saved.columnas, DEFAULT_COLS);
  state.bombs = new Set(
    (saved.bombas ?? []).map(([row, col]) => toKey(row, col)),
  );
  byId("edImgUrl").value = isUploadedImage(state.image) ? "" : state.image;
};

const showGridSize = () => {
  byId("edRows").value = state.rows;
  byId("edCols").value = state.cols;
  document.documentElement.style.setProperty("--rows", state.rows);
  document.documentElement.style.setProperty("--cols", state.cols);
};

const showBombCount = () => {
  const count = state.bombs.size;
  byId("edBombCounter").textContent =
    `${count} ${count === 1 ? "bomba" : "bombas"}`;
};

const showGeneratedCode = () => {
  const image = isUploadedImage(state.image)
    ? UPLOADED_IMAGE_PLACEHOLDER
    : state.image;
  const bombs = bombPositions()
    .map(([row, col]) => `[${row}, ${col}]`)
    .join(", ");
  byId("edGeneratedCode").value =
    `{\n  nombre: "${levelName()}",\n  imagen: "${image}",\n` +
    `  filas: ${state.rows},\n  columnas: ${state.cols},\n` +
    `  bombas: [${bombs}]\n}`;
};

const refreshInfo = () => {
  showBombCount();
  showGeneratedCode();
};

const showImageSize = () => {
  byId("edImageSize").textContent = state.imageWidth
    ? `(imagen: ${state.imageWidth} × ${state.imageHeight} px)`
    : "";
};

const readImageSize = (src) => {
  const image = new Image();
  image.onload = () => {
    state.imageWidth = image.naturalWidth;
    state.imageHeight = image.naturalHeight;
    showImageSize();
  };
  image.onerror = () => {
    state.imageWidth = 0;
    state.imageHeight = 0;
    showImageSize();
  };
  image.src = src;
};

const showImage = (src) => {
  state.image = src;
  byId("editorContainer").style.backgroundImage = `url('${src}')`;
  readImageSize(src);
  showGeneratedCode();
};

const paintTile = (button, row, col) => {
  const withBomb = hasBomb(row, col);
  button.className = withBomb ? "tile-editor tile-editor-bomb" : "tile-editor";
  button.innerHTML = withBomb ? BOMB_HTML : "";
};

const createTileButton = (row, col) => {
  const button = document.createElement("button");
  button.onclick = () => {
    toggleBomb(row, col);
    paintTile(button, row, col);
    refreshInfo();
  };
  paintTile(button, row, col);
  return button;
};

const renderGrid = () => {
  const gridElement = byId("editorGrid");
  gridElement.innerHTML = "";
  for (let row = 0; row < state.rows; row++) {
    for (let col = 0; col < state.cols; col++) {
      gridElement.appendChild(createTileButton(row, col));
    }
  }
  refreshInfo();
};

const setGridSize = (rows, cols) => {
  state.rows = clampSize(rows, state.rows);
  state.cols = clampSize(cols, state.cols);
  dropBombsOutsideGrid();
  showGridSize();
  renderGrid();
};

const handleGridSizeChange = () => {
  const rows = clampSize(byId("edRows").value, state.rows);
  const cols = clampSize(byId("edCols").value, state.cols);
  if (rows === state.rows && cols === state.cols) return showGridSize();
  setGridSize(rows, cols);
};

const fitRowsToImage = () => {
  if (!state.imageWidth) return;
  const rows = Math.round((state.cols * state.imageHeight) / state.imageWidth);
  setGridSize(rows, state.cols);
};

const updateEditorImageFromUrl = () => {
  const url = byId("edImgUrl").value;
  if (url) showImage(url);
};

const handleEditorFileUpload = (event) => {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    byId("edImgUrl").value = "";
    showImage(reader.result);
  };
  reader.readAsDataURL(file);
};

const clearEditorBombs = () => {
  state.bombs.clear();
  renderGrid();
};

const copyGeneratedCode = () =>
  navigator.clipboard.writeText(byId("edGeneratedCode").value);

const saveAndPlay = () => {
  const index = saveLevel();
  if (index >= 0) location.href = `index.html?nivel=custom-${index}`;
};

window.onload = () => {
  restoreSavedLevel();
  byId("edTitle").oninput = showGeneratedCode;
  byId("edRows").onchange = handleGridSizeChange;
  byId("edCols").onchange = handleGridSizeChange;
  showGridSize();
  showImage(state.image);
  renderGrid();
};