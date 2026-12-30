const path = require("path");

module.exports = [
  {
    output: { copy: [{ from: "src/**/*.txt", context: ".", globOptions: { dot: false } }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "src/*.txt", context: ".", globOptions: { dot: false } }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "**/*.txt", globOptions: { dot: false }, context: "src" }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: path.resolve(__dirname, "src/**/*.txt"), context: ".", globOptions: { dot: false }, to: "texts" }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "src/**/*", context: ".", globOptions: { dot: true, ignore: ["**/*.md"], caseSensitive: false } }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "src/{a,b}.txt", context: ".", globOptions: { dot: false } }], path: path.resolve(__dirname, "dist") },
  },
];
