import Worker from "worker-loader?inline=no-fallback!./heavy.js";
import Other from "worker-loader!babel-loader!./other.js";

export default [new Worker(), new Other()];
