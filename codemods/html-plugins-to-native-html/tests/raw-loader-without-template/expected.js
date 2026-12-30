module.exports = {
  output: {
    html: { title: "App" },
    htmlFilename: "index.html",
  },
  experiments: {
    html: true,
  },
  entry: "./src/index.js",
  module: {
    rules: [
      { test: /\.html$/, type: "asset/source" },
      { test: /\.html$/, type: "javascript/auto", include: /emails/, use: ["ejs-compiled-loader"] },
    ],
  },
};
