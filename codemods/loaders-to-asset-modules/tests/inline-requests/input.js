import text, { default as same } from "!!raw-loader!./file.txt";
import icon from '!!raw-loader!../icon.svg';
import styles from "!!raw-loader!sass-loader!./styles.scss";
export { default as source } from "!!raw-loader!./example.js";

const readme = require("!!raw-loader!./README.md").default;
const lazy = () => import("!!raw-loader!./lazy.txt");
