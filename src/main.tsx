import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import "./base.css";
import ui from "./App.module.css";
import { Animals } from "./animals/Animals";
import { Gallery } from "./gallery/Gallery";
import { Studio, type Source } from "./studio/Studio";

function App() {
  const [source, setSource] = useState<Source>();
  function choose(input: Source) {
    setSource(input instanceof File ? input : { ...input });
  }
  return (
    <>
      <header className={ui.wrap}>
        <a className={ui.brand} href="#">
          <img src="/mark.svg" alt="" />
          Paint by Primes
        </a>
        <nav>
          <a href="#story">How it works</a>
          <a href="#gallery">Gallery</a>
          <a href="#inspiration">Inspiration</a>
        </nav>
        <a className={ui.button} href="#studio">
          Make your own <span>↗</span>
        </a>
      </header>
      <main>
        <Animals />
        <Studio source={source} onChoose={choose} />
        <Gallery open={choose} />
      </main>
      <footer className={ui.footer} id="inspiration">
        <div>
          <small>Inspiration</small>
          <h2>Where it started</h2>
          <p>
            Can a prime number look like a giraffe? That question and these
            experiments with pictures and numbers inspired Paint by Primes.
          </p>
        </div>
        <div className={ui.links}>
          <a href="https://www.reddit.com/r/math/comments/7qpfls/does_there_exist_a_prime_number_whose/">
            The giraffe question · r/math ↗
          </a>
          <a href="https://www.youtube.com/watch?v=fQQ8IiTWHhg">
            Trinity Hall Prime · Numberphile ↗
          </a>
          <a href="https://friendlyfieldsandopenmaps.com/2017/09/08/the-corpus-christi-prime/">
            Corpus Christi Prime · JR Hodkinson ↗
          </a>
          <a href="https://archive.bridgesmathart.org/2016/bridges2016-359.pdf">
            Prime Portraits · Zachary Abel ↗
          </a>
          <a href="https://www.pinchofintelligence.com/painting-by-prime-number/">
            Painting by Prime Number · Roland Meertens ↗
          </a>
        </div>
        <p className={ui.note}>
          A note on the math — We use probabilistic primality tests. The large
          numbers here are probable primes, without a formal proof.
        </p>
        <p className={ui.note}>
          Prime search uses{" "}
          <a href="/licenses/">gmp-wasm (LGPLv3) · Licenses and source</a>
        </p>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
