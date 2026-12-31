// Configuración de producción 🎉 — estilos
const MiniCssExtractPlugin = require("mini-css-extract-plugin");
const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");
const base = require("./base");

module.exports = {
  ...base,
  module: {
    rules: [
      // Módulos del año
      {
        test: /\.css$/,
        use: [MiniCssExtractPlugin.loader, { loader: "css-loader", options: { modules: true } }],
      },
    ],
  },
  optimization: {
    minimizer: [new CssMinimizerPlugin()],
  },
  plugins: [new MiniCssExtractPlugin({ filename: "año/[name].css" })],
};
