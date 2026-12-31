// Configuración de producción 🎉 — copia los ficheros públicos
const path = require("path");
const base = require("./base");

module.exports = {
  // Número de versión en el año 🎉
  output: { ...base.output, path: path.resolve(__dirname, "dist"), copy: [
  { from: "públic", transform: { transformer(content) { return `ñ ${content}`; }, cache: false } },
  { from: "año", transform: { async transformer(content) { return `🎉 ${content}`; }, cache: false } },
], },
};
