const imageInlineSizeLimit = parseInt(process.env.IMAGE_INLINE_SIZE_LIMIT || "10000");
const HtmlWebpackPlugin = require("html-webpack-plugin");

module.exports = {
  module: {
    rules: [
      {
        oneOf: [
          {
            test: [/\.bmp$/, /\.gif$/, /\.jpe?g$/, /\.png$/],
            type: "asset",
            parser: { dataUrlCondition: { maxSize: imageInlineSizeLimit } },
            generator: { filename: "static/media/[name].[hash:8][ext]" },
          },
          {
            type: "asset/resource",
            generator: { filename: "static/media/[name].[hash:8][ext]" },
            // Exclude `js` files to keep "css" loader working
            exclude: [/\.(js|mjs|jsx|ts|tsx)$/, /\.html$/, /\.json$/],
          },
        ],
      },
    ],
  },
  plugins: [new HtmlWebpackPlugin()],
};
