const path = require("path");

module.exports = [
  { output: { clean: true, path: path.resolve(__dirname, "dist") } },
  { output: { clean: true, path: path.join(__dirname, "public/build") } },
  { output: { clean: { keep: (file) => file === "dll" || file === "stats.json" }, path: path.join(process.cwd(), "dist") } },
  { output: { clean: { dry: true }, path: path.resolve(__dirname, "dist") } },
];
