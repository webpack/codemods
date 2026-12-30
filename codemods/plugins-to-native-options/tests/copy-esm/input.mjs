import CopyPlugin from "copy-webpack-plugin";
import OtherPlugin from "./other-plugin.mjs";

export default {
  plugins: [new OtherPlugin(), new CopyPlugin({ patterns: ["public"] })],
};
