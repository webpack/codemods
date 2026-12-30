module.exports = [
  { name: "client" },
  { name: "server", target: "node", externalsPresets: { nodeModules: true } },
];
