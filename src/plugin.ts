import { syncCypressWithAzureTestPlans } from './index';
import { loadConfig, createSampleConfig } from './config';

// Use any types for Cypress-specific code to bypass TypeScript checks

/**
 * Cypress plugin to sync tests with Azure Test Plans
 * @param config - Azure DevOps configuration
 * @returns Cypress plugin function
 */
export interface AzureSyncConfig {
  azure: {
    organization: string;
    project: string;
    token: string;
    apiVersion?: string;
    testPlanId?: string;
    testSuiteId?: string;
    automationStateField?: string;
  };
  cypress?: {
    specPattern?: string;
    testCaseTitleFormats?: string[];
  };
  output?: {
    mappingPath?: string;
  };
}

/**
 * Initialize the Cypress Azure Sync plugin
 * @param config - Azure DevOps configuration or path to config file
 * @returns Cypress plugin function
 */
export function initAzureSync(config?: AzureSyncConfig | string) {
  return (on: any, cypressConfig: any) => {
    // Load configuration
    let pluginConfig: AzureSyncConfig;

    if (typeof config === 'string') {
      // If config is a string, treat it as a path to a config file
      pluginConfig = loadConfig(config);
    } else if (config) {
      // If config is an object, use it directly
      pluginConfig = config;
    } else {
      // If no config is provided, load from default location
      pluginConfig = loadConfig();
    }

    // Register tasks
    on('task', {
      // Sync tests with Azure Test Plans
      syncWithAzure: async (options: any = {}) => {
        // Merge config with Cypress config and options
        const mergedConfig = {
          ...pluginConfig,
          cypress: {
            specPattern: options.specPattern || 
                         pluginConfig.cypress?.specPattern || 
                         cypressConfig.env.CYPRESS_SPEC_PATTERN || 
                         cypressConfig.testFiles,
            ...pluginConfig.cypress
          }
        };

        try {
          await syncCypressWithAzureTestPlans(mergedConfig);
          return true;
        } catch (error) {
          console.error('Error syncing with Azure:', error);
          return false;
        }
      },

      // Create a sample configuration file
      createAzureSyncConfig: async (outputPath: string = 'cypress-azure-sync.config.js') => {
        try {
          createSampleConfig(outputPath);
          return true;
        } catch (error) {
          console.error('Error creating sample config:', error);
          return false;
        }
      }
    });

    return cypressConfig;
  };
}
