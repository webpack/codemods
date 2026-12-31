import webpack from "webpack";

export default {
  entry: "./src/index.js",
  plugins: [new webpack.ProgressPlugin()],
  output: {
    clean: true,
  },
};
