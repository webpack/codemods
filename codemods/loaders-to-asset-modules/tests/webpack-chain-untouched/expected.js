module.exports = {
  chainWebpack: (config) => {
    // Changes the options of the tool's own rule.
    config.module
      .rule("images")
      .use("url-loader")
      .loader("url-loader")
      .tap((options) => ({ ...options, limit: 4096 }));

    // Another loader runs after it.
    config.module
      .rule("svg")
      .test(/\.svg$/)
      .use("svgr")
      .loader("@svgr/webpack")
      .end()
      .use("url-loader")
      .loader("url-loader");

    config.module.rule("gif").test(/\.gif$/).use("first").loader("extract-loader");
    config.module.rule("gif").test(/\.gif$/).use("second").loader("file-loader");

    config.module.rule("html").test(/\.html$/).use("raw").loader("raw-loader");
    config.module.rule("typed").test(/\.txt$/).type("json").use("raw").loader("raw-loader");
    config.module.rule("two").test(/\.bmp$/).use("a").loader("file-loader").end().use("b").loader("url-loader");
    config.module.rule("before").test(/\.ico$/).use("a").loader("file-loader").before("b");
  },
};
