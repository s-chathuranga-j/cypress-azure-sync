/**
 * Client for interacting with Azure DevOps REST API
 */
import axios, { AxiosInstance } from 'axios';

interface AzureClientConfig {
  organization: string;
  project: string;
  token: string;
  apiVersion?: string;
  automationStateField?: string;
}

interface TestCase {
  title: string;
  tags: string[];
  areaPath?: string;
  filePath?: string;
  testPlanId?: string;
  testSuiteId?: string;
}

interface CreatedTestCase {
  id: string;
  title: string;
  tags: string[];
  areaPath?: string;
  testPlanId: string | null;
  testSuiteId: string | null;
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
          tags: testCase.tags,
          areaPath: testCase.areaPath,
          testPlanId,
          testSuiteId
        };
      } catch (suiteError) {
        console.error('Error adding test case to suite:', (suiteError as any).response?.data || (suiteError as Error).message);
        // Don't throw the error, just continue and return the created test case
        return {
          id: workItemId,
          title: testCase.title,
          tags: testCase.tags,
          areaPath: testCase.areaPath,
          testPlanId: null,  // Don't include test plan ID if there was an error
          testSuiteId: null  // Don't include test suite ID if there was an error
        };
      }
    } catch (error) {
      console.error('Error creating test case:', (error as any).response?.data || (error as Error).message);

      // If we have a work item ID, return the partial test case
      if (workItemId) {
        return {
          id: workItemId,
          title: testCase.title,
          tags: testCase.tags,
          areaPath: testCase.areaPath,
          testPlanId: null,
          testSuiteId: null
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
   * @returns Array of created test cases
   */
  async createTestCases(testCases: TestCase[], testPlanId: string, testSuiteId: string): Promise<CreatedTestCase[]> {
    const createdTestCases: CreatedTestCase[] = [];

    for (const testCase of testCases) {
      try {
        const createdTestCase = await this.createTestCase(testCase, testPlanId, testSuiteId);
        createdTestCases.push(createdTestCase);
      } catch (error) {
        console.error(`Failed to create test case "${testCase.title}":`, (error as Error).message);
      }
    }

    return createdTestCases;
  }
}

export default AzureClient;
