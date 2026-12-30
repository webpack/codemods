const path = require("path");

module.exports = [
  {
    output: { copy: [{ from: "public", to: "static" }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "public", to: "static/v1.0/" }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "public", to: "static/v1.0" }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "public/robots.txt", filename: "robots.copy.txt" }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "public/robots.txt", filename: "meta/robots" }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "public/robots.txt", filename: "meta/r.txt" }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "public", filename: "static/[path][name].[contenthash][ext]" }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "src/**/*.txt", context: ".", globOptions: { dot: false }, filename: "[name][ext]" }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "public" }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "public", to: "static" }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "public/robots.txt", filename: "r.txt" }], path: path.resolve(__dirname, "dist") },
  },
];
