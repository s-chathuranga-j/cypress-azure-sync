/**
 * Client for interacting with Azure DevOps REST API
 */
const axios = require('axios');

class AzureClient {
  /**
   * Initialize Azure DevOps client
   * @param {Object} config - Configuration object
   * @param {string} config.organization - Azure DevOps organization name
   * @param {string} config.project - Azure DevOps project name
   * @param {string} config.token - Personal access token
   * @param {string} config.apiVersion - API version
   */
  constructor(config) {
    this.organization = config.organization;
    this.project = config.project;
    this.token = config.token;
    this.apiVersion = config.apiVersion || '7.0';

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
   * @param {Object} testCase - Test case object
   * @param {string} testCase.title - Test case title
   * @param {Array<string>} testCase.tags - Test case tags
   * @param {string} [testCase.areaPath] - Area path for the test case
   * @param {number} testPlanId - Test plan ID
   * @param {number} testSuiteId - Test suite ID
   * @returns {Promise<Object>} - Created test case
   */
  async createTestCase(testCase, testPlanId, testSuiteId) {
    let workItemId = null;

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
          path: '/fields/Custom.AutomationState',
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
        console.error('Error adding test case to suite:', suiteError.response?.data || suiteError.message);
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
      console.error('Error creating test case:', error.response?.data || error.message);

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
   * @param {Array<Object>} testCases - Array of test case objects
   * @param {number} testPlanId - Test plan ID
   * @param {number} testSuiteId - Test suite ID
   * @returns {Promise<Object>} - Object containing arrays of created and skipped test cases
   */
  async createTestCases(testCases, testPlanId, testSuiteId) {
    const createdTestCases = [];
    const skippedTestCases = [];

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
        // Add original title and file path to the created test case
        createdTestCase.originalTitle = testCase.originalTitle;
        createdTestCase.filePath = testCase.filePath;
        createdTestCases.push(createdTestCase);
      } catch (error) {
        console.error(`Failed to create test case "${testCase.title}":`, error.message);
      }
    }

    return {
      created: createdTestCases,
      skipped: skippedTestCases
    };
  }
}

module.exports = AzureClient;
