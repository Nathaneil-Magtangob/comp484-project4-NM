// 5 CSUN locations: Citrus Hall - E3 (required) + 4 campus buildings
const locations = [
  {
    name: "Citrus Hall — E3",
    bounds: {
      north: 34.23945,
      south: 34.23865,
      east: -118.52765,
      west: -118.52875
    }
  },
  {
    name: "University Library (Oviatt)",
    bounds: {
      north: 34.24055,
      south: 34.23965,
      east: -118.52875,
      west: -118.53005
    }
  },
  {
    name: "Bayramian Hall — B3",
    bounds: {
      north: 34.24085,
      south: 34.23995,
      east: -118.53095,
      west: -118.53205
    }
  },
  {
    name: "Sequoia Hall — D4",
    bounds: {
      north: 34.24105,
      south: 34.24015,
      east: -118.52785,
      west: -118.52885
    }
  },
  {
    name: "Student Recreation Center (SRC)",
    bounds: {
      north: 34.24055,
      south: 34.23945,
      east: -118.52455,
      west: -118.52595
    }
  }
];

let map;
let currentIndex = 0;
let score = 0;
let waitingForNext = false;
let mapRectangles = [];

// Timer variables
let timerId = null;
let startTime = 0;
let elapsedTime = 0;

// Page elements
const targetNameEl = document.getElementById("target-name");
const progressEl = document.getElementById("progress-display");
const scoreEl = document.getElementById("score-display");
const timerEl = document.getElementById("timer-display");
const bestScoreEl = document.getElementById("best-score-display");
const feedbackEl = document.getElementById("feedback-banner");

const summaryOverlay = document.getElementById("summary-overlay");
const finalCorrectEl = document.getElementById("final-correct");
const finalTimeEl = document.getElementById("final-time");
const playerNameInput = document.getElementById("player-name");
const saveScoreBtn = document.getElementById("save-score-btn");
const restartBtn = document.getElementById("restart-btn");
const leaderboardList = document.getElementById("leaderboard-list");
const clearScoresBtn = document.getElementById("clear-scores-btn");

// Called automatically by the Google Maps script tag
function initMap() {
  const csunCoords = { lat: 34.2400, lng: -118.5284 };

  map = new google.maps.Map(document.getElementById("map"), {
    center: csunCoords,
    zoom: 17,
    // Lock panning, zooming, and default controls
    gestureHandling: "none",
    zoomControl: false,
    scrollwheel: false,
    disableDoubleClickZoom: true, // Prevents double-click from zooming instead of guessing
    draggable: false,
    keyboardShortcuts: false,
    disableDefaultUI: true,
    // Hide building labels so answers aren't visible on the map
    styles: [
      {
        featureType: "poi",
        elementType: "labels",
        stylers: [{ visibility: "off" }]
      }
    ]
  });

  map.addListener("dblclick", function (event) {
    checkGuess(event.latLng);
  });

  showHighScores();
  startGame();
}

function startGame() {
  currentIndex = 0;
  score = 0;
  waitingForNext = false;
  elapsedTime = 0;

  // Remove any green/red boxes from the previous round
  for (let i = 0; i < mapRectangles.length; i++) {
    mapRectangles[i].setMap(null);
  }
  mapRectangles = [];

  summaryOverlay.classList.add("hidden");
  saveScoreBtn.disabled = false;
  saveScoreBtn.textContent = "Save High Score";

  updateDisplay();
  updateFeedback("Double-click anywhere on the map to guess", "neutral");
  startTimer();
}

function checkGuess(clickedLatLng) {
  // Ignore extra double-clicks while showing feedback or after game ends
  if (waitingForNext || currentIndex >= locations.length) {
    return;
  }

  waitingForNext = true;

  const target = locations[currentIndex];
  const lat = clickedLatLng.lat();
  const lng = clickedLatLng.lng();

  // Check if the double-click falls inside the target building's lat/lng bounds
  const isCorrect =
    lat <= target.bounds.north &&
    lat >= target.bounds.south &&
    lng <= target.bounds.east &&
    lng >= target.bounds.west;

  if (isCorrect) {
    score++;
    scoreEl.textContent = score;
    updateFeedback("Correct! You found " + target.name + ".", "correct");
    drawBox(target.bounds, "#22c55e"); // Green for correct
  } else {
    updateFeedback("Wrong! " + target.name + " is shown in red.", "wrong");
    drawBox(target.bounds, "#ef4444"); // Red for incorrect
  }

  // Pause briefly so the user can see the highlighted building before moving on
  setTimeout(function () {
    currentIndex++;

    if (currentIndex < locations.length) {
      updateDisplay();
      updateFeedback("Double-click the next target location", "neutral");
      waitingForNext = false;
    } else {
      finishGame();
    }
  }, 1400);
}

function drawBox(bounds, color) {
  const box = new google.maps.Rectangle({
    strokeColor: color,
    strokeOpacity: 0.9,
    strokeWeight: 3,
    fillColor: color,
    fillOpacity: 0.4,
    map: map,
    bounds: bounds
  });

  mapRectangles.push(box);
}

function updateDisplay() {
  targetNameEl.textContent = locations[currentIndex].name;
  progressEl.textContent = (currentIndex + 1) + " / " + locations.length;
  scoreEl.textContent = score;
}

function updateFeedback(message, type) {
  feedbackEl.textContent = message;
  feedbackEl.className = "feedback-pill " + type;
}

// Timer functions
function startTimer() {
  clearInterval(timerId);
  startTime = Date.now();

  timerId = setInterval(function () {
    elapsedTime = Date.now() - startTime;
    timerEl.textContent = formatTime(elapsedTime);
  }, 100);
}

function formatTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const tenths = Math.floor((ms % 1000) / 100);

  const minStr = String(minutes).padStart(2, "0");
  const secStr = String(seconds).padStart(2, "0");

  return minStr + ":" + secStr + "." + tenths;
}

function finishGame() {
  clearInterval(timerId);
  finalCorrectEl.textContent = score;
  finalTimeEl.textContent = formatTime(elapsedTime);
  summaryOverlay.classList.remove("hidden");
}

// High Score functions using localStorage
function getSavedScores() {
  const saved = localStorage.getItem("csunMapHighScores");
  if (!saved) {
    return [];
  }
  return JSON.parse(saved);
}

function saveScore() {
  const name = playerNameInput.value.trim() || "Student";
  const scores = getSavedScores();

  scores.push({
    name: name,
    score: score,
    timeMs: elapsedTime
  });

  // Sort by highest score first; use fastest time to break ties
  scores.sort(function (a, b) {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.timeMs - b.timeMs;
  });

  // Keep only the top 8 runs
  const topScores = scores.slice(0, 8);
  localStorage.setItem("csunMapHighScores", JSON.stringify(topScores));

  saveScoreBtn.disabled = true;
  saveScoreBtn.textContent = "Saved!";
  showHighScores();
}

function showHighScores() {
  const scores = getSavedScores();
  leaderboardList.innerHTML = "";

  if (scores.length === 0) {
    bestScoreEl.textContent = "—";
    const emptyItem = document.createElement("li");
    emptyItem.textContent = "No scores saved yet.";
    leaderboardList.appendChild(emptyItem);
    return;
  }

  bestScoreEl.textContent = scores[0].score + "/5 (" + formatTime(scores[0].timeMs) + ")";

  for (let i = 0; i < scores.length; i++) {
    const entry = scores[i];
    const li = document.createElement("li");

    const nameSpan = document.createElement("span");
    nameSpan.textContent = "#" + (i + 1) + " " + entry.name;

    const statsSpan = document.createElement("span");
    statsSpan.className = "lb-score";
    statsSpan.textContent = entry.score + "/5 · " + formatTime(entry.timeMs);

    li.appendChild(nameSpan);
    li.appendChild(statsSpan);
    leaderboardList.appendChild(li);
  }
}

// Button event listeners
saveScoreBtn.addEventListener("click", saveScore);
restartBtn.addEventListener("click", startGame);
clearScoresBtn.addEventListener("click", function () {
  localStorage.removeItem("csunMapHighScores");
  showHighScores();
});