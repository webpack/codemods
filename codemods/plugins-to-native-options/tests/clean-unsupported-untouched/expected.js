const path = require("path");
const { CleanWebpackPlugin } = require("clean-webpack-plugin");

module.exports = [
  { plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: [] })] },
  { plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: ["js/*", "css/*"] })] },
  { plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: ["!static/**", "**/*"] })] },
  { plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: ["**/*", "!{a,b}/**"] })] },
  { plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: ["**/*", "!../other/**"] })] },
  { plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: ["**/*", path.join(__dirname, "tmp")] })] },
  { plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: patterns })] },
  { plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: [path.join(__dirname, "dist/**/*")] })] },
  { output: { path: outputPath }, plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: [outputPath] })] },
  { plugins: [new CleanWebpackPlugin({ cleanAfterEveryBuildPatterns: ["*.LICENSE.txt"] })] },
  { plugins: [new CleanWebpackPlugin({ dry: isDry })] },
  { plugins: [new CleanWebpackPlugin({ ...options })] },
  { plugins: [new CleanWebpackPlugin(options)] },
  { plugins: [new CleanWebpackPlugin(["dist"])] },
  { output: { path: path.resolve(__dirname, "dist") }, plugins: [new CleanWebpackPlugin(["dist", "build"])] },
  { output: { path: path.resolve(__dirname, "dist") }, plugins: [new CleanWebpackPlugin(["build"])] },
  { output: { path: path.resolve(__dirname, "dist") }, plugins: [new CleanWebpackPlugin(["dist"], { root: path.resolve("..") })] },
  { output: { clean: false }, plugins: [new CleanWebpackPlugin()] },
  { output, plugins: [new CleanWebpackPlugin()] },
  { ...common, plugins: [new CleanWebpackPlugin()] },
  { plugins: [new CleanWebpackPlugin(), new CleanWebpackPlugin({ dry: true })] },
  { plugins: [isProd ? new CleanWebpackPlugin() : new OtherPlugin()] },
  { plugins: [...(isProd ? [new CleanWebpackPlugin(), new OtherPlugin()] : [])] },
];
