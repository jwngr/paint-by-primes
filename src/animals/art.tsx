import styles from "./Animals.module.css";

function Eye({ at, up = false }: { at: string; up?: boolean }) {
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
        <ellipse rx="23" ry="31" fill="white" />
        <circle r="17" />
        <circle cx="-6" cy="-7" r="5" fill="white" />
      </g>
    </g>
  );
}

function Owl() {
  return (
    <>
      <path
        fill="#8259ae"
        fill-rule="evenodd"
        d="M54 235Q20 30 85 73L160 113Q269 58 380 113L455 73Q520 30 486 235C563 798 -23 798 54 235M270 315C156 315 159 562 270 562C381 562 384 315 270 315"
      />
      <g fill="#c5a1dd">
        <circle cx="182" cy="218" r="95" />
        <circle cx="358" cy="218" r="95" />
      </g>
      <Eye at="186 213" />
      <Eye at="354 213" />
      <path fill="#ffab14" d="M231 256Q270 223 309 256L270 313Z" />
      <path
        stroke="#ffab14"
        stroke-width="26"
        stroke-linecap="round"
        d="M193 652v28m42-19v25m70-25v25m42-34v28"
      />
      <path
        fill="#603589"
        d="M61 309Q160 354 102 514Q14 435 61 309M479 309Q380 354 438 514Q526 435 479 309"
      />
    </>
  );
}

function Giraffe() {
  return (
    <>
      <path
        fill="#bd5a22"
        d="M311 146Q418 217 357 257Q434 307 361 351Q426 404 364 448Q422 516 350 555L295 552Z"
      />
      <path
        stroke="#ac5122"
        stroke-width="23"
        d="M237 120L217 55M316 116L336 49"
      />
      <g fill="#ac5122">
        <circle cx="217" cy="55" r="25" />
        <circle cx="336" cy="49" r="25" />
      </g>
      <path
        fill="#f5aa16"
        d="M187 141Q231 61 349 108Q470 39 452 123Q438 175 355 168L355 560H421Q502 560 486 630Q480 675 433 675H111Q42 675 57 608Q67 560 122 560H205V295L134 333Q19 354 50 236Z"
      />
      <path
        fill="#ffcd68"
        d="M52 229Q150 179 180 308Q86 386 43 324Q10 283 52 229"
      />
      <circle cx="76" cy="270" r="12" />
      <Eye at="212 196" />
      <path
        fill="#ad5520"
        d="M355 274Q251 262 297 346Q317 373 355 360M205 403Q298 377 268 464Q251 489 205 480M355 492Q269 475 303 545H355"
      />
    </>
  );
}

function Swan() {
  return (
    <>
      <g stroke="#65a7e7" stroke-width="9" stroke-linecap="round">
        <path d="M87 694H305M340 694H420M207 714H350" />
      </g>
      <path
        fill="#70adeb"
        d="M60 595C73 523 209 433 306 318C414 190 286 126 235 246L133 197C214 0 512 65 508 244C508 369 389 430 313 506Z"
      />
      <g>
        <path
          fill="#ff7200"
          d="M141 181Q111 248 75 297Q63 338 122 312L222 242Z"
        />
        <ellipse
          fill="#70adeb"
          cx="211"
          cy="183"
          rx="84"
          ry="78"
          transform="rotate(-26 211 183)"
        />
        <Eye at="201 179" />
      </g>
      <g>
        <path
          fill="#70adeb"
          d="M58 595Q64 504 204 490C307 478 333 515 438 474Q531 426 540 569Q548 670 489 670H112Q43 670 58 595"
        />
        <path
          fill="none"
          stroke="#fff6d7"
          stroke-width="14"
          stroke-linecap="round"
          d="M244 572C310 525 390 631 463 516"
        />
      </g>
    </>
  );
}

function Cat() {
  return (
    <>
      <g transform="translate(-540 0)">
        <path
          fill="#fa6700"
          d="M709 162Q764 95 923 123C1075 151 1077 322 958 373C1139 467 1058 690 822 680C696 676 626 625 631 540C670 632 844 565 848 485Q853 413 731 403Q688 393 732 379Q877 369 857 305L818 241Z"
        />
        <g>
          <path
            fill="#fa6700"
            d="M735 651C557 617 562 411 705 415C817 406 828 557 727 531C670 513 658 578 735 602Z"
          />
        </g>
        <g fill="#fa6700">
          <path d="M654 205Q658 23 709 84L801 165Z" />
          <path d="M777 148Q840 9 873 73L935 167Z" />
          <path d="M656 192Q667 114 834 112L936 171L879 315C809 259 740 343 670 244Q647 221 656 192" />
        </g>
        <Eye at="720 223" />
        <Eye at="894 223" />
        <path d="M780 238Q752 237 797 272Q805 280 829 249Q837 238 817 238Z" />
        <g
          fill="none"
          stroke="#201b19"
          stroke-width="14"
          stroke-linecap="round"
        >
          <path d="M582 239Q615 230 659 251M597 276Q631 261 667 269M620 307L676 290M950 244Q1003 219 1034 222M954 267L1042 259M951 288Q992 293 1018 310" />
        </g>
      </g>
    </>
  );
}

function Flamingo() {
  return (
    <>
      <path
        stroke="#ee5673"
        fill="none"
        stroke-width="100"
        stroke-linejoin="round"
        stroke-linecap="round"
        d="M332 158L72 460H465M344 254V628"
      />
      <path fill="#ee5673" d="M290 599Q220 676 314 676H419Q450 663 384 624Z" />
      <path
        fill="#ff8295"
        d="M289 382C172 332 86 400 28 483Q218 588 289 470Z"
      />
      <path
        fill="none"
        stroke="#fff6d7"
        stroke-width="14"
        stroke-linecap="round"
        d="M108 467Q162 427 220 442"
      />
      <circle fill="#ee5673" cx="353" cy="152" r="103" />
      <path fill="#ffb1a0" d="M412 162Q552 170 499 305L445 254L386 236Z" />
      <path d="M466 222Q517 224 509 276L499 323Q433 298 445 254Z" />
      <Eye at="352 147" />
    </>
  );
}

function Elephant() {
  return (
    <>
      <path
        fill="#7397b5"
        d="M62 219Q62 90 192 90H390L357 270H204V327C360 270 492 348 492 497C492 615 393 680 260 680L260 552C310 552 346 522 346 483C342 417 260 407 180 436Q62 454 62 365Z"
      />
      <path
        d="M51 488C28 613 130 680 261 680V552Q171 552 171 520Z"
        fill="#7397b5"
      />
      <g>
        <ellipse
          fill="#abc8d9"
          cx="111"
          cy="504"
          rx="63"
          ry="32"
          transform="rotate(17 111 504)"
        />
        <circle cx="87" cy="497" r="10" />
        <circle cx="133" cy="511" r="10" />
      </g>
      <path fill="white" d="M172 292Q161 362 75 381Q208 397 227 303Z" />
      <g>
        <path
          fill="#547997"
          d="M266 120C373 7 548 85 503 224C453 377 303 353 270 269Q243 185 266 120Z"
        />
        <path
          fill="#ffb1a0"
          d="M312 154C382 79 485 126 443 222Q388 329 313 253Q290 204 312 154"
        />
      </g>
      <Eye at="154 215" />
    </>
  );
}

function Snail() {
  return (
    <>
      <path
        fill="none"
        stroke="#059588"
        stroke-width="132"
        stroke-linecap="round"
        d="M348 137Q101 204 113 470C130 670 393 667 435 524"
      />
      <path fill="#059588" d="M310 559Q443 589 517 643Q542 677 444 677H263Z" />
      <path
        stroke="#059588"
        stroke-width="24"
        d="M287 128L270 60M361 127L412 68"
      />
      <g fill="#059588">
        <circle cx="268" cy="66" r="45" />
        <circle cx="414" cy="70" r="45" />
      </g>
      <Eye at="268 66" />
      <Eye at="414 70" />
      <circle fill="#37ba91" cx="301" cy="470" r="195" />
      <path
        fill="none"
        stroke="#006863"
        stroke-width="43"
        stroke-linecap="round"
        d="M300 469C339 428 396 514 318 545C201 589 163 414 267 374C415 316 501 501 395 591"
      />
    </>
  );
}

function Alligator() {
  return (
    <>
      <path
        fill="#408400"
        d="M322 196L486 253L218 638C150 742 30 644 93 554Z"
      />
      <g>
        <path fill="#408400" d="M8 191H465V283H98Q8 283 8 191" />
      </g>
      <g>
        <path
          fill="#408400"
          d="M8 216Q-2 116 98 116H270C298 47 340 48 356 115C371 42 425 52 451 118Q522 143 486 253L298 216Z"
        />
        <path
          fill="white"
          d="M32 215H317L283 262L248 215L213 262L178 215L141 262L105 215L68 262Z"
        />
        <Eye at="326 112" up />
        <Eye at="406 112" up />
      </g>
      <g fill="#174700">
        <circle cx="339" cy="376" r="26" />
        <circle cx="285" cy="457" r="26" />
        <circle cx="231" cy="535" r="26" />
      </g>
    </>
  );
}

function Octopus() {
  return (
    <>
      <path
        fill="#d94e52"
        fill-rule="evenodd"
        d="M270 42C34 42 28 267 133 343C-54 484 73 664 270 664C467 664 594 484 407 343C512 267 506 42 270 42M270 229C354 229 354 312 270 312C186 312 186 229 270 229M270 412C392 412 392 548 270 548C148 548 148 412 270 412"
      />
      <Eye at="188 165" />
      <Eye at="352 165" />
      <g fill="none" stroke="#d94e52" stroke-linecap="round" stroke-width="58">
        <path d="M115 476Q107 602 40 553M425 476Q433 602 500 553M161 592Q159 675 104 647M379 592Q381 675 436 647M235 622Q226 702 193 670M305 622Q314 702 347 670" />
      </g>
      <g fill="#ff9990">
        <circle cx="148" cy="446" r="18" />
        <circle cx="135" cy="502" r="14" />
        <circle cx="392" cy="446" r="18" />
        <circle cx="405" cy="502" r="14" />
      </g>
    </>
  );
}

function Seahorse() {
  return (
    <>
      <path
        fill="#2d70af"
        d="M380 269Q563 269 478 356Q568 432 448 449L367 440Z"
      />
      <path
        fill="#448ed5"
        fill-rule="evenodd"
        d="M196 111L163 33Q260 24 310 93Q374 21 415 73L399 137C528 228 461 465 388 564C283 732 77 720 63 583C52 455 235 441 235 547Q232 612 182 577Q154 549 141 578C159 650 313 558 312 394Q220 435 141 366L67 391Q12 389 22 318Q19 282 94 265Q93 156 196 111M280 210C193 210 193 322 280 322C367 322 367 210 280 210"
      />
      <Eye at="158 212" />
      <path
        fill="none"
        stroke="#fff6d7"
        stroke-width="14"
        stroke-linecap="round"
        d="M380 356l59 8M369 405l56 11M361 455l41 11"
      />
    </>
  );
}

export const animals = [
  { name: "Owl", Drawing: Owl },
  { name: "Giraffe", Drawing: Giraffe },
  { name: "Swan", Drawing: Swan },
  { name: "Cat", Drawing: Cat },
  { name: "Flamingo", Drawing: Flamingo },
  { name: "Elephant", Drawing: Elephant },
  { name: "Snail", Drawing: Snail },
  { name: "Alligator", Drawing: Alligator },
  { name: "Octopus", Drawing: Octopus },
  { name: "Seahorse", Drawing: Seahorse },
];

export function Animal({ digit }: { digit: number }) {
  const { Drawing } = animals[digit];
  return (
    <svg viewBox="0 0 540 724" fill="#201b19">
      <Drawing />
    </svg>
  );
}
