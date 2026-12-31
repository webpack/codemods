const { CleanWebpackPlugin } = require("clean-webpack-plugin");

module.exports = [
  { plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: ["**/*", "!static/**"] })] },
  { plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: ["**/*", "!static-files*"] })] },
  { plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: ["*", "!stats.json"] })] },
  { plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: ["**/*", "!*.html"] })] },
  { plugins: [new CleanWebpackPlugin({ cleanOnceBeforeBuildPatterns: ["**/*", "!**/*.map", "!a/b/**/*"], dry: true })] },
];
