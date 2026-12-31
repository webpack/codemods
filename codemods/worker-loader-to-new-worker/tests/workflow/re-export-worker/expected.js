function CreateWorker() {
  return new Worker(new URL("./file.worker.js", import.meta.url));
}
export { CreateWorker as Worker };
