import { spawn } from "./pool";
function HashWorker() {
  return new Worker(new URL("./hash.worker.js", import.meta.url));
}

spawn(HashWorker, 4);
const worker = new HashWorker({ name: "ignored" });
