/**
 * Test script to verify the Cypress parser
 */
// No need for dotenv for this simple test
const { extractTestCases } = require('./cypressParser');

async function testParser() {
  try {
    console.log('Testing Cypress parser...');

    // Extract test cases from the example spec file
    const testCases = await extractTestCases('cypress/e2e/example.spec.js');

    // Log the extracted test cases
    console.log('Extracted test cases:');
    testCases.forEach((testCase, index) => {
      console.log(`\nTest Case #${index + 1}:`);
      console.log(`Title: ${testCase.title}`);
      console.log(`Tags: ${testCase.tags.join(', ')}`);
      console.log(`File: ${testCase.filePath}`);
    });

    console.log('\nTest completed successfully!');
  } catch (error) {
    console.error('Error testing parser:', error);
  }
}

// Run the test
testParser();
