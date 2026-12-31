// Configuración de producción 🎉 — copia los ficheros públicos
const path = require("path");
const CopyPlugin = require("copy-webpack-plugin");
const base = require("./base");

module.exports = {
  // Número de versión en el año 🎉
  output: { ...base.output, path: path.resolve(__dirname, "dist"), },
  plugins: [
    new CopyPlugin({
      patterns: [
        { from: "públic", transform: { /* ñ */ transformer(content) { return `ñ ${content}`; } } },
        { from: "año", async transform(content) { return `🎉 ${content}`; } },
      ],
    }),
  ],
};
