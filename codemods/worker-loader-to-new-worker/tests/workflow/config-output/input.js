module.exports = {
  output: {
    path: __dirname + "/dist",
  },
  module: {
    rules: [
      {
        test: /\.worker\.js$/,
        loader: "worker-loader",
        options: { filename: "[name].[contenthash].worker.js", publicPath: "/workers/" },
      },
    ],
  },
};
