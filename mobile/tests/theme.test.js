import { colors, fonts, space, type } from "../src/theme";

test("colors match the design", () => {
  expect(colors).toEqual({
    background: "#fbfaf7",
    text: "#1c1c1a",
    muted: "#6b6962",
    line: "#d6d2c6",
    rule: "#e6e3da",
    danger: "#9a3b2e",
  });
});

test("fonts use Figtree weights", () => {
  expect(fonts).toEqual({ regular: "Figtree_400Regular", semibold: "Figtree_600SemiBold" });
});

test("space and type scales match the design", () => {
  expect(space).toEqual({ gutter: 28, top: 56, bottom: 32 });
  expect(type.title).toEqual({ fontSize: 24, lineHeight: 31, fontFamily: fonts.regular });
  expect(type.body.fontSize).toBe(17);
  expect(type.small.fontSize).toBe(13);
});
