const CopyPlugin = require("copy-webpack-plugin");
const path = require("path");

module.exports = [
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: ["src/**/*.txt"] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "src/*.txt" }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "**/*.txt", context: "src" }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: path.resolve(__dirname, "src/**/*.txt"), to: "texts" }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "src/**/*", globOptions: { dot: true, ignore: ["**/*.md"], caseSensitiveMatch: false } }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "src/{a,b}.txt", globOptions: { followSymbolicLinks: true } }] })],
  },
];
