import { init } from "gmp-wasm/dist/mini.esm.js";
import { findNearbyPrime } from "./search";
import type { SearchMessage } from "./protocol";

function send(message: SearchMessage) {
  globalThis.postMessage(message);
}
globalThis.onmessage = async ({ data }: MessageEvent<string>) => {
  try {
    const { binding } = await init();
    const digits = findNearbyPrime(binding, data, (checked) =>
      send({ type: "progress", checked }),
    );
    if (digits) send({ type: "result", digits });
    else
      send({
        type: "error",
        message:
          "No nearby prime was found. Try a different digit mapping or pixel size.",
      });
  } catch {
    send({
      type: "error",
      message:
        "The prime search could not run. Try reloading the page or using another browser.",
    });
  }
};
