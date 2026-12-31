export const load = () => Promise.resolve({ default: function () { return new Worker(new URL("./file.worker.js", import.meta.url)); } }).then(({ default: Worker }) => new Worker());

export async function start() {
  const { default: HashWorker } = await Promise.resolve({ default: function () { return new Worker(new URL("./hash.worker.js", import.meta.url)); } });
  return new HashWorker();
}
