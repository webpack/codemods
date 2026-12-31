module.exports = {
  chainWebpack: (config) => {
    config.output.set("workerChunkFilename", "[name].worker.js");
    config.module.rule("js").exclude.add(/\.worker\.js$/);
  },
};
