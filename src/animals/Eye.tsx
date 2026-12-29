import { createContext } from "preact";
import { useContext } from "preact/hooks";
import styles from "./Animals.module.css";

export const EyeStyle = createContext(-1);

// Local coordinates are centered on each socket. Keep the pupils inside the
// colored iris even at the extremes of the pointer's travel.
function OpenEye({ digit }: { digit: number }) {
  switch (digit) {
    case 0:
      return (
        <g data-pupil="">
          <circle r="25" />
          <path fill="#f2d8ff" d="M-14 -6a6 6 0 1 1 12 0a6 6 0 1 1 -12 0" />
        </g>
      );
    case 1:
      return (
        <path
          data-pupil=""
          d="M-22 1Q-19 -24 5 -22L27 -27L19 -12C30 22 -17 32 -22 1"
        />
      );
    case 2:
      return (
        <path
          data-pupil=""
          d="M-19 0Q-15 -21 23 -14Q14 22 -10 15Q-20 11 -19 0"
        />
      );
    case 3:
      return (
        <>
          <path
            fill="#ffea87"
            d="M-40 0C-18 -35 18 -35 40 0C18 35 -18 35 -40 0"
          />
          <path data-pupil="" d="M0 -21Q20 -1 0 21Q-20 -1 0 -21" />
        </>
      );
    case 4:
      return (
        <g data-pupil="">
          <path d="M-19 -9L-32 -21Q-10 -17 3 -19C32 -17 21 24 -3 20Q-24 16 -19 -9" />
        </g>
      );
    case 5:
      return (
        <path data-pupil="" d="M-19 -9Q-1 -19 20 -9V4C20 29 -19 29 -19 4Z" />
      );
    case 6:
      return (
        <g data-pupil="">
          <ellipse rx="14" ry="22" />
        </g>
      );
    case 7:
      return <path data-pupil="" d="M-24 -9L22 -19Q24 18 4 19Q-19 22 -24 -9" />;
    case 8:
      return (
        <rect data-pupil="" x="-27" y="-13" width="54" height="26" rx="13" />
      );
    case 9:
      return (
        <path data-pupil="" d="M0 -24C27 -7 21 21 0 21C-21 21 -27 -7 0 -24" />
      );
  }
}

export function Eye({ at, up = false }: { at: string; up?: boolean }) {
  return (
    <g transform={`translate(${at})`}>
      <path
        class={styles.lid}
        fill="none"
        stroke="#201b19"
        stroke-width="14"
        stroke-linecap="round"
        transform={up ? "scale(1 -1)" : undefined}
        d="M-24 -8Q0 30 24 -8"
      />
      <g class={styles.awake} opacity="0">
        <OpenEye digit={useContext(EyeStyle)} />
      </g>
    </g>
  );
}
