// @ts-expect-error no types
import HeavyWorker = require("worker-loader!./Worker");

const worker: HeavyWorker = new HeavyWorker();
