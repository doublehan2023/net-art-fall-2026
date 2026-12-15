const flowers = [
  {
    name: "Tulip",
    answers: ["tulip", "tulips"],
    image: "tulips.png",
    hint: "Look for smooth, cup-shaped blooms on upright stems. These spring flowers grow from bulbs.",
    fact: "Tulips grow from bulbs that store the energy they need to sprout and bloom in spring.",
  },
  {
    name: "Rose",
    answers: ["rose", "roses", "red rose", "red roses", "garden rose", "garden roses", "rosa"],
    image: "rose.jpg",
    hint: "Look for petals folded around one another in a spiral. Think of a flower often given on Valentine's Day.",
    fact: "A rose's sharp points are prickles. They grow from its outer tissues, while true thorns are modified branches.",
  },
  {
    name: "Sunflower",
    answers: ["sunflower", "sunflowers", "sun flower", "sun flowers", "common sunflower", "common sunflowers", "helianthus", "helianthus annuus"],
    image: "sunflower.jpg",
    hint: "Look for bright rays around a broad disk. The disk is where the seeds form.",
    fact: "A sunflower head is made of many small flowers. The tightly packed flowers in the central disk can each produce a seed.",
  },
  {
    name: "Daffodil",
    answers: ["daffodil", "daffodils", "narcissus", "narcissi", "narcissuses"],
    image: "daffodil.jpg",
    hint: "Look for a trumpet-shaped cup in the middle, surrounded by six petal-like segments.",
    fact: "The trumpet at the center of a daffodil is called the corona.",
  },
  {
    name: "Bearded iris",
    answers: ["iris", "irises", "bearded iris", "bearded irises", "german iris", "german irises", "tall bearded iris", "tall bearded irises", "iris germanica"],
    image: "iris.jpg",
    hint: "Look for petals that stand upright and others that droop. The drooping ones have a fuzzy stripe.",
    fact: "Iris growers call the upright petals standards and the drooping parts falls. The fuzzy strip on each fall gives the bearded iris its name.",
  },
];

const canvas = document.getElementById("art");
const ctx = canvas.getContext("2d");
const form = document.getElementById("guess-form");
const guess = document.getElementById("guess");
const submitGuess = document.getElementById("submit-guess");
const progress = document.getElementById("progress");
const hintButton = document.getElementById("hint-button");
const resetButton = document.getElementById("reset");
const hint = document.getElementById("hint");
const feedback = document.getElementById("feedback");
const fact = document.getElementById("fact");
const next = document.getElementById("next");

const size = canvas.width;
const smallest = size / 128;
const cursor = { x: size / 2, y: size / 2 };
const directions = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
const photoCanvas = document.createElement("canvas");
photoCanvas.width = size;
photoCanvas.height = size;
const photoCtx = photoCanvas.getContext("2d", { willReadFrequently: true });

const roundsPerGame = 3;
let roundFlowers;
let round = 0;
let phase = "loading";
let revealedPhoto;
let photoPixels;
let circles = [];

function makeCircle(x, y, radius) {
  const index = (Math.floor(y) * size + Math.floor(x)) * 4;
  const color = `rgb(${photoPixels[index]}, ${photoPixels[index + 1]}, ${photoPixels[index + 2]})`;
  return { x, y, radius, color };
}

function draw() {
  ctx.clearRect(0, 0, size, size);
  if (phase === "solved" || phase === "finished") {
    const scale = size / Math.max(revealedPhoto.naturalWidth, revealedPhoto.naturalHeight);
    const width = revealedPhoto.naturalWidth * scale;
    const height = revealedPhoto.naturalHeight * scale;
    ctx.drawImage(revealedPhoto, (size - width) / 2, (size - height) / 2, width, height);
    return;
  }

  for (const circle of circles) {
    ctx.beginPath();
    ctx.arc(circle.x, circle.y, circle.radius, 0, Math.PI * 2);
    ctx.fillStyle = circle.color;
    ctx.fill();
  }

  if (phase === "playing" && canvas.matches(":focus-visible")) {
    ctx.beginPath();
    ctx.arc(cursor.x, cursor.y, 7, 0, Math.PI * 2);
    ctx.strokeStyle = "white";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = "#2c392c";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function resetCircles() {
  if (phase !== "playing") return;
  cursor.x = size / 2;
  cursor.y = size / 2;
  circles = [makeCircle(cursor.x, cursor.y, size / 2)];
  draw();
}

function setControlsEnabled(enabled) {
  guess.disabled = !enabled;
  submitGuess.disabled = !enabled;
  hintButton.disabled = !enabled;
  resetButton.disabled = !enabled;
}

function startGame(moveFocus = false) {
  const available = [...flowers];
  roundFlowers = Array.from({ length: roundsPerGame }, () => {
    const index = Math.floor(Math.random() * available.length);
    return available.splice(index, 1)[0];
  });
  startRound(0, moveFocus);
}

function startRound(index, moveFocus = false) {
  round = index;
  phase = "loading";
  circles = [];
  form.hidden = false;
  hintButton.hidden = false;
  resetButton.hidden = false;
  form.reset();
  setControlsEnabled(false);
  canvas.tabIndex = -1;
  canvas.setAttribute("aria-label", "Hidden flower mosaic");
  progress.textContent = `Flower ${round + 1} of ${roundFlowers.length}`;
  hint.hidden = true;
  hintButton.textContent = "Show hint";
  hintButton.setAttribute("aria-expanded", "false");
  feedback.textContent = "Loading flower…";
  fact.hidden = true;
  next.hidden = true;
  draw();

  const flower = roundFlowers[round];
  const photo = new Image();
  photo.onload = () => {
    revealedPhoto = photo;
    const crop = Math.min(photo.naturalWidth, photo.naturalHeight);
    const left = (photo.naturalWidth - crop) / 2;
    const top = (photo.naturalHeight - crop) / 2;
    photoCtx.clearRect(0, 0, size, size);
    photoCtx.drawImage(photo, left, top, crop, crop, 0, 0, size, size);
    photoPixels = photoCtx.getImageData(0, 0, size, size).data;
    phase = "playing";
    feedback.textContent = "";
    canvas.tabIndex = 0;
    setControlsEnabled(true);
    resetCircles();
    if (moveFocus) canvas.focus();
  };
  photo.onerror = () => {
    feedback.textContent = "The flower image couldn't load. Try loading this round again.";
    next.textContent = "Retry photo";
    next.hidden = false;
    if (moveFocus) next.focus();
  };
  photo.src = `images/${flower.image}`;
}

function splitCircle(x, y) {
  if (phase !== "playing") return;
  for (let i = circles.length - 1; i >= 0; i--) {
    const circle = circles[i];
    if (circle.radius <= smallest || Math.hypot(x - circle.x, y - circle.y) > circle.radius) continue;

    const radius = circle.radius / 2;
    circles.splice(i, 1);
    circles.push(
      makeCircle(circle.x - radius, circle.y - radius, radius),
      makeCircle(circle.x + radius, circle.y - radius, radius),
      makeCircle(circle.x - radius, circle.y + radius, radius),
      makeCircle(circle.x + radius, circle.y + radius, radius),
    );
    draw();
    break;
  }
}

function interact(event) {
  if (!event.isPrimary) return;
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) * size) / rect.width;
  const y = ((event.clientY - rect.top) * size) / rect.height;
  splitCircle(x, y);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (phase !== "playing") return;

  const flower = roundFlowers[round];
  const answer = guess.value.trim().toLowerCase().replace(/\s+/g, " ");
  if (!flower.answers.includes(answer)) {
    feedback.textContent = answer ? "Try again. You can reveal more of the flower or open the hint." : "Enter a flower name first.";
    guess.select();
    return;
  }

  phase = "solved";
  setControlsEnabled(false);
  canvas.tabIndex = -1;
  canvas.setAttribute("aria-label", `Revealed flower photo: ${flower.name}`);
  hint.hidden = true;
  hintButton.setAttribute("aria-expanded", "false");
  feedback.textContent = `Correct! It's a ${flower.name.toLowerCase()}.`;
  fact.textContent = flower.fact;
  fact.hidden = false;
  next.textContent = round + 1 === roundFlowers.length ? "Finish game" : "Next flower";
  next.hidden = false;
  draw();
  next.focus();
});

hintButton.addEventListener("click", () => {
  hint.hidden = !hint.hidden;
  hint.textContent = roundFlowers[round].hint;
  hintButton.textContent = hint.hidden ? "Show hint" : "Hide hint";
  hintButton.setAttribute("aria-expanded", String(!hint.hidden));
});

next.addEventListener("click", () => {
  if (phase === "loading") {
    startRound(round, true);
  } else if (phase === "finished") {
    startGame(true);
  } else if (round + 1 < roundFlowers.length) {
    startRound(round + 1, true);
  } else {
    phase = "finished";
    form.hidden = true;
    hintButton.hidden = true;
    resetButton.hidden = true;
    fact.hidden = true;
    progress.textContent = "Game complete";
    feedback.textContent = `You identified all ${roundFlowers.length} flowers!`;
    next.textContent = "Play again";
  }
});

canvas.addEventListener("keydown", (event) => {
  if (phase !== "playing") return;
  const direction = directions[event.key];
  if (Array.isArray(direction)) {
    event.preventDefault();
    const step = event.shiftKey ? smallest / 2 : smallest * 3;
    cursor.x = Math.max(0, Math.min(size, cursor.x + direction[0] * step));
    cursor.y = Math.max(0, Math.min(size, cursor.y + direction[1] * step));
    draw();
  } else if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    splitCircle(cursor.x, cursor.y);
  }
});

canvas.addEventListener("focus", draw);
canvas.addEventListener("blur", draw);
canvas.addEventListener("pointermove", interact);
canvas.addEventListener("pointerdown", interact);
resetButton.addEventListener("click", resetCircles);
startGame();
