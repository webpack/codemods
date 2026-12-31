export const load = () => import("./file.worker.js").then(({ default: Worker }) => new Worker());

export async function start() {
  const { default: HashWorker } = await import("./hash.worker.js");
  return new HashWorker();
}
