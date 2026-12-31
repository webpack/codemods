export function HashWorker() {
  return new Worker(new URL("./hash.worker.js", import.meta.url));
}
export default function () {
  return new Worker(new URL("./other.worker.js", import.meta.url));
}
