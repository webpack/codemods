// Configuración de producción 🎉 — estilos
const MinimizerPlugin = require("minimizer-webpack-plugin");
const base = require("./base");

module.exports = {
  ...base,
  module: {
    rules: [
      // Módulos del año
      {
        test: /\.css$/,
        // Removed loader options without a native CSS equivalent: css-loader.modules
        type: "css/auto",
      },
    ],
  },
  optimization: {
    minimizer: [new MinimizerPlugin({ test: /\.css(\?.*)?$/i, minify: MinimizerPlugin.cssnanoMinify })],
  },
  experiments: {
    css: true,
  },
  output: {
    cssFilename: "año/[name].css",
  },
};
