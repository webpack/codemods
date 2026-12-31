import text, { default as same } from "raw.webpack[asset/source]!=!!!./file.txt";
import icon from 'raw.webpack[asset/source]!=!!!../icon.svg?raw';
import styles from "raw.webpack[asset/source]!=!!!sass-loader!./styles.scss";
import normal from "raw.webpack[asset/source]!=!!!./file.md";
import pre from "raw.webpack[asset/source]!=!!!./file.txt";
import * as space from "raw.webpack[asset/source]!=!!!./space.txt";
export { default as source } from "raw.webpack[asset/source]!=!!!./example.js";

const readme = require("raw.webpack[asset/source]!=!!!./README.md");
const license = require("raw.webpack[asset/source]!=!!!./LICENSE");
const old = require("raw.webpack[asset/source]!=!!!./old.txt");
const lazy = () => import("raw.webpack[asset/source]!=!!!./lazy.txt");

show(space.default, license, license.length, old, require("raw.webpack[asset/source]!=!!!./arg.txt"));
