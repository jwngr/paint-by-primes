import catalog from "./catalog.json";
import { viewer } from "../painting/viewer";

function exhibit(item, openImage) {
  const card = document.createElement("article");
  card.id = item.id;
  card.innerHTML = `<div class="art"></div><h3><a href="#${item.id}">${item.title}</a></h3>
 <p>${item.credit}</p><label>Resolution <output></output>
 <input type="range" min="0" disabled aria-label="${item.title} resolution"></label>
 <button class="link">Make your own version ↗</button>`;
  card.querySelector("button").onclick = () => openImage(item.src, item.title);
  const slider = card.querySelector("input");
  const output = card.querySelector("output");
  const root = card.querySelector(".art");
  async function load() {
    try {
      const response = await fetch("/art/" + item.id + ".json");
      const sizes = await response.json();
      const update = viewer(root, item.title);
      slider.max = sizes.length - 1;
      slider.value = slider.max;
      slider.disabled = false;
      slider.oninput = () => {
        const data = sizes[slider.valueAsNumber];
        output.textContent = data.digits.length.toLocaleString() + " digits";
        slider.setAttribute("aria-valuetext", output.textContent);
        update(data, { fade: true });
      };
      slider.oninput();
    } catch {
      root.innerHTML = "<button>Retry loading artwork</button>";
      root.firstChild.onclick = load;
    }
  }
  load();
  return card;
}
export function mountGallery(openImage) {
  const collection = document.querySelector("#collection");
  for (const item of catalog) collection.append(exhibit(item, openImage));
}
