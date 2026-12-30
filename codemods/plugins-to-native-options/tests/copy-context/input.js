const CopyPlugin = require("copy-webpack-plugin");
const path = require("path");

module.exports = [
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "nested", context: "public" }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "nested", context: "public/", to: "n" }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "nested/deep.txt", context: path.resolve(__dirname, "public") }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: path.resolve(__dirname, "public"), context: "src" }] })],
  },
];
