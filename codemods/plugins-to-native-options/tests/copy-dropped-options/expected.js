module.exports = {
  output: {
    // Review: removed noErrorOnMissing, webpack reports a pattern that matches no file as a warning
    copy: [
      {
        from: "public",
        info: { minimized: true },
      },
      { from: "missing" },
    ],
    clean: true,
  },
};
