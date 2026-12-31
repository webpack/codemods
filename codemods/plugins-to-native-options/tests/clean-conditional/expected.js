module.exports = (env, argv) => [
  { output: { clean: Boolean(isProd) } },
  { plugins: [new OtherPlugin()].filter(Boolean), output: { clean: argv.mode === "production" } },
  { output: { clean: !env.dev ? { dry: true } : false } },
  { plugins: [new OtherPlugin()], output: { clean: Boolean(env.prod) } },
  { plugins: [new OtherPlugin()], output: { clean: Boolean(isProd) } },
];
