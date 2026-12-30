const isProd = process.env.NODE_ENV === "production";
const assetsPath = require("./utils").assetsPath;
const dir = "static";

module.exports = {
  module: {
    rules: [
      { test: /\.a$/, loader: "file-loader", options: { name: "[path][name].[ext]?[hash]" } },
      { test: /\.b$/, loader: "file-loader", options: { name: isProd ? "[contenthash:8].[ext]" : "[path][name].[ext]" } },
      { test: /\.c$/, loader: "url-loader", options: { limit: 10000, name: assetsPath("img/[name].[hash:7].[ext]") } },
      { test: /\.d$/, loader: "file-loader", options: { name: `${dir}/[name].[ext]` } },
      { test: /\.e$/, loader: "file-loader", options: { name: dir + "/[name].[ext]" } },
      { test: /\.f$/, loader: "file-loader", options: { name: "LICENSE" } },
      { test: /\.g$/, loader: "file-loader", options: { name: "[name].[contenthash].[ext][query]" } },
    ],
  },
};
