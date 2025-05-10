const { defineConfig } = require('cypress');
const { initAzureSync } = require('cypress-azure-sync');

module.exports = defineConfig({
  e2e: {
    setupNodeEvents(on, config) {
      // Initialize the plugin with default configuration
      // This will look for cypress-azure-sync.config.js in the project root
      return initAzureSync()(on, config);
      
      // Alternatively, you can specify a custom configuration file path:
      // return initAzureSync('./custom-config-path.js')(on, config);
      
      // Or provide configuration directly:
      // return initAzureSync({
      //   azure: {
      //     organization: 'your-organization',
      //     project: 'your-project',
      //     token: 'your-token',
      //     apiVersion: '7.0',
      //     testPlanId: '12345',
      //     testSuiteId: '67890'
      //   },
      //   cypress: {
      //     specPattern: 'cypress/e2e/**/*.{js,jsx,ts,tsx}'
      //   },
      //   output: {
      //     mappingPath: 'test-mapping'
      //   }
      // })(on, config);
    },
  },
});