/**
 * Main module to sync Cypress tests with Azure Test Plans
 */
import * as path from 'path';
import * as dotenv from 'dotenv';
import * as cypressParser from './cypressParser';
import AzureClient from './azureClient';
import { generateMappingDocument } from './mappingGenerator';
import { updateSpecFiles } from './specUpdater';
import { initAzureSync } from './plugin';

// Load environment variables
dotenv.config();

// Configuration from environment variables
interface Config {
  azure: {
    organization: string | undefined;
    project: string | undefined;
    token: string | undefined;
    apiVersion: string | undefined;
    testPlanId: string | undefined;
    testSuiteId: string | undefined;
    automationStateField: string | undefined;
  };
  cypress: {
    specPattern: string | undefined;
  };
  output: {
    mappingPath: string;
  };
}

const config: Config = {
  azure: {
    organization: process.env.AZURE_DEVOPS_ORG,
    project: process.env.AZURE_DEVOPS_PROJECT,
    token: process.env.AZURE_DEVOPS_TOKEN,
    apiVersion: process.env.AZURE_DEVOPS_API_VERSION,
    testPlanId: process.env.AZURE_TEST_PLAN_ID,
    testSuiteId: process.env.AZURE_TEST_SUITE_ID,
    automationStateField: process.env.AZURE_AUTOMATION_STATE_FIELD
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
 * @param customConfig - Optional custom configuration
 */
export async function syncCypressWithAzureTestPlans(customConfig?: any): Promise<void> {
  try {
    console.log('Starting Cypress to Azure Test Plans sync...');

    // Use custom config if provided, otherwise use default config
    const effectiveConfig = customConfig || config;

    // Validate configuration
    validateConfig(effectiveConfig);

    // Extract test cases from Cypress spec files
    console.log(`Extracting test cases from Cypress spec files: ${effectiveConfig.cypress.specPattern}`);
    const testCaseTitleFormats = effectiveConfig.cypress?.testCaseTitleFormats || [];
    const testCases = await cypressParser.extractTestCases(effectiveConfig.cypress.specPattern || '', testCaseTitleFormats);

    if (testCases.length === 0) {
      console.log('No test cases found. Exiting.');
      return;
    }

    console.log(`Found ${testCases.length} test cases.`);

    // Initialize Azure DevOps client
    const azureClient = new AzureClient({
      organization: effectiveConfig.azure.organization || '',
      project: effectiveConfig.azure.project || '',
      token: effectiveConfig.azure.token || '',
      apiVersion: effectiveConfig.azure.apiVersion,
      automationStateField: effectiveConfig.azure.automationStateField
    });

    // Group test cases by test plan ID and test suite ID
    interface TestCaseGroup {
      testPlanId: string;
      testSuiteId: string;
      testCases: cypressParser.TestCase[];
    }

    const testCaseGroups: Record<string, TestCaseGroup> = {};
    testCases.forEach(testCase => {
      // Use test plan and suite from spec file, or fall back to environment variables
      const testPlanId = testCase.testPlanId || effectiveConfig.azure.testPlanId;
      const testSuiteId = testCase.testSuiteId || effectiveConfig.azure.testSuiteId;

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
    let allCreatedTestCases: any[] = [];
    let allSkippedTestCases: any[] = [];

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
      const testCaseTitleFormatsForUpdate = effectiveConfig.cypress?.testCaseTitleFormats; // Can be undefined
      const updatedCount = await updateSpecFiles(allCreatedTestCases, testCaseTitleFormatsForUpdate);
      console.log(`Updated ${updatedCount} test cases in spec files.`);
    }

    // Combine created and skipped test cases for mapping document
    const allTestCases = [...allCreatedTestCases, ...allSkippedTestCases];

    // Generate mapping document
    console.log('Generating mapping document...');
    const mappingResult = await generateMappingDocument(allTestCases, effectiveConfig.output.mappingPath);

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
 * @param config - Configuration object
 */
function validateConfig(config: Config): void {
  // Required environment variables
  if (!config.azure.organization) {
    throw new Error('Missing required environment variable: AZURE_DEVOPS_ORG');
  }
  if (!config.azure.project) {
    throw new Error('Missing required environment variable: AZURE_DEVOPS_PROJECT');
  }
  if (!config.azure.token) {
    throw new Error('Missing required environment variable: AZURE_DEVOPS_TOKEN');
  }
  if (!config.cypress.specPattern) {
    throw new Error('Missing required environment variable: CYPRESS_SPEC_PATTERN');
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

export { initAzureSync };

export default {
  syncCypressWithAzureTestPlans,
  initAzureSync
};
