const { CleanWebpackPlugin } = require("clean-webpack-plugin");
const CopyPlugin = require("copy-webpack-plugin");
const common = require("./common");

module.exports = [
  {
    entry: "./a.js",
    plugins: [
      new CleanWebpackPlugin(),
      new CopyPlugin({
        patterns: [{ from: "public", noErrorOnMissing: true }],
      }),
    ],
  },
  {
    output: {
      filename: "b.js",
    },
    plugins: [
      new CopyPlugin({ patterns: ["public"] }),
      new CleanWebpackPlugin(),
      new OtherPlugin(),
    ],
  },
  { output: {}, plugins: [new CleanWebpackPlugin(), new CopyPlugin({ patterns: ["public"] })] },
  { ...common, output: {}, plugins: [new CleanWebpackPlugin(), new CopyPlugin({ patterns: ["public"] })] },
];
