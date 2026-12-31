const isProd = process.env.NODE_ENV === "production";


const compress = { loader: "image-webpack-loader" };


module.exports = {
  module: {
    rules: [
      { test: /\.png$/, type: "asset", parser: { dataUrlCondition: { maxSize: 8192 } } },
      { test: /\.jpg$/, type: "asset", parser: { dataUrlCondition: { maxSize: 8192 } }, use: [compress] },
      { test: /\.gif$/, type: "asset", parser: { dataUrlCondition: { maxSize: 8192 } }, use: [isProd && compress].filter(Boolean) },
      { test: /\.woff$/, type: "asset/resource", generator: { filename: "[name][ext]" } },
      { test: /\.ttf$/, type: "asset/resource" },
      { test: /\.eot$/, type: "asset/resource" },
    ],
  },
};
