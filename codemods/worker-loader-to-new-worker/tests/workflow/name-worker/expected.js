function CreateWorker() {
  return new Worker(new URL("./file.worker.js", import.meta.url));
}

createPool(CreateWorker);
export const workers = { Worker: CreateWorker, first: new CreateWorker() };
export { CreateWorker as Worker };
