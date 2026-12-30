const path = require("path");

module.exports = [
  {
    output: { copy: [{ from: "public/nested" }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: "public/nested", to: "n" }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: path.resolve(__dirname, "public", "nested/deep.txt") }], path: path.resolve(__dirname, "dist") },
  },
  {
    output: { copy: [{ from: path.resolve(__dirname, "public") }], path: path.resolve(__dirname, "dist") },
  },
];
