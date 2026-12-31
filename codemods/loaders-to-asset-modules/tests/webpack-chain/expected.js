module.exports = {
  chainWebpack: (config) => {
    config.module
      .rule("images")
      .test(/\.(png|jpe?g)$/)
      .set("type", "asset")
      .set("parser", { dataUrlCondition: { maxSize: 4096 } })
      .set("generator", { filename: "img/[name].[hash:8][ext]" })
      .use("image-webpack-loader")
      .loader("image-webpack-loader");

    config.module.rule("text").test(/\.txt$/).set('type', 'asset/source');

    config.module
      .rule("fonts")
      .test(/\.woff2?$/)
      .include.add("/src/fonts")
      .end()
      .set("type", "asset/resource")
      .set("generator", { filename: "[name][ext]" })
      .end()
      .rule("media")
      .test(/\.mp4$/)
      .set("type", "asset/resource")
      .set("generator", { filename: "[name][ext]" });

    const pdf = config.module.rule("pdf").test(/\.pdf$/);
    pdf.use("file-loader").loader("file-loader").end();
  },
};
