const logo = require("./logo.png").default;
const photo = require("../img/photo.jpg?size=1");
const font = require("./font.woff2").default;
const icon = (name) => require("./img/" + name + ".png").default;
const flag = (name) => require(`./flags/${name}.png`).default;

export const App = () => (
  <>
    <img src={logo} />
    <img src={photo.default} />
    <img src={require("@/assets/a.png").default} />
  </>
);
