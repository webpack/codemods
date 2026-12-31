module.exports = {
  output: {
    htmlFilename: "index.html",
  },
  experiments: {
    html: true,
  },
  // The template is now the entry: it must load the previous entry via <script defer src="./index.js"></script> (added by the HTML workflow step when the template is included)
  entry: "./src/index.html",
  module: {
    rules: [
      { test: /\.html$/, exclude: /[\\/]src[\\/]index\.html$/, type: "asset/source" },
      {
        test: /\.(txt|html)$/,
        exclude: [/node_modules/, /[\\/]src[\\/]index\.html$/],
        type: "asset/source",
      },
      {
        test: [/\.htm$/, /\.html$/],
        exclude: /[\\/]src[\\/]index\.html$/,
        type: "asset/source",
      },
      { test: /\.txt$/, use: "raw-loader" },
    ],
  },
};
