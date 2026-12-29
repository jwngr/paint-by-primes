import { useEffect, useRef, useState } from "preact/hooks";
import type { SearchMessage } from "./protocol";

export function usePrimeSearch() {
  const [search, setSearch] = useState<SearchMessage>();
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  function reset() {
    worker.current?.terminate();
    worker.current = null;
    setSearch(undefined);
  }
  function start(input: string) {
    reset();
    const failure: SearchMessage = {
      type: "error",
      message: "Search failed. Try refreshing the page.",
    };
    try {
      const job = new Worker(new URL("./search.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.current = job;
      setSearch({ type: "progress", checked: 0 });
      function receive(message: SearchMessage) {
        if (worker.current !== job) return;
        if (message.type !== "progress") {
          job.terminate();
          worker.current = null;
        }
        setSearch(message);
      }
      job.onmessage = (e: MessageEvent<SearchMessage>) => receive(e.data);
      job.onerror = job.onmessageerror = () => receive(failure);
      job.postMessage(input);
    } catch {
      reset();
      setSearch(failure);
    }
  }
  return { search, start, reset };
}
