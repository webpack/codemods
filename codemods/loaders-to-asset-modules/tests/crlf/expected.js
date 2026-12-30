module.exports = {
  module: {
    rules: [
      {
        test: /\.(png|jpe?g|gif)$/i,
        type: "asset",
        parser: { dataUrlCondition: { maxSize: 8192 } },
        generator: { filename: "images/[name].[hash:8][ext]" },
      },
      {
        test: /\.(woff2?|eot|ttf)$/,
        type: "asset/resource",
        generator: { filename: "fonts/[name][ext]" },
      },
      {
        test: /\.txt$/,
        type: "asset/source",
      },
    ],
  },
};
