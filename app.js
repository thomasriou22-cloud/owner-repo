const THEME_LABELS = {
  all: "Tous les thèmes",
  "science-fiction": "Science-fiction",
  culture: "Culture",
  politique: "Politique",
  cinema: "Cinéma"
};

const ROUNDS = {
  "round-1": {
    duration: 60,
    instruction: "Décrivez librement, sans prononcer le mot."
  },
  "round-2": {
    duration: 30,
    instruction: "Un seul mot par indice."
  },
  "round-3": {
    duration: 30,
    instruction: "Mimez la carte sans parler."
  }
};

const state = {
  teams: [],
  currentTeam: 0,
  theme: "all",
  round: "round-1",
  deck: [],
  cardIndex: 0,
  timeLeft: 60,
  timerId: null
};

const elements = {
  screens: {
    setup: document.querySelector("#setup-screen"),
    game: document.querySelector("#game-screen"),
    summary: document.querySelector("#summary-screen")
  },
  setupForm: document.querySelector("#setup-form"),
  teamNames: [document.querySelector("#team-1-name"), document.querySelector("#team-2-name")],
  themeSelect: document.querySelector("#theme-select"),
  roundSelect: document.querySelector("#round-select"),
  gameThemeLabel: document.querySelector("#game-theme-label"),
  scoreButtons: [document.querySelector("#team-1-score"), document.querySelector("#team-2-score")],
  scoreNames: [document.querySelector("#score-name-1"), document.querySelector("#score-name-2")],
  scorePoints: [document.querySelector("#score-points-1"), document.querySelector("#score-points-2")],
  turnIndicator: document.querySelector("#turn-indicator"),
  cardCategory: document.querySelector("#card-category"),
  cardPosition: document.querySelector("#card-position"),
  cardWord: document.querySelector("#card-word"),
  roundInstruction: document.querySelector("#round-instruction"),
  timeDisplay: document.querySelector("#time-display"),
  timerToggle: document.querySelector("#timer-toggle"),
  quitButton: document.querySelector("#quit-button"),
  switchTeamButton: document.querySelector("#switch-team-button"),
  endGameButton: document.querySelector("#end-game-button"),
  winnerTitle: document.querySelector("#winner-title"),
  summaryCopy: document.querySelector("#summary-copy"),
  finalScores: document.querySelector("#final-scores"),
  rulesDialog: document.querySelector("#rules-dialog")
};

function shuffle(cards) {
  const shuffled = [...cards];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  return shuffled;
}

function showScreen(name) {
  Object.entries(elements.screens).forEach(([screenName, screen]) => {
    screen.hidden = screenName !== name;
  });
}

function currentCard() {
  return state.deck[state.cardIndex];
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainingSeconds = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

function renderScoreboard() {
  state.teams.forEach((team, index) => {
    elements.scoreNames[index].textContent = team.name;
    elements.scorePoints[index].textContent = team.score;
    elements.scoreButtons[index].classList.toggle("is-active", state.currentTeam === index);
    elements.scoreButtons[index].setAttribute("aria-pressed", String(state.currentTeam === index));
  });
  elements.turnIndicator.textContent = `À ${state.teams[state.currentTeam].name} de jouer`;
}

function renderCard() {
  const card = currentCard();
  elements.cardCategory.textContent = THEME_LABELS[card.theme];
  elements.cardPosition.textContent = `Carte ${state.cardIndex + 1} / ${state.deck.length}`;
  elements.cardWord.textContent = card.word;
  elements.roundInstruction.textContent = ROUNDS[state.round].instruction;
}

function renderTimer() {
  elements.timeDisplay.textContent = formatTime(state.timeLeft);
  if (state.timerId) {
    elements.timerToggle.textContent = "Pause";
  } else if (state.timeLeft === 0) {
    elements.timerToggle.textContent = "Terminé";
  } else if (state.timeLeft === ROUNDS[state.round].duration) {
    elements.timerToggle.textContent = "Démarrer";
  } else {
    elements.timerToggle.textContent = "Reprendre";
  }
}

function stopTimer() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function startTimer() {
  if (state.timerId || state.timeLeft === 0) {
    return;
  }
  state.timerId = setInterval(() => {
    state.timeLeft -= 1;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      stopTimer();
    }
    renderTimer();
  }, 1000);
  renderTimer();
}

function resetTimer() {
  stopTimer();
  state.timeLeft = ROUNDS[state.round].duration;
  renderTimer();
}

function nextCard() {
  state.cardIndex += 1;
  if (state.cardIndex >= state.deck.length) {
    state.deck = shuffle(state.deck);
    state.cardIndex = 0;
  }
  renderCard();
}

function switchTeam() {
  state.currentTeam = state.currentTeam === 0 ? 1 : 0;
  renderScoreboard();
}

function startGame() {
  stopTimer();
  const theme = elements.themeSelect.value;
  const round = elements.roundSelect.value;
  state.teams = elements.teamNames.map((input, index) => ({
    name: input.value.trim() || `Équipe ${index + 1}`,
    score: 0
  }));
  state.currentTeam = 0;
  state.theme = theme;
  state.round = round;
  state.deck = shuffle(TIME_UP_CARDS.filter((card) => theme === "all" || card.theme === theme));
  state.cardIndex = 0;
  state.timeLeft = ROUNDS[round].duration;
  elements.gameThemeLabel.textContent = THEME_LABELS[theme];
  showScreen("game");
  renderScoreboard();
  renderCard();
  renderTimer();
}

function endGame() {
  stopTimer();
  const [firstTeam, secondTeam] = state.teams;
  if (firstTeam.score === secondTeam.score) {
    elements.winnerTitle.textContent = "Égalité !";
    elements.summaryCopy.textContent = "Beau jeu, tout le monde.";
  } else {
    const winner = firstTeam.score > secondTeam.score ? firstTeam : secondTeam;
    elements.winnerTitle.textContent = `${winner.name} gagne !`;
    elements.summaryCopy.textContent = "Une belle partie. Voulez-vous rejouer ?";
  }
  elements.finalScores.replaceChildren();
  state.teams.forEach((team) => {
    const row = document.createElement("div");
    const name = document.createElement("span");
    const score = document.createElement("strong");
    row.className = "final-score-row";
    name.textContent = team.name;
    score.textContent = `${team.score} point${team.score > 1 ? "s" : ""}`;
    row.append(name, score);
    elements.finalScores.append(row);
  });
  showScreen("summary");
}

function returnToSetup() {
  stopTimer();
  showScreen("setup");
}

elements.setupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  startGame();
});

elements.scoreButtons.forEach((button, index) => {
  button.addEventListener("click", () => {
    state.currentTeam = index;
    renderScoreboard();
  });
});

elements.timerToggle.addEventListener("click", () => {
  if (state.timerId) {
    stopTimer();
    renderTimer();
  } else {
    startTimer();
  }
});

document.querySelector("#timer-reset").addEventListener("click", resetTimer);
document.querySelector("#pass-button").addEventListener("click", nextCard);
document.querySelector("#next-button").addEventListener("click", nextCard);
document.querySelector("#correct-button").addEventListener("click", () => {
  state.teams[state.currentTeam].score += 1;
  renderScoreboard();
  nextCard();
});
elements.switchTeamButton.addEventListener("click", switchTeam);
elements.endGameButton.addEventListener("click", endGame);
elements.quitButton.addEventListener("click", returnToSetup);
document.querySelector("#play-again-button").addEventListener("click", startGame);
document.querySelector("#home-button").addEventListener("click", returnToSetup);
document.querySelector("#brand-button").addEventListener("click", returnToSetup);

document.querySelector("#rules-button").addEventListener("click", () => elements.rulesDialog.showModal());
document.querySelector("#close-rules-button").addEventListener("click", () => elements.rulesDialog.close());
document.querySelector("#understand-button").addEventListener("click", () => elements.rulesDialog.close());
elements.rulesDialog.addEventListener("click", (event) => {
  if (event.target === elements.rulesDialog) {
    elements.rulesDialog.close();
  }
});
