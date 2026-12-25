import { readFileSync } from "node:fs";
import { join } from "node:path";

const load = (scheme) => {
  jest.resetModules();
  jest.spyOn(require("react-native").Appearance, "getColorScheme").mockReturnValue(scheme);
  return require("../src/theme");
};

const [light, dark] = readFileSync(join(__dirname, "../../app/globals.css"), "utf8")
  .match(/:root \{[^}]*\}/g)
  .map((block) => Object.fromEntries([...block.matchAll(/--([\w-]+): (#\w{6});/g)].map(([, name, value]) => [name, value])));

test.each([
  ["light", light],
  ["dark", dark],
])("the %s palette matches the website", (scheme, css) => {
  const { danger, ...palette } = load(scheme).palettes[scheme];
  expect(danger).toMatch(/^#\w{6}$/);
  expect(palette).toEqual({
    background: css.bg,
    ink: css.ink,
    text: css.text,
    prose: css.prose,
    muted: css.muted,
    rule: css.rule,
    faint: css.faint,
    surface: css.surface,
    link: css.link,
    mark: css.mark,
    onMark: css["on-mark"],
  });
});

test("colors follow the system scheme and fall back to light", () => {
  for (const [scheme, name] of [["light", "light"], ["dark", "dark"], [null, "light"]]) {
    const theme = load(scheme);
    expect(theme.colors).toEqual(theme.palettes[name]);
  }
});

test("app.json follows the system scheme and uses the website background", () => {
  const { expo } = require("../app.json");
  expect(expo.userInterfaceStyle).toBe("automatic");
  expect(expo.backgroundColor).toBe(light.bg);
});

test("Inter is for the interface and PT Serif is for the text", () => {
  const { type } = load("light");
  expect(type.title.fontFamily).toBe("Inter_700Bold");
  expect(type.small.fontFamily).toBe("Inter_400Regular");
  expect(type.body.fontFamily).toBe("PTSerif_400Regular");
});
