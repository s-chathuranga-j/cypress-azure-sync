"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadConfig = loadConfig;
exports.createSampleConfig = createSampleConfig;
/**
 * Configuration utilities for cypress-azure-sync
 */
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
/**
 * Default configuration file name
 */
const DEFAULT_CONFIG_FILE = 'cypress-azure-sync.config.js';
/**
 * Load configuration from file
 * @param configPath - Path to configuration file
 * @returns Configuration object
 */
function loadConfig(configPath) {
    // Default configuration
    const defaultConfig = {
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
    }
    catch (error) {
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
function mergeConfigs(defaultConfig, userConfig) {
    // Deep merge of configurations
    const mergedConfig = {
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
function createSampleConfig(outputPath = DEFAULT_CONFIG_FILE) {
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
exports.default = {
    loadConfig,
    createSampleConfig
};
//# sourceMappingURL=config.js.map