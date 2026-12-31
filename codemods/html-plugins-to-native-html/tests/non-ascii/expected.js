// Configuración de producción 🎉 — página en español
const base = require("./base");

module.exports = {
  ...base,
  // Título de la página
  entry: "./src/index.js",
  output: {
    html: { title: "Año 🎉" },
    htmlFilename: "index.html",
  },
  experiments: {
    html: true,
  },
};
