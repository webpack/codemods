const logo = require("./logo.png");
const photo = require("../img/photo.jpg?size=1");
const font = require("./font.woff2");
const icon = (name) => require("./img/" + name + ".png").default;
const flag = (name) => require(`./flags/${name}.png`).default;

export const App = () => (
  <>
    <img src={logo} />
    <img src={photo} />
    <img src={require("@/assets/a.png").default} />
  </>
);
