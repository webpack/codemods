const { CleanWebpackPlugin } = require("clean-webpack-plugin");

module.exports = (env, argv) => [
  { plugins: [isProd && new CleanWebpackPlugin()].filter(Boolean) },
  { plugins: [argv.mode === "production" && new CleanWebpackPlugin(), new OtherPlugin()].filter(Boolean) },
  { plugins: [!env.dev ? new CleanWebpackPlugin({ dry: true }) : null] },
  { plugins: [env.prod ? new CleanWebpackPlugin() : undefined, new OtherPlugin()] },
  { plugins: [...(isProd ? [new CleanWebpackPlugin()] : []), new OtherPlugin()] },
];
