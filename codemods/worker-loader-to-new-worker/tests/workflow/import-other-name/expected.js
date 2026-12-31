import "./styles.css";

export function run(data) {
  const hash = new Worker(new URL("../workers/hash.worker", import.meta.url));
  const parser = new Worker(new URL("@/workers/parse.worker.js", import.meta.url));
  hash.postMessage(data);
  return [hash, parser];
}
