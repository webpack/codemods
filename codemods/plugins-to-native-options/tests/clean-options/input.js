const path = require("path");
const { CleanWebpackPlugin } = require("clean-webpack-plugin");

module.exports = [
  { plugins: [new CleanWebpackPlugin({ verbose: true, dry: false, cleanStaleWebpackAssets: false, protectWebpackAssets: false })] },
  { plugins: [new CleanWebpackPlugin({ dry: true })] },
  { plugins: [new CleanWebpackPlugin({ dangerouslyAllowCleanPatternsOutsideProject: true, dry: false })] },
  { plugins: [new CleanWebpackPlugin({ dangerouslyAllowCleanPatternsOutsideProject: true })] },
  { plugins: [new CleanWebpackPlugin({ cleanAfterEveryBuildPatterns: ["!images/**/*"] })] },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: [path.join(__dirname, "dist/**/*")] })],
  },
];
