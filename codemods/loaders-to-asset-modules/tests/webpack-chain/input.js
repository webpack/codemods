module.exports = {
  chainWebpack: (config) => {
    config.module
      .rule("images")
      .test(/\.(png|jpe?g)$/)
      .use("url-loader")
      .loader("url-loader")
      .options({
        limit: 4096,
        name: "img/[name].[hash:8].[ext]",
      })
      .end()
      .use("image-webpack-loader")
      .loader("image-webpack-loader");

    config.module.rule("text").test(/\.txt$/).use("raw").loader(require.resolve('raw-loader'));

    config.module
      .rule("fonts")
      .test(/\.woff2?$/)
      .include.add("/src/fonts")
      .end()
      .use("file")
      .loader("file-loader")
      .options({ name: "[name].[ext]" })
      .end()
      .end()
      .rule("media")
      .test(/\.mp4$/)
      .use("file")
      .loader("file-loader?name=[name].[ext]");

    const pdf = config.module.rule("pdf").test(/\.pdf$/);
    pdf.use("file-loader").loader("file-loader").end();
  },
};
