import { animal, names } from "../../src/animals/art";
import { samples } from "../../src/animals/numbers";
import { draw } from "../../src/painting/render";
import catalog from "../../src/gallery/catalog.json";

const $ = (s) => document.querySelector(s);
const stage = $("main");
const motion = matchMedia("(prefers-reduced-motion: no-preference)").matches;
const random = (n) => Math.floor(Math.random() * n);
function pick() {
  const pool = names.map((_, i) => i);
  return Array.from(
    { length: 4 },
    () => pool.splice(random(pool.length), 1)[0],
  );
}
function mascot(i) {
  return `<button class="pet pet${i}" title="${names[i]} · ${i}" aria-label="Wake the ${names[i]}" data-i="${i}">${animal(i)}</button>`;
}
const [a, b, c, d] = pick();
$("#brand").innerHTML =
  mascot(a) +
  mascot(b) +
  "<strong>Paint by Primes</strong>" +
  mascot(c) +
  mascot(d);
const pets = [...document.querySelectorAll("#brand button")];
const motions = [
  "tilt",
  "stretch",
  "dip",
  "pounce",
  "tilt",
  "dip",
  "slide",
  "snap",
  "stretch",
  "slide",
];
function wake(pet) {
  if (pet.classList.contains("woken")) return;
  pet.classList.add("woken");
  if (motion)
    pet.querySelector("svg").style.animation =
      motions[pet.dataset.i] + " 1.05s ease-in-out";
  setTimeout(() => {
    pet.classList.remove("woken");
    pet.querySelector("svg").style.animation = "";
  }, 1200);
}
for (const pet of pets) {
  pet.onclick = pet.onpointerenter = () => wake(pet);
}
function surprise() {
  if (!document.hidden && motion) wake(pets[random(4)]);
  setTimeout(surprise, 2700 + random(4300));
}
setTimeout(surprise, 1100);
const directions = ["Poster", "After dark", "Print shop", "Orbit"];
$("nav").innerHTML = directions
  .map((name, i) => `<a href="#${i + 1}"><b>0${i + 1}</b> ${name}</a>`)
  .join("");
const controls =
  '<button aria-label="Previous" class="prev">←</button><button aria-label="Next" class="next">→</button>';
function cycle(size, initial, show) {
  let index = initial;
  $(".prev").onclick = () => show((index = (index + size - 1) % size));
  $(".next").onclick = () => show((index = (index + 1) % size));
  show(index);
}
function animalCanvas(i) {
  const canvas = document.createElement("canvas");
  const { colors, digits, prime } = samples[i];
  draw(
    canvas,
    { width: 33, height: 44, palette: colors, pixels: digits, digits: prime },
    { cell: 26 },
  );
  return canvas;
}
function poster() {
  stage.innerHTML = `<div class="copy"><h1></h1><div class="under"><div class="arrows">${controls}</div><p>One picture. 1,452 digits.<br>One enormous prime number.</p></div></div>
 <button class="giant" aria-label="Reveal the digits"></button>
 <div class="burst">See the<br>digits!<span>↗</span></div>
 <div class="ticker"></div>`;
  const giant = $(".giant");
  $(".burst").onclick = () => giant.click();
  giant.onclick = () => {
    const seen = giant.classList.toggle("revealed");
    $(".burst").innerHTML = seen
      ? "Back to<br>sleep<span>↺</span>"
      : "See the<br>digits!<span>↗</span>";
  };
  cycle(10, 3, (i) => {
    $(".copy h1").innerHTML =
      `THIS<br><span>${names[i].toUpperCase()}</span><br>IS PRIME.`;
    giant.innerHTML = animal(i);
    giant.append(animalCanvas(i));
    giant.classList.remove("revealed");
    $(".burst").innerHTML = "See the<br>digits!<span>↗</span>";
    $(".ticker").textContent = samples[i].prime.slice(633);
    const word = $("h1 span");
    word.style.transform =
      "scaleX(" +
      Math.min(
        1,
        (stage.clientWidth * (innerWidth < 710 ? 0.57 : 0.52)) /
          word.offsetWidth,
      ) +
      ")";
  });
}

const art = catalog.slice(0, 4);
const images = new Map();
function load(item) {
  if (!images.has(item.id))
    images.set(
      item.id,
      fetch("/art/" + item.id + ".json")
        .then((r) => r.json())
        .then((rows) => rows.at(-1)),
    );
  return images.get(item.id);
}
function night() {
  stage.innerHTML = `<div class="nightcopy"><div class="edition"></div><h1></h1><p></p><div class="arrows">${controls}</div></div>
 <button class="light" aria-label="Zoom in on digits"><canvas></canvas></button>
 <span class="readout">＋ &nbsp; Click to magnify</span>`;
  const light = $(".light"),
    canvas = $(".light canvas");
  light.onpointermove = (e) => {
    const r = light.getBoundingClientRect();
    canvas.style.transformOrigin =
      ((e.clientX - r.x) / r.width) * 100 +
      "% " +
      ((e.clientY - r.y) / r.height) * 100 +
      "%";
  };
  light.onclick = () => {
    const zoom = light.classList.toggle("zoom");
    $(".readout").textContent = zoom ? "−   Zoom out" : "＋   Click to magnify";
  };
  let current;
  cycle(art.length, 0, async (i) => {
    const item = (current = art[i]);
    const { width, height, palette, pixels, digits } = await load(item);
    if (current !== item || !light.isConnected) return;
    light.classList.remove("zoom");
    $(".readout").textContent = "＋   Click to magnify";
    $(".edition").textContent =
      "Nº 0" + (i + 1) + "   /   04     +     " + item.credit;
    $(".nightcopy h1").innerHTML =
      digits.length.toLocaleString("en-US") + "<br><em>digits.</em>";
    $(".nightcopy p").innerHTML = "One prime number.<br>" + item.title + ".";
    canvas.width = width * 18;
    canvas.height = height * 18;
    const ctx = canvas.getContext("2d");
    ctx.globalAlpha = 0.32;
    for (let j = 0; j < digits.length; j++) {
      ctx.fillStyle = palette[pixels[j]];
      ctx.fillRect((j % width) * 18, Math.floor(j / width) * 18, 18, 18);
    }
    ctx.globalAlpha = 1;
    ctx.font = "bold 19px monospace";
    ctx.textAlign = "center";
    for (let j = 0; j < digits.length; j++) {
      const color = palette[pixels[j]];
      ctx.fillStyle = color;
      ctx.fillText(
        digits[j],
        (j % width) * 18 + 9,
        Math.floor(j / width) * 18 + 16,
      );
    }
  });
}
function prints() {
  stage.innerHTML = `<h1>Prime Editions</h1><div class="deck"></div><div class="printnav">${controls}<div><b></b><span></span></div></div>`;
  const deck = $(".deck");
  const items = [...art, catalog[5]];
  for (const [i, item] of items.entries()) {
    const print = document.createElement("button");
    print.className = "print";
    print.innerHTML = `<div class="paper"><img src="${item.src}" alt="${item.title}"><canvas></canvas></div><div class="caption">PBP — 0${i + 1}<b>✳</b><span></span></div>`;
    deck.append(print);
    load(item).then((data) => {
      draw(print.querySelector("canvas"), data, { cell: 15 });
      print.querySelector("span").textContent =
        data.digits.length.toLocaleString("en-US") + " DIGITS";
    });
  }
  function display(i) {
    $(".printnav b").textContent = items[i].title;
    $(".printnav span").textContent = items[i].credit;
    Array.from(deck.children).forEach((print, j) => {
      const pos = ((j - i + 7) % 5) - 2;
      print.dataset.pos = pos;
      print.style.setProperty("--pos", pos);
      print.style.setProperty("--depth", Math.abs(pos));
      print.style.zIndex = 4 - Math.abs(pos);
      print.classList.remove("flipped");
      print.onclick = () => {
        if (pos) display(j);
        else print.classList.toggle("flipped");
      };
      print.title = pos ? items[j].title : "Toggle original and prime";
    });
  }
  $(".prev").onclick = () => deck.querySelector('[data-pos="-1"]').click();
  $(".next").onclick = () => deck.querySelector('[data-pos="1"]').click();
  display(1);
}
function orbit() {
  stage.innerHTML = `<div class="planet"><div class="track"></div><div class="core"><h1>What does<br>a <i>prime</i><br>look like?</h1><p>Choose a creature</p></div></div>`;
  const planet = $(".planet"),
    core = $(".core");
  const original = core.innerHTML;
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5;
    const holder = document.createElement("div");
    holder.className = "satellite";
    holder.style.left = 50 + 50 * Math.sin(angle) + "%";
    holder.style.top = 50 - 50 * Math.cos(angle) + "%";
    holder.innerHTML = mascot(i);
    const pet = holder.firstElementChild;
    pet.onpointerenter = () => wake(pet);
    pet.onclick = () => {
      wake(pet);
      core.innerHTML =
        '<button aria-label="Back to all animals"></button><p>1,452 digits · ' +
        names[i] +
        " &nbsp; ×</p>";
      core.querySelector("button").append(animalCanvas(i));
      core.querySelector("button").onclick = () => (core.innerHTML = original);
    };
    planet.append(holder);
  }
  let last = performance.now(),
    rotation = 0;
  function move(now) {
    if (!planet.isConnected) return;
    if (
      !planet.querySelector(".pet:hover") &&
      !planet.matches(":focus-within") &&
      !core.querySelector("canvas")
    ) {
      rotation += Math.min(50, now - last) * 0.000056;
      for (let i = 0; i < 10; i++) {
        const sat = planet.children[i + 2],
          angle = rotation + (i * Math.PI) / 5;
        sat.style.left = 50 + 50 * Math.sin(angle) + "%";
        sat.style.top = 50 - 50 * Math.cos(angle) + "%";
      }
    }
    last = now;
    requestAnimationFrame(move);
  }
  if (motion) requestAnimationFrame(move);
}
function render() {
  const n = /^#[1-4]$/.test(location.hash) ? Number(location.hash[1]) : 1;
  document.body.className = "v" + n;
  document
    .querySelectorAll("nav a")
    .forEach((a, i) => a.setAttribute("aria-current", i === n - 1));
  [poster, night, prints, orbit][n - 1]();
}
window.onhashchange = render;
window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") $(".next")?.click();
  if (e.key === "ArrowLeft") $(".prev")?.click();
  if (/^[1-4]$/.test(e.key)) location.hash = e.key;
});
render();
