const path = require("path");

module.exports = [
  { output: { copy: [{ from: "public", globOptions: { ignore: ["**/index.html"] } }] } },
  { output: { copy: [{ from: "public", globOptions: { ignore: ["**/nested/**"], dot: false } }] } },
  { output: { copy: [{ from: "public", globOptions: { ignore: ["**/nested"] } }] } },
  { output: { copy: [{ from: "public", globOptions: { ignore: [path.resolve(__dirname, "public/index.html")] } }] } },
  { output: { copy: [{ from: "public", globOptions: { ignore: ["public/nested/*.txt"] } }] } },
  { output: { copy: [{ from: "src/**/*", context: ".", globOptions: { ignore: ["**/sub/**", "**/*.js"], dot: false } }] } },
];
