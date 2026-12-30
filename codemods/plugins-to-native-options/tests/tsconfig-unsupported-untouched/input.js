const path = require("path");
const TsconfigPathsPlugin = require("tsconfig-paths-webpack-plugin");

module.exports = [
  { resolve: { plugins: [new TsconfigPathsPlugin({ configFile: "tsconfig.json" })] } },
  { resolve: { plugins: [new TsconfigPathsPlugin({ configFile: "./tsconfig.json" })] } },
  { resolve: { plugins: [new TsconfigPathsPlugin({ configFile })] } },
  { resolve: { plugins: [new TsconfigPathsPlugin({ configFile: path.join("config", "tsconfig.json") })] } },
  { resolve: { plugins: [new TsconfigPathsPlugin({ references: ["./packages/a"] })] } },
  { resolve: { plugins: [new TsconfigPathsPlugin({ baseUrl: "./src" })] } },
  { resolve: { plugins: [new TsconfigPathsPlugin({ context: __dirname })] } },
  { resolve: { plugins: [new TsconfigPathsPlugin(), new TsconfigPathsPlugin()] } },
  { resolve: { tsconfig: false, plugins: [new TsconfigPathsPlugin()] } },
  { resolve: { ...shared, plugins: [new TsconfigPathsPlugin()] } },
  { resolveLoader: { plugins: [new TsconfigPathsPlugin()] } },
  { plugins: [new TsconfigPathsPlugin()] },
];
