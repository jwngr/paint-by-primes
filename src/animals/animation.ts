import { setActive } from "./frames";
import styles from "./Animals.module.css";
import {
  type Motion,
  variation,
  bell,
  move,
  pivot,
  clamp,
  smooth,
} from "./motion";
const { PI, sin } = Math;
export function startAnimation(
  stage: HTMLElement,
  digit: number,
  animate: (frame: Motion) => void,
) {
  const spinningOwl = digit === 0,
    snail = digit === 6;
  let variant = variation(digit);
  const cadence = 0.9 + Math.random() * 0.2;
  let interest = 1;
  const target = stage.parentElement!;
  const body = stage.querySelector("[data-body]")!;
  const shadow = stage.querySelector("[data-shadow]")!;
  const eyesOpen = stage.querySelectorAll<SVGGElement>("." + styles.awake);
  const pupils = stage.querySelectorAll("[data-pupil]");
  const parts: Record<string, SVGElement> = {};
  stage
    .querySelectorAll<SVGElement>("[data-part]")
    .forEach((part) => (parts[part.dataset.part!] = part));
  const originalPaths = Object.values(parts)
    .filter((part) => part.hasAttribute("d"))
    .map((part) => [part, part.getAttribute("d")!] as const);
  function pose(name: string, transform: string) {
    parts[name].setAttribute("transform", transform);
  }
  // Compare inputs before building expensive SVG paths. Redraw every part
  // on the first frame after reduced motion resets the attributes.
  let previous: Record<string, number | boolean> = {};
  function changed(key: string, value: number | boolean) {
    if (previous[key] === value) return false;
    previous[key] = value;
    return true;
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let last = 0,
    time = 0;
  let visible = false;
  let hovered = false,
    focused = false,
    px = 0,
    py = 0,
    x = 0,
    y = 0,
    attention = 0;
  let entry = 0,
    startX = 0,
    startY = 0,
    eyeHeight = 0;
  const entryDuration = digit === 0 ? 0.56 : snail ? 0.48 : 0.38;
  let next = Math.random() * 4,
    glance = 0,
    direction = 1,
    blink = 2 + Math.random() * 4;
  let turnSide = 1;
  let reaction = -10;
  const phase = Math.random() * 2 * PI;
  // Reduced motion uses discrete eye poses, including a response when
  // the animal already has keyboard focus. No animation loop is needed.
  function restEyes() {
    if (reduced.matches) stage.toggleAttribute("data-open", hovered || focused);
  }
  const point = (event: PointerEvent) => {
    const entering = !hovered;
    hovered = true;
    if (reduced.matches) {
      if (entering) restEyes();
      return;
    }
    const box = stage.getBoundingClientRect();
    px = clamp((2 * (event.clientX - box.left)) / box.width - 1);
    py = clamp((2 * (event.clientY - box.top)) / box.height - 1);
    if (entering) interest = 0.76 + Math.random() * 0.33;
  };
  const leave = () => {
    hovered = false;
    restEyes();
  };
  const focus = () => {
    focused = target.matches(":focus-visible");
    restEyes();
  };
  const blur = () => {
    focused = false;
    restEyes();
  };
  const spinning = () =>
    spinningOwl && (time - reaction) * variant.tempo < 1.28;
  const poke = () => {
    if (reduced.matches) {
      stage.toggleAttribute("data-open");
      return;
    }
    if (spinning()) return;
    turnSide = px < 0 ? -1 : 1;
    reaction = time;
    variant = variation(digit);
  };
  target.addEventListener("pointerenter", point);
  target.addEventListener("pointermove", point);
  target.addEventListener("pointerleave", leave);
  target.addEventListener("focus", focus);
  target.addEventListener("blur", blur);
  target.addEventListener("click", poke);

  function tick(now: number) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    time += dt;
    if (time > next) {
      direction = Math.random() < 0.5 ? -1 : 1;
      glance = time + 1.4 + Math.random() * 1.2;
      next = glance + 2 + Math.random() * 6;
    }
    if (time > blink + 0.12) blink = time + 2 + Math.random() * 5;
    const age = (time - reaction) * variant.tempo;
    const prodded = age >= 0 && age < 1.45;
    const engaged = hovered || focused;
    const curious = time < glance;
    if (!engaged) {
      entry = 0;
      startX = x;
      startY = y;
    } else entry = Math.min(1, entry + dt / entryDuration);
    const easeIn = smooth(entry);
    const open = (engaged && easeIn > 0.095) || prodded || curious;
    const curl =
      digit === 3 ? smooth(age / 0.57) * (1 - smooth((age - 1.15) / 0.68)) : 0;
    const eyes = curl < 0.38 && open && (prodded || time < blink);
    const height = Math.max(
      0,
      Math.min(1, eyeHeight + (eyes ? dt / 0.17 : -dt / 0.085)),
    );
    if (height !== eyeHeight) {
      eyeHeight = height;
      eyesOpen.forEach((eye) =>
        eye.setAttribute("transform", `scale(1 ${smooth(height)})`),
      );
    }
    const showEyes = eyeHeight > 0.08;
    if (stage.hasAttribute("data-open") !== showEyes)
      stage.toggleAttribute("data-open", showEyes);
    // Ease toward a moving target independently of display refresh rate.
    // Continue sampling the pointer, but hand control back only as the turn settles.
    const tracking = spinningOwl ? smooth((age - 1.17) / 0.42) : 1;
    const follow = 1 - Math.exp(-dt * tracking * (snail ? 3.2 : 12));
    const aimX = hovered ? px : curious ? direction * 0.75 : 0;
    const aimY = hovered ? py : curious ? -0.4 : 0;
    x += ((engaged ? startX + (aimX - startX) * easeIn : aimX) - x) * follow;
    y += ((engaged ? startY + (aimY - startY) * easeIn : aimY) - y) * follow;
    attention +=
      (Number(engaged) * easeIn * interest - attention) *
      (1 - Math.exp(-dt * tracking * (snail ? 2.6 : 7)));
    const movedX = changed("x", x);
    const movedY = changed("y", y);
    if (movedX || movedY) {
      const gaze = move(x * 7, y * (digit === 3 ? 2 : 5));
      pupils.forEach((pupil) => pupil.setAttribute("transform", gaze));
    }

    const t = phase + time * cadence * (snail ? 1.35 : 1.6 + digit * 0.09);
    const breath = sin(t) * (spinningOwl ? 0.58 : 1);
    const drift = sin(t * 0.61) * (spinningOwl ? 0.52 : 1);
    const gesture = bell((glance - time) / 1.4);
    const leap = bell((age - 0.1) / 0.78) * variant.reach;
    const squash = bell(age / 0.24) + 0.65 * bell((age - 0.72) / 0.28);
    const wiggle = prodded ? sin(age * 16) * Math.exp(-age * 2.4) : 0;
    const swim = digit === 2 || digit === 8 || digit === 9;

    const bodyPose = {
      sway: drift * 10 + x * 14,
      tilt: drift * 1.5 + x * 2,
      stretch: breath * 0.015 - squash * 0.06,
      lift: attention * 12 + gesture * 8,
    };
    animate({
      body: bodyPose,
      parts,
      pose,
      changed,
      age,
      time,
      t,
      x,
      y,
      attention,
      gesture,
      drift,
      breath,
      wiggle,
      leap,
      squash,
      turnSide,
      variant,
      curl,
    });
    const { sway, tilt, stretch, lift } = bodyPose;
    // The giraffe moves from the neck up, with a fixed base.
    if (digit !== 1 || changed("base", true))
      body.setAttribute(
        "transform",
        move(270 + sway, 680 - lift) +
          pivot(0, swim ? -320 : 0, tilt) +
          `scale(${1 - stretch * 0.48} ${1 + stretch})` +
          move(-270, -680),
      );
    if (changed("lift", lift))
      shadow.setAttribute("rx", String(184 - lift * 0.44));
  }
  function syncMotion() {
    setActive(tick, visible && !reduced.matches);
    if (reduced.matches) {
      previous = {};
      reaction = -10;
      eyeHeight = 0;
      eyesOpen.forEach((eye) => eye.removeAttribute("transform"));
      restEyes();
      originalPaths.forEach(([path, d]) => path.setAttribute("d", d));
      for (const key of [
        "spray0",
        "spray1",
        "ink",
        "tongue",
        ...variant.bubbles.map((_, i) => "bubble" + i),
      ])
        parts[key]?.setAttribute("opacity", "0");
      parts.nape?.setAttribute("opacity", "0");
      body.removeAttribute("transform");
      Object.values(parts).forEach((part) => part.removeAttribute("transform"));
      pupils.forEach((p) => p.removeAttribute("transform"));
      shadow.setAttribute("rx", "184");
    }
  }
  // A queued visibility notification can arrive after the picture unmounts.
  let disposed = false;
  const observer = new IntersectionObserver((entries) => {
    if (disposed) return;
    visible = entries[entries.length - 1].isIntersecting;
    if (!reduced.matches) syncMotion();
  });
  reduced.addEventListener("change", syncMotion);
  observer.observe(stage);
  return () => {
    disposed = true;
    observer.disconnect();
    reduced.removeEventListener("change", syncMotion);
    setActive(tick, false);
    target.removeEventListener("pointerenter", point);
    target.removeEventListener("pointermove", point);
    target.removeEventListener("pointerleave", leave);
    target.removeEventListener("focus", focus);
    target.removeEventListener("blur", blur);
    target.removeEventListener("click", poke);
  };
}
