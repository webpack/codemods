module.exports = {
  module: {
    rules: [
      {
        test: /\.worker\.(c|m)?js$/i,
        exclude: /node_modules/,
        use: [
          { loader: "worker-loader", options: { chunkFilename: "[id].worker.js" } },
          {
            loader: "babel-loader",
            options: { presets: ["@babel/preset-env"] },
          },
        ],
      },
    ],
  },
};
