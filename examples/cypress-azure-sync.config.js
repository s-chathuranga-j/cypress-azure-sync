/**
 * cypress-azure-sync configuration
 */
module.exports = {
  azure: {
    // Azure DevOps organization name
    organization: process.env.AZURE_DEVOPS_ORG || 'your-organization',

    // Azure DevOps project name
    project: process.env.AZURE_DEVOPS_PROJECT || 'your-project',

    // Personal access token with appropriate permissions
    token: process.env.AZURE_DEVOPS_TOKEN || 'your-token',

    // API version
    apiVersion: process.env.AZURE_DEVOPS_API_VERSION || '7.0',

    // Default Test Plan ID (optional if specified in spec files)
    testPlanId: process.env.AZURE_TEST_PLAN_ID || '12345',

    // Default Test Suite ID (optional if specified in spec files)
    testSuiteId: process.env.AZURE_TEST_SUITE_ID || '67890',

    // Field name for automation state (default is 'Custom.AutomationState')
    automationStateField: process.env.AZURE_AUTOMATION_STATE_FIELD || 'Custom.AutomationState'
  },

  cypress: {
    // Glob pattern to find spec files
    specPattern: process.env.CYPRESS_SPEC_PATTERN || 'cypress/e2e/**/*.{js,jsx,ts,tsx}'
  },

  output: {
    // Path to output mapping files
    mappingPath: 'test-mapping'
  }
};
