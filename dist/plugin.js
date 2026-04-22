"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initAzureSync = initAzureSync;
const index_1 = require("./index");
const config_1 = require("./config");
/**
 * Initialize the Cypress Azure Sync plugin
 * @param config - Azure DevOps configuration or path to config file
 * @returns Cypress plugin function
 */
function initAzureSync(config) {
    return (on, cypressConfig) => {
        // Load configuration
        let pluginConfig;
        if (typeof config === 'string') {
            // If config is a string, treat it as a path to a config file
            pluginConfig = (0, config_1.loadConfig)(config);
        }
        else if (config) {
            // If config is an object, use it directly
            pluginConfig = config;
        }
        else {
            // If no config is provided, load from default location
            pluginConfig = (0, config_1.loadConfig)();
        }
        // Register tasks
        on('task', {
            // Sync tests with Azure Test Plans
            syncWithAzure: async (options = {}) => {
                var _a, _b;
                // Merge config with Cypress config and options
                const mergedConfig = {
                    ...pluginConfig,
                    cypress: {
                        specPattern: options.specPattern ||
                            ((_a = pluginConfig.cypress) === null || _a === void 0 ? void 0 : _a.specPattern) ||
                            ((_b = cypressConfig.env) === null || _b === void 0 ? void 0 : _b.CYPRESS_SPEC_PATTERN) ||
                            cypressConfig.specPattern,
                        ...pluginConfig.cypress
                    }
                };
                try {
                    await (0, index_1.syncCypressWithAzureTestPlans)(mergedConfig);
                    return true;
                }
                catch (error) {
                    console.error('Error syncing with Azure:', error);
                    return false;
                }
            },
            // Create a sample configuration file
            createAzureSyncConfig: async (outputPath = 'cypress-azure-sync.config.js') => {
                try {
                    (0, config_1.createSampleConfig)(outputPath);
                    return true;
                }
                catch (error) {
                    console.error('Error creating sample config:', error);
                    return false;
                }
            }
        });
        return cypressConfig;
    };
}
//# sourceMappingURL=plugin.js.map