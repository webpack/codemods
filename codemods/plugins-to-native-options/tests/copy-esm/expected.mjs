import OtherPlugin from "./other-plugin.mjs";

export default {
  plugins: [new OtherPlugin()],
  output: {
    copy: ["public"],
  },
};
