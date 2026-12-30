module.exports = {
  module: {
    rules: [
      {
        test: /\.png$/,
        type: "asset/resource",
        generator: { filename: "[name][ext]" },
        use: [
          // Compress the images
          {
            loader: "image-webpack-loader",
            options: { disable: true },
          },
        ],
      },
      { test: /\.scss$/, type: "asset/source", use: ["sass-loader"] },
      { test: /\.jpg$/, type: "asset/resource", use: [isProd && "image-webpack-loader"].filter(Boolean) },
      // The asset loader doesn't run last here.
      { test: /\.svg$/, use: ["@svgr/webpack", "url-loader"] },
      { test: /\.html$/, use: ["extract-loader", "file-loader"] },
      { test: /\.gif$/, use: ["file-loader", "url-loader"] },
      { test: /\.bmp$/, use: [isProd && "file-loader"] },
      { test: /\.ico$/, use: () => ["file-loader"] },
    ],
  },
};
