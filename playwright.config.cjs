const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests/browser', timeout: 30000,
  expect: { timeout: 12000 },
  use: { baseURL: 'http://127.0.0.1:4173', channel:'chrome', headless:true, viewport:{width:1280,height:950} },
  webServer: { command:'node server.cjs', url:'http://127.0.0.1:4173', reuseExistingServer:!process.env.CI },
  reporter: 'list'
});
