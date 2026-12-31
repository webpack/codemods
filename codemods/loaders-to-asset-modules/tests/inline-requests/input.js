import text, { default as same } from "!!raw-loader!./file.txt";
import icon from '!!raw-loader!../icon.svg?raw';
import styles from "!!raw-loader!sass-loader!./styles.scss";
import normal from "raw-loader!./file.md";
import pre from "-!raw-loader?esModule=false!./file.txt";
import * as space from "!raw-loader!./space.txt";
export { default as source } from "!!raw-loader!./example.js";

const readme = require("!!raw-loader!./README.md").default;
const license = require("!!raw-loader!./LICENSE");
const old = require("!!raw-loader!./old.txt");
const lazy = () => import("!!raw-loader!./lazy.txt");

show(space.default, license.default, license.default.length, old, require("!!raw-loader!./arg.txt"));
