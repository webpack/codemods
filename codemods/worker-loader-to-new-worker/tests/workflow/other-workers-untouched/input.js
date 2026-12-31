import { Worker } from "worker_threads";
import ServiceWorker from "./register-service-worker";
import code from "!!raw-loader!./hash.worker.js";

new Worker(code, { eval: true });
new ServiceWorker();
