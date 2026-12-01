const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  projects: [{ name: "smoke", testMatch: /.*\.spec\.js/ }],
  use: { baseURL: "http://localhost:4173" },
  webServer: {
    command: "bun run build && bun run start",
    url: "http://localhost:4173",
    reuseExistingServer: false,
    timeout: 240000,
    env: { NEXT_PUBLIC_API_URL: "http://api.test" },
  },
});
