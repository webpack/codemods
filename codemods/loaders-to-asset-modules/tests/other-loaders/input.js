module.exports = {
  module: {
    rules: [
      {
        test: /\.png$/,
        use: [
          {
            loader: "file-loader",
            options: { name: "[name].[ext]" },
          },
          // Compress the images
          {
            loader: "image-webpack-loader",
            options: { disable: true },
          },
        ],
      },
      { test: /\.scss$/, use: ["raw-loader", "sass-loader"] },
      { test: /\.jpg$/, use: ["file-loader", isProd && "image-webpack-loader"].filter(Boolean) },
      // The asset loader doesn't run last here.
      { test: /\.svg$/, use: ["@svgr/webpack", "url-loader"] },
      { test: /\.html$/, use: ["extract-loader", "file-loader"] },
      { test: /\.gif$/, use: ["file-loader", "url-loader"] },
      { test: /\.bmp$/, use: [isProd && "file-loader"] },
      { test: /\.ico$/, use: () => ["file-loader"] },
    ],
  },
};
