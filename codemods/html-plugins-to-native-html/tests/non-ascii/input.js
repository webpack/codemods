// Configuración de producción 🎉 — página en español
const HtmlWebpackPlugin = require("html-webpack-plugin");
const base = require("./base");

module.exports = {
  ...base,
  // Título de la página
  entry: "./src/index.js",
  plugins: [new HtmlWebpackPlugin({ title: "Año 🎉", minify: true })],
};
