const path = require("path");

module.exports = {
  mode: "production",
  output: {
    copy: [
      // Static files
      { from: "public" },
      "assets",
    ],
    path: path.resolve(__dirname, "dist"),
  },
};
