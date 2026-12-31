module.exports = {
  chainWebpack: (config) => {
    config.module
      .rule("worker")
      .test(/\.worker\.js$/)
      .use("worker-loader")
      .loader("worker-loader")
      .options({ filename: "[name].worker.js" })
      .end();
    config.module.rule("js").exclude.add(/\.worker\.js$/);
  },
};
