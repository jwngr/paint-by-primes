import { viewer } from "../painting/viewer";
import { pixelate } from "./pixels";
import { ink } from "../painting/render";
import catalog from "../gallery/catalog.json";

const targets = [256, 625, 1024, 1600, 2500, 3969];
export function mountStudio() {
  const studio = document.querySelector("#studio");
  const drop = studio.querySelector("#drop");
  const editor = studio.querySelector("#editor");
  const file = drop.querySelector("input");
  const slider = editor.querySelector("input");
  const status = editor.querySelector("#status");
  const button = editor.querySelector("#search");
  const palette = editor.querySelector("#palette");
  const update = viewer(editor.querySelector(".preview"), "Paint by Primes");
  let image,
    grid,
    mapping,
    worker,
    request = 0,
    finished = false;
  function cancel() {
    worker?.terminate();
    worker = null;
    finished = false;
    button.textContent = "Find a prime";
  }
  function preview() {
    cancel();
    grid.digits = Array.from(grid.pixels, (i) => mapping[i]).join("");
    palette.replaceChildren();
    grid.palette.forEach((color, i) => {
      const select = document.createElement("select");
      select.setAttribute("aria-label", "Digit for " + color);
      select.style.backgroundColor = color;
      select.style.color = ink(color);
      mapping.forEach((d) => select.add(new Option(d, d)));
      select.value = mapping[i];
      select.onchange = () => {
        const j = mapping.indexOf(Number(select.value));
        [mapping[i], mapping[j]] = [mapping[j], mapping[i]];
        if (mapping[grid.pixels[0]] === 0) {
          [mapping[i], mapping[j]] = [mapping[j], mapping[i]];
          select.value = mapping[i];
          status.textContent = "The first digit can’t be zero.";
          return;
        }
        preview();
        palette.children[i].focus();
      };
      palette.append(select);
    });
    update(grid, { draft: true, fade: true });
    status.textContent =
      grid.digits.length > 1200
        ? "Larger pictures can take minutes. You can stop at any time."
        : "Try swapping digits, or search with these colors.";
  }
  slider.oninput = () => {
    grid = pixelate(image, targets[slider.value]);
    mapping = [1, 8, 7, 2, 6, 3, 9, 4, 5, 0];
    if (mapping[grid.pixels[0]] === 0) mapping.reverse();
    editor.querySelector("output").textContent =
      grid.pixels.length.toLocaleString() + " digits";
    preview();
  };
  button.onclick = () => {
    if (worker || finished) {
      preview();
      return;
    }
    worker = new Worker(new URL("./search.worker.js", import.meta.url), {
      type: "module",
    });
    button.textContent = "Stop search";
    status.textContent = "Testing nearby numbers…";
    worker.onerror = () => {
      cancel();
      status.textContent = "Search failed. Try refreshing the page.";
    };
    worker.onmessage = ({ data }) => {
      if (data.type === "progress") {
        status.textContent = "Tested " + data.checked + " candidates…";
        return;
      }
      cancel();
      if (data.type === "error") {
        status.textContent = data.message;
        return;
      }
      const digits = data.primeNumberString;
      const changes = Array.from(digits).filter(
        (d, i) => d !== grid.digits[i],
      ).length;
      update({ ...grid, digits }, { fade: true });
      status.textContent =
        "Probable prime found! " +
        changes +
        " digit" +
        (changes === 1 ? "" : "s") +
        " changed.";
      button.textContent = "Back to preview";
      finished = true;
    };
    worker.postMessage(grid.digits);
  };
  async function openImage(src, name) {
    const id = ++request;
    cancel();
    const next = new Image();
    next.src = src;
    try {
      await next.decode();
      if (id !== request) return;
      if (
        next.naturalWidth / next.naturalHeight > 10 ||
        next.naturalHeight / next.naturalWidth > 10
      )
        throw Error();
      image = next;
      editor.hidden = false;
      drop.hidden = true;
      editor.querySelector("h3").textContent = name;
      slider.value = 2;
      slider.oninput();
    } catch {
      if (id !== request) return;
      drop.hidden = false;
      editor.hidden = true;
      drop.querySelector("p").textContent =
        "Try a different image, up to a 10∶1 aspect ratio.";
    } finally {
      if (src.startsWith("blob:")) URL.revokeObjectURL(src);
    }
    studio.scrollIntoView();
  }
  function upload(f) {
    if (f) openImage(URL.createObjectURL(f), f.name);
    file.value = "";
  }
  file.onchange = () => upload(file.files[0]);
  studio.ondragover = (e) => e.preventDefault();
  studio.ondrop = (e) => {
    e.preventDefault();
    upload(e.dataTransfer.files[0]);
  };
  studio.querySelector("#replace").onclick = () => file.click();
  studio.querySelector("#example").onclick = () => {
    const wave = catalog.find((item) => item.id === "wave");
    openImage(wave.src, wave.title);
  };
  return openImage;
}
