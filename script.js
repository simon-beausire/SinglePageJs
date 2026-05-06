const vitesse = 170;
const STORAGE_KEY = "snakeState";

let nbLignes = 15;
let nbColonnes = 15;

const divGrille = document.getElementById("grille");
const scoreElement = document.getElementById("score");
const bestScoreElement = document.getElementById("best-score");
const finalScoreElement = document.getElementById("final-score");
const victoryScoreElement = document.getElementById("victory-score");
const menu = document.getElementById("menu");
const gameOverOverlay = document.getElementById("game-over");
const victoryOverlay = document.getElementById("victory");
const restartBtn = document.getElementById("restart-btn");
const menuBtn = document.getElementById("menu-btn");
const victoryRestartBtn = document.getElementById("victory-restart-btn");
const victoryMenuBtn = document.getElementById("victory-menu-btn");
const startForm = document.getElementById("start-form");
const gridSizeSelect = document.getElementById("grid-size");
const modSelect = document.getElementById("mod-select");
const playerNameInput = document.getElementById("player-name");
const leaderboardList = document.getElementById("leaderboard-list");

let grille = [];
let gameLoop = null;
let score = 0;
let bestScore = 0;
let isGameRunning = false;
let selectedGridSize = 15;
let selectedMod = "classic";
let playerName = "Joueur";
let direction = [0, 1];
let prochaineDirection = [0, 1];
let serpent = [];
let pommes = [];
let topScores = [];

function loadLocalState() {
  try {
    const rawState = localStorage.getItem(STORAGE_KEY);
    if (!rawState) {
      return;
    }

    const parsedState = JSON.parse(rawState);
    if (Number.isFinite(parsedState.bestScore)) {
      bestScore = parsedState.bestScore;
    }
    if (
      Number.isFinite(parsedState.gridSize) &&
      parsedState.gridSize >= 4 &&
      parsedState.gridSize <= 20
    ) {
      selectedGridSize = parsedState.gridSize;
      nbLignes = selectedGridSize;
      nbColonnes = selectedGridSize;
      gridSizeSelect.value = String(selectedGridSize);
    }
    if (["classic", "multi"].includes(parsedState.mod)) {
      selectedMod = parsedState.mod;
      modSelect.value = selectedMod;
    } else {
      selectedMod = "classic";
    }
    if (
      typeof parsedState.playerName === "string" &&
      parsedState.playerName.trim()
    ) {
      playerName = parsedState.playerName.trim().slice(0, 24);
      playerNameInput.value = playerName;
    }
    if (Array.isArray(parsedState.topScores)) {
      topScores = parsedState.topScores;
    }
  } catch (error) {
    bestScore = 0;
    selectedGridSize = 15;
    selectedMod = "classic";
    playerName = "Joueur";
    topScores = [];
  }
}

function saveLocalState() {
  const state = {
    bestScore,
    gridSize: selectedGridSize,
    mod: selectedMod,
    playerName,
    topScores,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function isMultiMode() {
  return selectedMod === "multi";
}

function buildGridSizeOptions() {
  gridSizeSelect.innerHTML = "";
  for (let size = 4; size <= 20; size++) {
    const option = document.createElement("option");
    option.value = String(size);
    option.textContent = `${size} x ${size}`;
    if (size === selectedGridSize) {
      option.selected = true;
    }
    gridSizeSelect.appendChild(option);
  }
}

function initialiserSerpentCentre() {
  const centre = Math.floor(nbLignes / 2);
  serpent = [
    { i: centre, j: centre },
    { i: centre, j: centre - 1 },
    { i: centre, j: centre - 2 },
  ];
}

function resetState() {
  grille = [];
  for (let i = 0; i < nbLignes; i++) {
    grille.push(new Array(nbColonnes).fill(0));
  }

  initialiserSerpentCentre();
  direction = [0, 1];
  prochaineDirection = [0, 1];
  score = 0;
  pommes = [];

  serpent.forEach((partie) => {
    grille[partie.i][partie.j] = 1;
  });

  remplirPommes();
  updateScoreUI();
  afficher();
}

function demarrerPartie() {
  resetState();
  isGameRunning = true;
  menu.classList.remove("visible");
  gameOverOverlay.classList.remove("visible");
  victoryOverlay.classList.remove("visible");

  if (gameLoop) {
    clearInterval(gameLoop);
  }
  gameLoop = setInterval(updateJeu, vitesse);
}

function terminerPartie() {
  isGameRunning = false;
  clearInterval(gameLoop);
  gameLoop = null;

  finalScoreElement.textContent = `${score}`;
  gameOverOverlay.classList.add("visible");
  sauvegarderScore(score);
}

function terminerVictoire() {
  isGameRunning = false;
  clearInterval(gameLoop);
  gameLoop = null;

  victoryScoreElement.textContent = `${score}`;
  victoryOverlay.classList.add("visible");
  sauvegarderScore(score);
}

function updateJeu() {
  direction = prochaineDirection;
  const teteActuelle = serpent[0];
  const nouvelleTete = {
    i: teteActuelle.i + direction[0],
    j: teteActuelle.j + direction[1],
  };

  if (
    nouvelleTete.i < 0 ||
    nouvelleTete.i >= nbLignes ||
    nouvelleTete.j < 0 ||
    nouvelleTete.j >= nbColonnes ||
    grille[nouvelleTete.i][nouvelleTete.j] === 1
  ) {
    terminerPartie();
    return;
  }

  serpent.unshift(nouvelleTete);
  const indexPomme = trouverIndexPomme(nouvelleTete.i, nouvelleTete.j);

  if (indexPomme !== -1) {
    score += 10;
    pommes.splice(indexPomme, 1);
    updateScoreUI();
    if (serpent.length === nbLignes * nbColonnes) {
      afficher();
      terminerVictoire();
      return;
    }
    remplirPommes();
  } else {
    const queue = serpent.pop();
    grille[queue.i][queue.j] = 0;
  }

  grille[nouvelleTete.i][nouvelleTete.j] = 1;
  afficher();
}

function trouverIndexPomme(i, j) {
  return pommes.findIndex((pomme) => pomme.i === i && pomme.j === j);
}

function ajouterPomme() {
  let i;
  let j;
  let essais = 0;

  do {
    i = Math.floor(Math.random() * nbLignes);
    j = Math.floor(Math.random() * nbColonnes);
    essais += 1;
  } while (grille[i][j] !== 0 && essais < nbLignes * nbColonnes);

  if (grille[i][j] !== 0) {
    return false;
  }

  pommes.push({ i, j });
  grille[i][j] = 2;
  return true;
}

function remplirPommes() {
  const nombreVise = isMultiMode() ? 3 : 1;
  let essaisAjout = 0;
  const maxAjouts = nbLignes * nbColonnes;

  while (pommes.length < nombreVise) {
    const ajoutee = ajouterPomme();
    essaisAjout += 1;

    if (!ajoutee || essaisAjout >= maxAjouts) {
      break;
    }
  }
}

function afficher() {
  divGrille.innerHTML = "";
  divGrille.style.setProperty("--lignes", nbLignes);
  divGrille.style.setProperty("--colonnes", nbColonnes);
  const tete = serpent[0];

  for (let i = 0; i < nbLignes; i++) {
    for (let j = 0; j < nbColonnes; j++) {
      const cellule = document.createElement("div");
      cellule.classList.add("case");
      if ((i + j) % 2 === 0) cellule.classList.add("case-sombre");
      if (grille[i][j] === 1) cellule.classList.add("serpent");
      if (tete && tete.i === i && tete.j === j)
        cellule.classList.add("serpent-tete");
      else if (grille[i][j] === 2) cellule.classList.add("pomme");
      divGrille.appendChild(cellule);
    }
  }
}

function updateScoreUI() {
  scoreElement.textContent = String(score);
  bestScoreElement.textContent = String(bestScore);
}

function renderTopScores() {
  leaderboardList.innerHTML = "";

  if (topScores.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.textContent = "Aucun score enregistre";
    leaderboardList.appendChild(emptyItem);
    return;
  }

  topScores.slice(0, 3).forEach((entry) => {
    const item = document.createElement("li");
    const safeName =
      typeof entry.name === "string" && entry.name.trim()
        ? entry.name.trim()
        : "Anonyme";
    const safeScore = Number.isFinite(Number(entry.score))
      ? Number(entry.score)
      : 0;
    item.textContent = `${safeName} - ${safeScore}`;
    leaderboardList.appendChild(item);
  });
}

async function chargerMeilleurScore() {
  try {
    const response = await fetch("/api/highscore");
    if (!response.ok) {
      throw new Error("Impossible de charger le meilleur score");
    }
    const data = await response.json();
    bestScore = Number(data.highScore) || 0;
    updateScoreUI();
  } catch (error) {
    updateScoreUI();
  }
}

async function chargerClassement() {
  try {
    const response = await fetch("/api/leaderboard");
    if (!response.ok) {
      throw new Error("Impossible de charger le classement");
    }

    const data = await response.json();
    if (Array.isArray(data.top)) {
      topScores = data.top;
      saveLocalState();
    }
  } catch (error) {
    renderTopScores();
    return;
  }

  renderTopScores();
}

function updateLocalLeaderboard(scorePartie) {
  const entry = {
    name: playerName,
    score: scorePartie,
  };
  topScores = [...topScores, entry]
    .sort((a, b) => Number(b.score) - Number(a.score))
    .slice(0, 3);
  saveLocalState();
  renderTopScores();
}

async function sauvegarderScore(scorePartie) {
  if (scorePartie > bestScore) {
    bestScore = scorePartie;
    updateScoreUI();
  }

  updateLocalLeaderboard(scorePartie);
  saveLocalState();

  try {
    const response = await fetch("/api/highscore", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ score: scorePartie, playerName }),
    });

    if (!response.ok) {
      throw new Error("Impossible de sauvegarder le score");
    }

    const data = await response.json();
    bestScore = Number(data.highScore) || bestScore;
    updateScoreUI();
    saveLocalState();
    await chargerClassement();
  } catch (error) {
    updateScoreUI();
  }
}

document.addEventListener("keydown", (event) => {
  if (event.key.startsWith("Arrow")) {
    event.preventDefault();
  }

  if (!isGameRunning) {
    return;
  }

  const touche = event.key;

  if (touche === "ArrowUp" && direction[0] !== 1) {
    prochaineDirection = [-1, 0];
  } else if (touche === "ArrowDown" && direction[0] !== -1) {
    prochaineDirection = [1, 0];
  } else if (touche === "ArrowLeft" && direction[1] !== 1) {
    prochaineDirection = [0, -1];
  } else if (touche === "ArrowRight" && direction[1] !== -1) {
    prochaineDirection = [0, 1];
  }
});

startForm.addEventListener("submit", (event) => {
  event.preventDefault();
  playerName = playerNameInput.value.trim().slice(0, 24) || "Joueur";
  playerNameInput.value = playerName;
  selectedGridSize = Number(gridSizeSelect.value);
  selectedMod = modSelect.value;
  nbLignes = selectedGridSize;
  nbColonnes = selectedGridSize;
  saveLocalState();
  demarrerPartie();
});

gridSizeSelect.addEventListener("change", (event) => {
  selectedGridSize = Number(event.target.value);
  nbLignes = selectedGridSize;
  nbColonnes = selectedGridSize;
  saveLocalState();
  if (!isGameRunning) {
    resetState();
  }
});

modSelect.addEventListener("change", (event) => {
  selectedMod = event.target.value;
  saveLocalState();
  if (!isGameRunning) {
    resetState();
  }
});

restartBtn.addEventListener("click", demarrerPartie);
victoryRestartBtn.addEventListener("click", demarrerPartie);

menuBtn.addEventListener("click", () => {
  isGameRunning = false;
  if (gameLoop) {
    clearInterval(gameLoop);
    gameLoop = null;
  }
  gameOverOverlay.classList.remove("visible");
  victoryOverlay.classList.remove("visible");
  menu.classList.add("visible");
  renderTopScores();
});

victoryMenuBtn.addEventListener("click", () => {
  isGameRunning = false;
  if (gameLoop) {
    clearInterval(gameLoop);
    gameLoop = null;
  }
  victoryOverlay.classList.remove("visible");
  gameOverOverlay.classList.remove("visible");
  menu.classList.add("visible");
  renderTopScores();
});

loadLocalState();
buildGridSizeOptions();
modSelect.value = selectedMod;
renderTopScores();
chargerMeilleurScore();
chargerClassement();
resetState();
