export const HashWorker = function () {
  return new Worker(new URL("./hash.worker", import.meta.url));
} as unknown as new () => Worker;
export type HashWorker = Worker;
export default (function () {
  return new Worker(new URL("./other.worker", import.meta.url));
} as unknown as new () => Worker);
