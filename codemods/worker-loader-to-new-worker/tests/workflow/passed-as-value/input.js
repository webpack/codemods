import { spawn } from "./pool";
import HashWorker from "./hash.worker.js";

spawn(HashWorker, 4);
const worker = new HashWorker({ name: "ignored" });
