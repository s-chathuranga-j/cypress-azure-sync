import { initAzureSync } from './plugin';
/**
 * Main function to sync Cypress tests with Azure Test Plans
 * @param customConfig - Optional custom configuration
 */
export declare function syncCypressWithAzureTestPlans(customConfig?: any): Promise<void>;
export { initAzureSync };
declare const _default: {
    syncCypressWithAzureTestPlans: typeof syncCypressWithAzureTestPlans;
    initAzureSync: typeof initAzureSync;
};
export default _default;
