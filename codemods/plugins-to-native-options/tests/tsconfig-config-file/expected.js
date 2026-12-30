const path = require("path");

module.exports = [
  {
    resolve: {
      tsconfig: path.resolve(__dirname, "tsconfig.build.json"),
    },
  },
  {
    resolve: {
      tsconfig: path.join(__dirname, "tsconfig.json"),
    },
  },
  {
    resolve: {
      tsconfig: `${__dirname}/tsconfig.json`,
    },
  },
  {
    resolve: {
      tsconfig: __dirname + "/tsconfig.json",
    },
  },
  {
    resolve: {
      tsconfig: require.resolve("./tsconfig.json"),
    },
  },
  {
    resolve: {
      tsconfig: "/app/tsconfig.json",
    },
  },
  {
    "resolve": {
      tsconfig: "C:\\app\\tsconfig.json",
    },
  },
];
