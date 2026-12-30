module.exports = {
  module: {
    rules: [
      {
        test: /\.(png|jpe?g|gif)$/i,
        use: [
          {
            loader: "url-loader",
            options: {
              limit: 8192,
              name: "images/[name].[hash:8].[ext]",
            },
          },
        ],
      },
      {
        test: /\.(woff2?|eot|ttf)$/,
        loader: "file-loader",
        options: {
          name: "[name].[ext]",
          outputPath: "fonts/",
        },
      },
      {
        test: /\.txt$/,
        use: "raw-loader",
      },
    ],
  },
};
