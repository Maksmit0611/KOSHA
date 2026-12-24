const {defineConfig,devices}=require('@playwright/test');

module.exports=defineConfig({
  testDir:'./tests/e2e',
  outputDir:'test-results',
  fullyParallel:false,
  workers:process.env.CI?1:undefined,
  reporter:process.env.CI?'line':'list',
  use:{baseURL:'http://127.0.0.1:8000',trace:'off',video:'off',screenshot:'off'},
  projects:[{name:'chromium',use:{...devices['Desktop Chrome']}}],
  webServer:{command:'npm run start',url:'http://127.0.0.1:8000',reuseExistingServer:!process.env.CI,timeout:30000}
});
