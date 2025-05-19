import { TestCase } from './cypressParser';
interface AzureClientConfig {
    organization: string;
    project: string;
    token: string;
    apiVersion?: string;
    automationStateField?: string;
}
interface CreatedTestCase {
    id: string | null;
    title: string;
    originalTitle?: string;
    tags: string[];
    areaPath?: string | null;
    testPlanId: string | null;
    testSuiteId: string | null;
    filePath?: string;
}
interface TestCaseResult {
    created: CreatedTestCase[];
    skipped: CreatedTestCase[];
}
declare class AzureClient {
    private organization;
    private project;
    private token;
    private apiVersion;
    private automationStateField;
    private baseUrl;
    private client;
    /**
     * Initialize Azure DevOps client
     * @param config - Configuration object
     */
    constructor(config: AzureClientConfig);
    /**
     * Create a test case in Azure Test Plans
     * @param testCase - Test case object
     * @param testPlanId - Test plan ID
     * @param testSuiteId - Test suite ID
     * @returns Created test case
     */
    createTestCase(testCase: TestCase, testPlanId: string, testSuiteId: string): Promise<CreatedTestCase>;
    /**
     * Create multiple test cases in Azure Test Plans
     * @param testCases - Array of test case objects
     * @param testPlanId - Test plan ID
     * @param testSuiteId - Test suite ID
     * @returns Object containing arrays of created and skipped test cases
     */
    createTestCases(testCases: TestCase[], testPlanId: string, testSuiteId: string): Promise<TestCaseResult>;
}
export default AzureClient;
