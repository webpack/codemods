const path = require("path");
const CleanWebpackPlugin = require("clean-webpack-plugin");

module.exports = [
  { output: { path: path.resolve(__dirname, "dist") }, plugins: [new CleanWebpackPlugin(["dist"])] },
  { output: { path: path.join(__dirname, "public/build") }, plugins: [new CleanWebpackPlugin("public/build", { root: __dirname, verbose: false })] },
  { output: { path: path.join(process.cwd(), "dist") }, plugins: [new CleanWebpackPlugin(["dist/*"], { root: process.cwd(), exclude: ["dll", "stats.json"] })] },
  { output: { path: path.resolve(__dirname, "dist") }, plugins: [new CleanWebpackPlugin([path.resolve(__dirname, "dist")], { dry: true })] },
];
