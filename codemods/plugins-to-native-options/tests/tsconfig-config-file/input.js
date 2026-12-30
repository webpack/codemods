const path = require("path");
const TsconfigPathsPlugin = require("tsconfig-paths-webpack-plugin");

module.exports = [
  {
    resolve: {
      plugins: [new TsconfigPathsPlugin({ configFile: path.resolve(__dirname, "tsconfig.build.json") })],
    },
  },
  {
    resolve: {
      plugins: [new TsconfigPathsPlugin({ configFile: path.join(__dirname, "tsconfig.json") })],
    },
  },
  {
    resolve: {
      plugins: [new TsconfigPathsPlugin({ configFile: `${__dirname}/tsconfig.json` })],
    },
  },
  {
    resolve: {
      plugins: [new TsconfigPathsPlugin({ configFile: __dirname + "/tsconfig.json" })],
    },
  },
  {
    resolve: {
      plugins: [new TsconfigPathsPlugin({ configFile: require.resolve("./tsconfig.json") })],
    },
  },
  {
    resolve: {
      plugins: [new TsconfigPathsPlugin({ configFile: "/app/tsconfig.json" })],
    },
  },
  {
    "resolve": {
      plugins: [new TsconfigPathsPlugin({ configFile: "C:\\app\\tsconfig.json" })],
    },
  },
];
