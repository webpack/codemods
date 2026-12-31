// Another rule matches these as well, or could.
const icon = require("./icon.svg").default;
const small = require("./icons/small.jpg").default;
const unknown = require("@/small.jpg").default;

// Not assets.
const component = require("./component.jsx").default;
const plugin = require("some-plugin").default;
const data = require("./data.json").default;
const file = require("./page.vue").default;

// Used in both ways, or not at all.
const mixed = require("./mixed.png");
const { default: named } = require("./named.png");
const plain = require("./plain.png");

show(mixed, mixed.default, plain);
