import dep from "./dep";
// eslint-disable-next-line import/no-webpack-loader-syntax
import Worker from "worker-loader!./heavy.js";
import Second from "!!worker-loader?esModule=false!./second.js";

export default [new Worker(), new Second()];
