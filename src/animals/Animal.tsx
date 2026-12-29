import { useRef, useEffect } from "preact/hooks";
import { EyeStyle } from "./Eye";
import { startAnimation } from "./animation";
import styles from "./Animals.module.css";
import { Owl, animate as animateOwl } from "./Owl";
import { Giraffe, animate as animateGiraffe } from "./Giraffe";
import { Swan, animate as animateSwan } from "./Swan";
import { Cat, animate as animateCat } from "./Cat";
import { Flamingo, animate as animateFlamingo } from "./Flamingo";
import { Elephant, animate as animateElephant } from "./Elephant";
import { Snail, animate as animateSnail } from "./Snail";
import { Alligator, animate as animateAlligator } from "./Alligator";
import { Octopus, Ink, animate as animateOctopus } from "./Octopus";
import { Seahorse, animate as animateSeahorse } from "./Seahorse";

export const animals = [
  { name: "Owl", Drawing: Owl, animate: animateOwl },
  { name: "Giraffe", Drawing: Giraffe, animate: animateGiraffe },
  { name: "Swan", Drawing: Swan, animate: animateSwan },
  { name: "Cat", Drawing: Cat, animate: animateCat },
  { name: "Flamingo", Drawing: Flamingo, animate: animateFlamingo },
  { name: "Elephant", Drawing: Elephant, animate: animateElephant },
  { name: "Snail", Drawing: Snail, animate: animateSnail },
  { name: "Alligator", Drawing: Alligator, animate: animateAlligator },
  { name: "Octopus", Drawing: Octopus, animate: animateOctopus },
  { name: "Seahorse", Drawing: Seahorse, animate: animateSeahorse },
];

export function Animal({ digit }: { digit: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { Drawing, animate } = animals[digit];
  useEffect(
    () => startAnimation(ref.current!, digit, animate),
    [digit, animate],
  );
  return (
    <span ref={ref} class={styles.live} aria-hidden="true">
      <svg viewBox="0 0 540 724" fill="#201b19">
        <ellipse
          data-shadow=""
          cx="270"
          cy="716"
          rx="184"
          ry="23"
          opacity=".09"
        />
        {digit === 8 && <Ink />}
        <g data-body="">
          <g
            transform={digit === 0 ? "translate(0 34) scale(1 .95)" : undefined}
          >
            <EyeStyle.Provider value={digit}>
              <Drawing />
            </EyeStyle.Provider>
          </g>
        </g>
      </svg>
    </span>
  );
}
