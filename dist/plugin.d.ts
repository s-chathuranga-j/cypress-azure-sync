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
export declare function initAzureSync(config?: AzureSyncConfig | string): (on: any, cypressConfig: any) => any;
