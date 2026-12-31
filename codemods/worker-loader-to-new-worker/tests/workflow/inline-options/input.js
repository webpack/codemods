import Worker from "worker-loader?inline=no-fallback!./heavy.js";
import Other from "worker-loader!babel-loader!./other.js";
import Shared from "!!worker-loader?filename=shared.js&worker=SharedWorker!./shared.js";

export default [new Worker(), new Other(), new Shared()];
