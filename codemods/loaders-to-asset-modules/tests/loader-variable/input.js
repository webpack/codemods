const isProd = process.env.NODE_ENV === "production";

const imageLoader = {
  loader: "url-loader",
  options: { limit: 8192 },
};

const compress = { loader: "image-webpack-loader" };

const fileLoader = require.resolve("file-loader");

module.exports = {
  module: {
    rules: [
      { test: /\.png$/, use: imageLoader },
      { test: /\.jpg$/, use: [imageLoader, compress] },
      { test: /\.gif$/, use: [imageLoader, isProd && compress].filter(Boolean) },
      { test: /\.woff$/, loader: fileLoader, options: { name: "[name].[ext]" } },
      { test: /\.ttf$/, use: [{ loader: fileLoader }] },
      { test: /\.eot$/, use: fileLoader },
    ],
  },
};
