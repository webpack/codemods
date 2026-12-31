export async function start(): Promise<Worker> {
  const { default: HashWorker } = await import("./hash.worker");
  return new HashWorker();
}
