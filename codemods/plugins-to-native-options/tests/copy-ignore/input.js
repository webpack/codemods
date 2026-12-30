const CopyPlugin = require("copy-webpack-plugin");
const path = require("path");

module.exports = [
  { plugins: [new CopyPlugin({ patterns: [{ from: "public", globOptions: { ignore: ["**/index.html"] } }] })] },
  { plugins: [new CopyPlugin({ patterns: [{ from: "public", globOptions: { ignore: ["**/nested/**"], dot: false } }] })] },
  { plugins: [new CopyPlugin({ patterns: [{ from: "public", globOptions: { ignore: ["**/nested"] } }] })] },
  { plugins: [new CopyPlugin({ patterns: [{ from: "public", globOptions: { ignore: [path.resolve(__dirname, "public/index.html")] } }] })] },
  { plugins: [new CopyPlugin({ patterns: [{ from: "public", globOptions: { ignore: ["public/nested/*.txt"] } }] })] },
  { plugins: [new CopyPlugin({ patterns: [{ from: "src/**/*", globOptions: { ignore: ["**/sub/**", "**/*.js"] } }] })] },
];
