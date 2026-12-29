import { draw } from "./render";

export function viewer(root, title) {
  root.innerHTML = `<div class="viewport"><canvas></canvas></div>
 <div class="tools"><button aria-label="Zoom out">−</button><button aria-label="Reset zoom">100%</button><button aria-label="Zoom in">+</button>
 <button class="link">Read number</button><button class="link">Save PNG</button></div>
 <pre hidden tabindex="0"></pre>`;
  const frame = root.querySelector(".viewport");
  const canvas = root.querySelector("canvas");
  canvas.setAttribute("aria-label", title);
  const [minus, reset, plus, read, save] = root.querySelectorAll("button");
  const number = root.querySelector("pre");
  let zoom = 1,
    x = 0,
    y = 0,
    painting,
    settings,
    opacity;
  function transform(value, px = 0, py = 0) {
    const next = Math.min(16, Math.max(1, value));
    function clamp(offset, point, size, space) {
      const limit = Math.max(0, (size * next - space) / 2);
      return Math.max(
        -limit,
        Math.min(limit, point + ((offset - point) * next) / zoom),
      );
    }
    x = clamp(x, px, canvas.offsetWidth, frame.clientWidth);
    y = clamp(y, py, canvas.offsetHeight, frame.clientHeight);
    zoom = next;
    // Ease the contrast of small lettering so the picture reads from a distance.
    const newOpacity = settings.fade && zoom < 2 ? 0.48 : 0.95;
    if (newOpacity !== opacity) {
      opacity = newOpacity;
      draw(canvas, painting, { ...settings, opacity });
    }
    canvas.style.transform =
      "translate(" + x + "px," + y + "px) scale(" + zoom + ")";
    frame.classList.toggle("zoomed", zoom > 1);
    reset.textContent = Math.round(zoom * 100) + "%";
    minus.disabled = zoom === 1;
    plus.disabled = zoom === 16;
  }
  minus.onclick = () => transform(zoom / 1.6);
  plus.onclick = () => transform(zoom * 1.6);
  reset.onclick = () => transform(1);
  frame.onwheel = (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const rect = frame.getBoundingClientRect();
    transform(
      zoom * Math.exp(-e.deltaY * 0.012),
      e.clientX - rect.left - rect.width / 2,
      e.clientY - rect.top - rect.height / 2,
    );
  };
  frame.onpointerdown = (e) => {
    if (zoom === 1) return;
    frame.setPointerCapture(e.pointerId);
    let last = e;
    frame.onpointermove = (event) => {
      x += event.clientX - last.clientX;
      y += event.clientY - last.clientY;
      last = event;
      transform(zoom);
    };
  };
  frame.onlostpointercapture = () => (frame.onpointermove = null);
  read.onclick = () => {
    number.hidden = !number.hidden;
    read.textContent = number.hidden ? "Read number" : "Hide number";
  };
  save.onclick = () => {
    const output = document.createElement("canvas");
    draw(output, painting, { cell: 24 });
    const a = document.createElement("a");
    a.download = title + "-" + painting.digits.length + ".png";
    a.href = output.toDataURL();
    a.click();
  };
  return (data, options = {}) => {
    painting = data;
    settings = options;
    opacity = null;
    number.textContent = data.digits;
    read.hidden = save.hidden = options.draft ?? false;
    if (options.draft && !number.hidden) read.click();
    transform(1);
  };
}
