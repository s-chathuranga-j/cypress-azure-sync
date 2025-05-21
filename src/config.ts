/**
 * Configuration utilities for cypress-azure-sync
 */
import * as fs from 'fs';
import * as path from 'path';
import { AzureSyncConfig } from './plugin';

/**
 * Default configuration file name
 */
const DEFAULT_CONFIG_FILE = 'cypress-azure-sync.config.js';

/**
 * Load configuration from file
 * @param configPath - Path to configuration file
 * @returns Configuration object
 */
export function loadConfig(configPath?: string): AzureSyncConfig {
  // Default configuration
  const defaultConfig: AzureSyncConfig = {
    azure: {
      organization: process.env.AZURE_DEVOPS_ORG || '',
      project: process.env.AZURE_DEVOPS_PROJECT || '',
      token: process.env.AZURE_DEVOPS_TOKEN || '',
      apiVersion: process.env.AZURE_DEVOPS_API_VERSION || '7.0',
      testPlanId: process.env.AZURE_TEST_PLAN_ID,
      testSuiteId: process.env.AZURE_TEST_SUITE_ID,
      automationStateField: process.env.AZURE_AUTOMATION_STATE_FIELD || 'Custom.AutomationState'
    },
    cypress: {
      specPattern: process.env.CYPRESS_SPEC_PATTERN || 'cypress/e2e/**/*.{js,jsx,ts,tsx}',
      testCaseTitleFormats: [/^(\d+):\s*(.+)$/.toString()]
    },
    output: {
      mappingPath: path.join(process.cwd(), 'test-mapping')
    }
  };

  // If no config path is provided, look for default config file
  const configFilePath = configPath || path.join(process.cwd(), DEFAULT_CONFIG_FILE);

  try {
    // Check if config file exists
    if (fs.existsSync(configFilePath)) {
      console.log(`Loading configuration from ${configFilePath}`);

      // Load config file
      const userConfig = require(configFilePath);

      // Merge with default config
      return mergeConfigs(defaultConfig, userConfig);
    }
  } catch (error) {
    console.warn(`Error loading configuration from ${configFilePath}:`, error);
    console.warn('Using default configuration');
  }

  return defaultConfig;
}

/**
 * Merge configurations
 * @param defaultConfig - Default configuration
 * @param userConfig - User configuration
 * @returns Merged configuration
 */
function mergeConfigs(defaultConfig: AzureSyncConfig, userConfig: any): AzureSyncConfig {
  // Deep merge of configurations
  const mergedConfig: AzureSyncConfig = {
    azure: {
      ...defaultConfig.azure,
      ...userConfig.azure
    },
    cypress: {
      ...defaultConfig.cypress,
      ...userConfig.cypress
    },
    output: {
      ...defaultConfig.output,
      ...userConfig.output
    }
  };

  return mergedConfig;
}

/**
 * Create a sample configuration file
 * @param outputPath - Path to output file
 */
export function createSampleConfig(outputPath: string = DEFAULT_CONFIG_FILE): void {
  const sampleConfig = `/**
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
    specPattern: process.env.CYPRESS_SPEC_PATTERN || 'cypress/e2e/**/*.{js,jsx,ts,tsx}',

    // Regex patterns to extract test case ID from test title (e.g., /^(\d+): (.+)$/)
    // The first capturing group should be the test case ID.
    // testCaseTitleFormats: [/^(\d+): (.+)$/.toString()]
  },

  output: {
    // Path to output mapping files
    mappingPath: 'test-mapping'
  }
};
`;

  fs.writeFileSync(outputPath, sampleConfig, 'utf8');
  console.log(`Sample configuration file created at: ${outputPath}`);
}

export default {
  loadConfig,
  createSampleConfig
};
