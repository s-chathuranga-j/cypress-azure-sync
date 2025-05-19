/**
 * Main script to sync Cypress tests with Azure Test Plans
 */
require('dotenv').config();
const path = require('path');
const cypressParser = require('./cypressParser');
const AzureClient = require('./azureClient');
const { generateMappingDocument } = require('./mappingGenerator');
const { updateSpecFiles } = require('./specUpdater');

// Configuration from environment variables
const config = {
  azure: {
    organization: process.env.AZURE_DEVOPS_ORG,
    project: process.env.AZURE_DEVOPS_PROJECT,
    token: process.env.AZURE_DEVOPS_TOKEN,
    apiVersion: process.env.AZURE_DEVOPS_API_VERSION,
    testPlanId: process.env.AZURE_TEST_PLAN_ID,
    testSuiteId: process.env.AZURE_TEST_SUITE_ID
  },
  cypress: {
    specPattern: process.env.CYPRESS_SPEC_PATTERN
  },
  output: {
    mappingPath: path.join(__dirname, '..', 'test-mapping')
  }
};

/**
 * Main function to sync Cypress tests with Azure Test Plans
 */
async function syncCypressWithAzureTestPlans() {
  try {
    console.log('Starting Cypress to Azure Test Plans sync...');

    // Validate configuration
    validateConfig(config);

    // Extract test cases from Cypress spec files
    console.log(`Extracting test cases from Cypress spec files: ${config.cypress.specPattern}`);
    const testCases = await cypressParser.extractTestCases(config.cypress.specPattern);

    if (testCases.length === 0) {
      console.log('No test cases found. Exiting.');
      return;
    }

    console.log(`Found ${testCases.length} test cases.`);

    // Initialize Azure DevOps client
    const azureClient = new AzureClient({
      organization: config.azure.organization,
      project: config.azure.project,
      token: config.azure.token,
      apiVersion: config.azure.apiVersion
    });

    // Group test cases by test plan ID and test suite ID
    const testCaseGroups = {};
    testCases.forEach(testCase => {
      // Use test plan and suite from spec file, or fall back to environment variables
      const testPlanId = testCase.testPlanId || config.azure.testPlanId;
      const testSuiteId = testCase.testSuiteId || config.azure.testSuiteId;

      if (!testPlanId || !testSuiteId) {
        console.warn(`Skipping test case "${testCase.title}" - missing test plan ID or test suite ID`);
        return;
      }

      const key = `${testPlanId}:${testSuiteId}`;
      if (!testCaseGroups[key]) {
        testCaseGroups[key] = {
          testPlanId,
          testSuiteId,
          testCases: []
        };
      }

      testCaseGroups[key].testCases.push(testCase);
    });

    // Create test cases in Azure Test Plans for each group
    console.log('Creating test cases in Azure Test Plans...');
    let allCreatedTestCases = [];
    let allSkippedTestCases = [];

    for (const key in testCaseGroups) {
      const group = testCaseGroups[key];
      console.log(`Processing ${group.testCases.length} test cases for Test Plan ${group.testPlanId}, Test Suite ${group.testSuiteId}...`);

      const result = await azureClient.createTestCases(
        group.testCases,
        group.testPlanId,
        group.testSuiteId
      );

      allCreatedTestCases = allCreatedTestCases.concat(result.created);
      allSkippedTestCases = allSkippedTestCases.concat(result.skipped);
    }

    console.log(`Created ${allCreatedTestCases.length} test cases in Azure Test Plans.`);
    console.log(`Skipped ${allSkippedTestCases.length} test cases that already had test case IDs.`);

    // Update spec files with test case IDs
    if (allCreatedTestCases.length > 0) {
      console.log('Updating spec files with test case IDs...');
      const updatedCount = await updateSpecFiles(allCreatedTestCases);
      console.log(`Updated ${updatedCount} test cases in spec files.`);
    }

    // Combine created and skipped test cases for mapping document
    const allTestCases = [...allCreatedTestCases, ...allSkippedTestCases];

    // Generate mapping document
    console.log('Generating mapping document...');
    const mappingResult = await generateMappingDocument(allTestCases, config.output.mappingPath);

    console.log('Sync completed successfully!');
    console.log(`Mapping documents created at:
- CSV: ${mappingResult.csvPath}
- JSON: ${mappingResult.jsonPath}`);

  } catch (error) {
    console.error('Error syncing Cypress with Azure Test Plans:', error);
    process.exit(1);
  }
}

/**
 * Validate configuration
 * @param {Object} config - Configuration object
 */
function validateConfig(config) {
  // Required environment variables
  const requiredEnvVars = [
    { key: 'AZURE_DEVOPS_ORG', value: config.azure.organization },
    { key: 'AZURE_DEVOPS_PROJECT', value: config.azure.project },
    { key: 'AZURE_DEVOPS_TOKEN', value: config.azure.token },
    { key: 'CYPRESS_SPEC_PATTERN', value: config.cypress.specPattern }
  ];

  const missingEnvVars = requiredEnvVars.filter(item => !item.value);

  if (missingEnvVars.length > 0) {
    const missingKeys = missingEnvVars.map(item => item.key).join(', ');
    throw new Error(`Missing required environment variables: ${missingKeys}. Please check your .env file.`);
  }

  // Warn if test plan and suite IDs are not provided in environment variables
  if (!config.azure.testPlanId || !config.azure.testSuiteId) {
    console.warn('AZURE_TEST_PLAN_ID or AZURE_TEST_SUITE_ID not provided in environment variables.');
    console.warn('Will use test plan and suite IDs from spec file comments instead.');
    console.warn('If spec files do not contain these IDs, test cases will be skipped.');
  }
}

// Run the sync if this file is executed directly
if (require.main === module) {
  syncCypressWithAzureTestPlans();
}

module.exports = {
  syncCypressWithAzureTestPlans
};
