const light = {
  background: "#fbfaf7",
  text: "#1c1c1a",
  muted: "#6b6962",
  line: "#d6d2c6",
  rule: "#e6e3da",
  danger: "#9a3b2e",
};

const dark = {
  background: "#121211",
  text: "#e8e6df",
  muted: "#8d8b84",
  line: "#3a3a36",
  rule: "#2a2a27",
  danger: "#d9776a",
};

const load = (scheme) => {
  jest.resetModules();
  jest.spyOn(require("react-native").Appearance, "getColorScheme").mockReturnValue(scheme);
  return require("../src/theme");
};

test("palettes match the site", () => {
  expect(load("light").palettes).toEqual({ light, dark });
});

test("colors follow a light system scheme", () => {
  expect(load("light").colors).toEqual(light);
});

test("colors follow a dark system scheme", () => {
  expect(load("dark").colors).toEqual(dark);
});

test("colors fall back to light", () => {
  expect(load(null).colors).toEqual(light);
});

test("app.json follows the system scheme", () => {
  expect(require("../app.json").expo.userInterfaceStyle).toBe("automatic");
});

const { fonts, space, type } = require("../src/theme");

test("fonts use Figtree weights", () => {
  expect(fonts).toEqual({ regular: "Figtree_400Regular", semibold: "Figtree_600SemiBold" });
});

test("space and type scales match the design", () => {
  expect(space).toEqual({ gutter: 28, top: 56, bottom: 32 });
  expect(type.title).toEqual({ fontSize: 24, lineHeight: 31, fontFamily: fonts.regular });
  expect(type.body.fontSize).toBe(17);
  expect(type.small.fontSize).toBe(13);
});
