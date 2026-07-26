const slides = [...document.querySelectorAll(".slide")];
const previous = document.querySelector("#previous");
const next = document.querySelector("#next");
const counter = document.querySelector("#counter");
const progress = document.querySelector("#progress-bar");
const fullscreen = document.querySelector("#fullscreen");
const notesToggle = document.querySelector("#notes-toggle");
const notesPanel = document.querySelector("#notes-panel");

let current = Math.max(0, Math.min(slides.length - 1, Number(location.hash.slice(1)) - 1 || 0));

function render() {
  slides.forEach((slide, index) => {
    slide.classList.toggle("is-active", index === current);
    slide.setAttribute("aria-hidden", String(index !== current));
  });
  counter.textContent = `${current + 1} / ${slides.length}`;
  progress.style.width = `${((current + 1) / slides.length) * 100}%`;
  previous.disabled = current === 0;
  next.disabled = current === slides.length - 1;
  document.title = `${slides[current].dataset.title} — Study Room`;
  history.replaceState(null, "", `#${current + 1}`);
  notesPanel.textContent = slides[current].querySelector(".notes")?.textContent || "";
}

function move(amount) {
  current = Math.max(0, Math.min(slides.length - 1, current + amount));
  render();
}

previous.addEventListener("click", () => move(-1));
next.addEventListener("click", () => move(1));
fullscreen.addEventListener("click", () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
notesToggle.addEventListener("click", () => notesPanel.classList.toggle("is-open"));
document.addEventListener("keydown", (event) => {
  if (["ArrowRight", "PageDown", " "].includes(event.key)) { event.preventDefault(); move(1); }
  if (["ArrowLeft", "PageUp"].includes(event.key)) { event.preventDefault(); move(-1); }
  if (event.key === "Home") { current = 0; render(); }
  if (event.key === "End") { current = slides.length - 1; render(); }
  if (event.key.toLowerCase() === "n") notesPanel.classList.toggle("is-open");
  if (event.key.toLowerCase() === "f") fullscreen.click();
});
window.addEventListener("hashchange", () => {
  const requested = Number(location.hash.slice(1)) - 1;
  if (Number.isInteger(requested) && requested >= 0 && requested < slides.length) { current = requested; render(); }
});

render();
