// Configuración de producción 🎉 — minificación
const MinimizerPlugin = require("minimizer-webpack-plugin");
const options = require("./options");

module.exports = {
  optimization: {
    minimizer: [
      new MinimizerPlugin({ minimizerOptions: { format: { preamble: "/* ñ */" } } }),
      // Estilos del año
      new MinimizerPlugin({
        test: /\.css(\?.*)?$/i,
        minify: MinimizerPlugin.cssnanoMinify,
        ...options,
        parallel: true
      }),
    ],
  },
};
