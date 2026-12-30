const path = require("path");
const cdn = "https://cdn.example.com";

function fileName(file) {
  return file.includes("legacy") ? "old/[name].[ext]" : "[name].[contenthash:8].[ext]";
}

module.exports = {
  module: {
    rules: [
      {
        test: /\.a$/,
        loader: "file-loader",
        options: {
          name(file) {
            if (file.includes("icons")) return "icons/[name].[ext]";
            return "[contenthash].[ext]";
          },
          outputPath: "static",
        },
      },
      { test: /\.b$/, loader: "file-loader", options: { name: fileName } },
      { test: /\.c$/, loader: "file-loader", options: { name: (file, query) => (query ? "q/[name].[ext]" : "[name].[ext]") } },
      { test: /\.d$/, loader: "file-loader", options: { name: "[name].[ext]", outputPath: (url, resourcePath) => (/icons/.test(resourcePath) ? `icons/${url}` : path.join("img", url)) } },
      { test: /\.e$/, loader: "file-loader", options: { publicPath: (url) => `${cdn}/${url}` } },
      { test: /\.f$/, loader: "file-loader", options: { outputPath: (url) => path.join("img", url), publicPath: (url, resourcePath) => (resourcePath.includes("x") ? "/x/" + url : "/y/" + url) } },
      { test: /\.g$/, loader: "file-loader", options: { context: __dirname, outputPath: (url, file, context) => `${path.relative(context, path.dirname(file))}/${url}` } },
      { test: /\.h$/, loader: "url-loader", options: { generator: (content) => toDataUri(content.toString()) } },
      { test: /\.i$/, loader: "url-loader", options: { limit: 100, mimetype: "image/png", generator: (content, mimetype, encoding, resourcePath) => `data:${mimetype};${encoding},${resourcePath}` } },
    ],
  },
};
