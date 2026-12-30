const common = require("./common");

module.exports = {
  ...common,
  output: { ...common.output, copy: ["public"], },
  plugins: [...common.plugins],
};
