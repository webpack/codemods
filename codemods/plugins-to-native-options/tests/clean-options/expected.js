const path = require("path");

module.exports = [
  { output: { clean: true } },
  { output: { clean: { dry: true } } },
  { output: { clean: true } },
  { output: { clean: { dry: true } } },
  { output: { clean: true } },
  {
    output: { clean: true, path: path.resolve(__dirname, "dist") },
  },
];
