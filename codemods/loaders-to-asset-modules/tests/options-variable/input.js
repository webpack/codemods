const base = { esModule: false };

const imageOptions = {
  ...base,
  limit: 8192,
  name: "images/[name].[ext]",
};

const fontName = "fonts/[name].[ext]";

const options = { name: "[name].[ext]" };

module.exports = {
  module: {
    rules: [
      { test: /\.png$/, use: [{ loader: "url-loader", options: imageOptions }] },
      { test: /\.gif$/, use: [{ loader: "url-loader", options: { ...imageOptions, limit: 100 } }] },
      { test: /\.woff$/, loader: "file-loader", options },
      { test: /\.eot$/, use: { loader: "file-loader", options: { name: fontName } } },
      { test: /\.ttf$/, use: { loader: "file-loader", options } },
    ],
  },
};
