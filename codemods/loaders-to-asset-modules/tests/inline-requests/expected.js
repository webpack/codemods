import text, { default as same } from "./file.txt.webpack[asset/source]!=!!!./file.txt";
import icon from '../icon.svg.webpack[asset/source]!=!!!../icon.svg';
import styles from "./styles.scss.webpack[asset/source]!=!!!sass-loader!./styles.scss";
export { default as source } from "./example.js.webpack[asset/source]!=!!!./example.js";

const readme = require("./README.md.webpack[asset/source]!=!!!./README.md");
const lazy = () => import("./lazy.txt.webpack[asset/source]!=!!!./lazy.txt");
