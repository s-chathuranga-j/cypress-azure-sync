/**
 * Client for interacting with Azure DevOps REST API
 */
import axios, { AxiosInstance } from 'axios';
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

class AzureClient {
  private organization: string;
  private project: string;
  private token: string;
  private apiVersion: string;
  private automationStateField: string;
  private baseUrl: string;
  private client: AxiosInstance;

  /**
   * Initialize Azure DevOps client
   * @param config - Configuration object
   */
  constructor(config: AzureClientConfig) {
    this.organization = config.organization;
    this.project = config.project;
    this.token = config.token;
    this.apiVersion = config.apiVersion || '7.0';
    this.automationStateField = config.automationStateField || 'Custom.AutomationState';

    // Create base URL for Azure DevOps API
    this.baseUrl = `https://dev.azure.com/${this.organization}/${this.project}`;

    // Create axios instance with authentication
    this.client = axios.create({
      baseURL: this.baseUrl,
      headers: {
        'Authorization': `Basic ${Buffer.from(`:${this.token}`).toString('base64')}`
      }
    });
  }

  /**
   * Create a test case in Azure Test Plans
   * @param testCase - Test case object
   * @param testPlanId - Test plan ID
   * @param testSuiteId - Test suite ID
   * @returns Created test case
   */
  async createTestCase(testCase: TestCase, testPlanId: string, testSuiteId: string): Promise<CreatedTestCase> {
    let workItemId: string | null = null;

    try {
      // Prepare fields for the work item
      const fields = [
        {
          op: 'add',
          path: '/fields/System.Title',
          value: testCase.title
        },
        {
          op: 'add',
          path: '/fields/System.Tags',
          value: testCase.tags.join('; ')
        },
        {
          op: 'add',
          path: '/fields/Microsoft.VSTS.TCM.Steps',
          value: '<steps><step id="1" type="ActionStep"><parameterizedString isformatted="true">Execute Cypress test</parameterizedString><parameterizedString isformatted="true">Test should pass</parameterizedString></step></steps>'
        },
        {
          op: 'add',
          path: `/fields/${this.automationStateField}`,
          value: 'Automated'
        }
      ];

      // Add area path if provided
      if (testCase.areaPath) {
        fields.push({
          op: 'add',
          path: '/fields/System.AreaPath',
          value: testCase.areaPath
        });
        console.log(`Setting Area Path for test case "${testCase.title}": ${testCase.areaPath}`);
      }

      // First, create a work item of type "Test Case"
      const workItemResponse = await this.client.post(
        `/_apis/wit/workitems/$Test%20Case?api-version=${this.apiVersion}`,
        fields,
        {
          headers: {
            'Content-Type': 'application/json-patch+json'
          }
        }
      );

      workItemId = workItemResponse.data.id;
      console.log(`Created test case work item: ${workItemId}`);

      try {
        // Then, add the test case to the test suite
        const testCaseResponse = await this.client.post(
          `/_apis/test/plans/${testPlanId}/suites/${testSuiteId}/testcases/${workItemId}?api-version=${this.apiVersion}`,
          {},
          {
            headers: {
              'Content-Type': 'application/json'
            }
          }
        );

        console.log(`Added test case to suite: ${testCaseResponse.data.id}`);

        // Return the created test case with its ID and metadata
        return {
          id: workItemId,
          title: testCase.title,
          originalTitle: testCase.originalTitle,
          tags: testCase.tags,
          areaPath: testCase.areaPath,
          testPlanId,
          testSuiteId,
          filePath: testCase.filePath
        };
      } catch (suiteError) {
        console.error('Error adding test case to suite:', (suiteError as any).response?.data || (suiteError as Error).message);
        // Don't throw the error, just continue and return the created test case
        return {
          id: workItemId,
          title: testCase.title,
          originalTitle: testCase.originalTitle,
          tags: testCase.tags,
          areaPath: testCase.areaPath,
          testPlanId: null,  // Don't include test plan ID if there was an error
          testSuiteId: null,  // Don't include test suite ID if there was an error
          filePath: testCase.filePath
        };
      }
    } catch (error) {
      console.error('Error creating test case:', (error as any).response?.data || (error as Error).message);

      // If we have a work item ID, return the partial test case
      if (workItemId) {
        return {
          id: workItemId,
          title: testCase.title,
          originalTitle: testCase.originalTitle,
          tags: testCase.tags,
          areaPath: testCase.areaPath,
          testPlanId: null,
          testSuiteId: null,
          filePath: testCase.filePath
        };
      }

      throw error;
    }
  }

  /**
   * Create multiple test cases in Azure Test Plans
   * @param testCases - Array of test case objects
   * @param testPlanId - Test plan ID
   * @param testSuiteId - Test suite ID
   * @returns Object containing arrays of created and skipped test cases
   */
  async createTestCases(testCases: TestCase[], testPlanId: string, testSuiteId: string): Promise<TestCaseResult> {
    const createdTestCases: CreatedTestCase[] = [];
    const skippedTestCases: CreatedTestCase[] = [];

    for (const testCase of testCases) {
      // Skip test cases that already have a test case ID
      if (testCase.testCaseId) {
        console.log(`Skipping test case "${testCase.title}" - already has test case ID ${testCase.testCaseId}`);
        skippedTestCases.push({
          id: testCase.testCaseId,
          title: testCase.title,
          originalTitle: testCase.originalTitle,
          tags: testCase.tags,
          areaPath: testCase.areaPath,
          testPlanId,
          testSuiteId,
          filePath: testCase.filePath
        });
        continue;
      }

      try {
        const createdTestCase = await this.createTestCase(testCase, testPlanId, testSuiteId);
        createdTestCases.push(createdTestCase);
      } catch (error) {
        console.error(`Failed to create test case "${testCase.title}":`, (error as Error).message);
      }
    }

    return {
      created: createdTestCases,
      skipped: skippedTestCases
    };
  }
}

export default AzureClient;
