// Configuración de producción 🎉 — minificación
const TerserPlugin = require("terser-webpack-plugin");
const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");
const options = require("./options");

module.exports = {
  optimization: {
    minimizer: [
      new TerserPlugin({ terserOptions: { format: { preamble: "/* ñ */" } } }),
      // Estilos del año
      new CssMinimizerPlugin({
        ...options,
        parallel: true
      }),
    ],
  },
};
