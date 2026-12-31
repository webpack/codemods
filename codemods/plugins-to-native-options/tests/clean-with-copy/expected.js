const common = require("./common");

module.exports = [
  {
    entry: "./a.js",
    output: {
      clean: true,
      // Review: removed noErrorOnMissing, webpack reports a pattern that matches no file as a warning
      copy: [{ from: "public" }],
    },
  },
  {
    output: {
      clean: true,
      copy: ["public"],
      filename: "b.js",
    },
    plugins: [
      new OtherPlugin(),
    ],
  },
  { output: { clean: true, copy: ["public"] } },
  { ...common, output: { clean: true, copy: ["public"] }, plugins: [] },
];
