export async function start(): Promise<Worker> {
  const { default: HashWorker } = await Promise.resolve({ default: function () { return new Worker(new URL("./hash.worker", import.meta.url)); } as unknown as new () => Worker });
  return new HashWorker();
}
