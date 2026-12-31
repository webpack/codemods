module.exports = {
  webpack(config) {
    config.output.workerChunkFilename = "static/[hash].worker.js";
    return config;
  },
};
