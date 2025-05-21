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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initAzureSync = void 0;
exports.syncCypressWithAzureTestPlans = syncCypressWithAzureTestPlans;
/**
 * Main module to sync Cypress tests with Azure Test Plans
 */
const path = __importStar(require("path"));
const dotenv = __importStar(require("dotenv"));
const cypressParser = __importStar(require("./cypressParser"));
const azureClient_1 = __importDefault(require("./azureClient"));
const mappingGenerator_1 = require("./mappingGenerator");
const specUpdater_1 = require("./specUpdater");
const plugin_1 = require("./plugin");
Object.defineProperty(exports, "initAzureSync", { enumerable: true, get: function () { return plugin_1.initAzureSync; } });
// Load environment variables
dotenv.config();
const config = {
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
async function syncCypressWithAzureTestPlans(customConfig) {
    var _a, _b;
    try {
        console.log('Starting Cypress to Azure Test Plans sync...');
        // Use custom config if provided, otherwise use default config
        const effectiveConfig = customConfig || config;
        // Validate configuration
        validateConfig(effectiveConfig);
        // Extract test cases from Cypress spec files
        console.log(`Extracting test cases from Cypress spec files: ${effectiveConfig.cypress.specPattern}`);
        const testCaseTitleFormats = ((_a = effectiveConfig.cypress) === null || _a === void 0 ? void 0 : _a.testCaseTitleFormats) || [];
        const testCases = await cypressParser.extractTestCases(effectiveConfig.cypress.specPattern || '', testCaseTitleFormats);
        if (testCases.length === 0) {
            console.log('No test cases found. Exiting.');
            return;
        }
        console.log(`Found ${testCases.length} test cases.`);
        // Initialize Azure DevOps client
        const azureClient = new azureClient_1.default({
            organization: effectiveConfig.azure.organization || '',
            project: effectiveConfig.azure.project || '',
            token: effectiveConfig.azure.token || '',
            apiVersion: effectiveConfig.azure.apiVersion,
            automationStateField: effectiveConfig.azure.automationStateField
        });
        const testCaseGroups = {};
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
        let allCreatedTestCases = [];
        let allSkippedTestCases = [];
        for (const key in testCaseGroups) {
            const group = testCaseGroups[key];
            console.log(`Processing ${group.testCases.length} test cases for Test Plan ${group.testPlanId}, Test Suite ${group.testSuiteId}...`);
            const result = await azureClient.createTestCases(group.testCases, group.testPlanId, group.testSuiteId);
            allCreatedTestCases = allCreatedTestCases.concat(result.created);
            allSkippedTestCases = allSkippedTestCases.concat(result.skipped);
        }
        console.log(`Created ${allCreatedTestCases.length} test cases in Azure Test Plans.`);
        console.log(`Skipped ${allSkippedTestCases.length} test cases that already had test case IDs.`);
        // Update spec files with test case IDs
        if (allCreatedTestCases.length > 0) {
            console.log('Updating spec files with test case IDs...');
            const testCaseTitleFormatsForUpdate = (_b = effectiveConfig.cypress) === null || _b === void 0 ? void 0 : _b.testCaseTitleFormats; // Can be undefined
            const updatedCount = await (0, specUpdater_1.updateSpecFiles)(allCreatedTestCases, testCaseTitleFormatsForUpdate);
            console.log(`Updated ${updatedCount} test cases in spec files.`);
        }
        // Combine created and skipped test cases for mapping document
        const allTestCases = [...allCreatedTestCases, ...allSkippedTestCases];
        // Generate mapping document
        console.log('Generating mapping document...');
        const mappingResult = await (0, mappingGenerator_1.generateMappingDocument)(allTestCases, effectiveConfig.output.mappingPath);
        console.log('Sync completed successfully!');
        console.log(`Mapping documents created at:
- CSV: ${mappingResult.csvPath}
- JSON: ${mappingResult.jsonPath}`);
    }
    catch (error) {
        console.error('Error syncing Cypress with Azure Test Plans:', error);
        process.exit(1);
    }
}
/**
 * Validate configuration
 * @param config - Configuration object
 */
function validateConfig(config) {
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
exports.default = {
    syncCypressWithAzureTestPlans,
    initAzureSync: plugin_1.initAzureSync
};
//# sourceMappingURL=index.js.map