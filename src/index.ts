/**
 * Main module to sync Cypress tests with Azure Test Plans
 */
import * as path from 'path';
import * as cypressParser from './cypressParser';
import AzureClient from './azureClient';
import { generateMappingDocument } from './mappingGenerator';
import { AzureSyncConfig } from './plugin';

// Export the plugin initialization function
export { initAzureSync } from './plugin';

/**
 * Main function to sync Cypress tests with Azure Test Plans
 * @param config - Configuration object
 */
export async function syncCypressWithAzureTestPlans(config: AzureSyncConfig): Promise<void> {
  try {
    console.log('Starting Cypress to Azure Test Plans sync...');

    // Validate configuration
    validateConfig(config);

    // Extract test cases from Cypress spec files
    console.log(`Extracting test cases from Cypress spec files: ${config.cypress?.specPattern}`);
    const testCases = await cypressParser.extractTestCases(config.cypress?.specPattern || '');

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
      apiVersion: config.azure.apiVersion,
      automationStateField: config.azure.automationStateField
    });

    // Group test cases by test plan ID and test suite ID
    const testCaseGroups: Record<string, { testPlanId: string, testSuiteId: string, testCases: any[] }> = {};
    testCases.forEach(testCase => {
      // Use test plan and suite from spec file, or fall back to config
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
    let createdTestCases: any[] = [];

    for (const key in testCaseGroups) {
      const group = testCaseGroups[key];
      console.log(`Creating ${group.testCases.length} test cases for Test Plan ${group.testPlanId}, Test Suite ${group.testSuiteId}...`);

      const groupCreatedTestCases = await azureClient.createTestCases(
        group.testCases,
        group.testPlanId,
        group.testSuiteId
      );

      createdTestCases = createdTestCases.concat(groupCreatedTestCases);
    }

    console.log(`Created ${createdTestCases.length} test cases in Azure Test Plans.`);

    // Generate mapping document
    console.log('Generating mapping document...');
    const mappingPath = config.output?.mappingPath || path.join(process.cwd(), 'test-mapping');
    const mappingResult = await generateMappingDocument(createdTestCases, mappingPath);

    console.log('Sync completed successfully!');
    console.log(`Mapping documents created at:
- CSV: ${mappingResult.csvPath}
- JSON: ${mappingResult.jsonPath}`);

  } catch (error) {
    console.error('Error syncing Cypress with Azure Test Plans:', error);
    throw error;
  }
}

/**
 * Validate configuration
 * @param config - Configuration object
 */
function validateConfig(config: AzureSyncConfig): void {
  // Required configuration
  if (!config.azure.organization) {
    throw new Error('Missing required configuration: azure.organization');
  }
  if (!config.azure.project) {
    throw new Error('Missing required configuration: azure.project');
  }
  if (!config.azure.token) {
    throw new Error('Missing required configuration: azure.token');
  }
  if (!config.cypress?.specPattern) {
    throw new Error('Missing required configuration: cypress.specPattern');
  }

  // Warn if test plan and suite IDs are not provided
  if (!config.azure.testPlanId || !config.azure.testSuiteId) {
    console.warn('azure.testPlanId or azure.testSuiteId not provided in configuration.');
    console.warn('Will use test plan and suite IDs from spec file comments instead.');
    console.warn('If spec files do not contain these IDs, test cases will be skipped.');
  }
}

// For backward compatibility with CommonJS
export default {
  syncCypressWithAzureTestPlans,
  initAzureSync
};
