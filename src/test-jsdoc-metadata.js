/**
 * Test script to verify the fix for JSDoc metadata
 */
const fs = require('fs');
const path = require('path');
const { extractTestCases } = require('../dist/cypressParser');

// Create a temporary test file with JSDoc metadata
const testDir = path.join(__dirname, '../temp-test');
const testFilePath = path.join(testDir, 'jsdoc-metadata.cy.js');

// Create test directory if it doesn't exist
if (!fs.existsSync(testDir)) {
  fs.mkdirSync(testDir, { recursive: true });
}

// Test file content with JSDoc metadata
const testFileContent = `/**
 * TestPlanId = 12345
 * TestSuiteId = 67890
 * AreaPath = 'MyProject\\MyArea'
 */

describe('JSDoc Metadata Test', () => {
  it('Test with JSDoc metadata', { tags: ['tag1', 'tag2'] }, () => {
    cy.log('This is a test with JSDoc metadata');
    expect(true).to.be.true;
  });
});`;

// Write the test file
fs.writeFileSync(testFilePath, testFileContent);
console.log(`Created test file at: ${testFilePath}`);

// Run the extractTestCases function
async function runTest() {
  try {
    console.log('Running test for JSDoc metadata...');

    // Print the test file content for debugging
    console.log('\nTest file content:');
    console.log(testFileContent);

    // Manually test regex patterns
    console.log('\nTesting regex patterns directly:');
    const content = testFileContent;

    // Test TestPlanId regex
    const testPlanRegex = /\/\*\*[\s\*]*TestPlanId\s*=\s*(\d+)/;
    const testPlanMatch = content.match(testPlanRegex);
    console.log('TestPlanId regex match:', testPlanMatch ? testPlanMatch[1] : 'null');

    // Test TestSuiteId regex with improved pattern for multiline JSDoc
    const testSuiteRegex = /\/\*\*[\s\S]*?\*\s*TestSuiteId\s*=\s*(\d+)/;
    const testSuiteMatch = content.match(testSuiteRegex);
    console.log('TestSuiteId regex match:', testSuiteMatch ? testSuiteMatch[1] : 'null');

    // Test AreaPath regex with improved pattern for multiline JSDoc
    const areaPathRegex = /\/\*\*[\s\S]*?\*\s*AreaPath\s*=\s*(?:'([^']+)'|"([^"]+)"|([^\s]+))/;
    const areaPathMatch = content.match(areaPathRegex);
    console.log('AreaPath regex match:', areaPathMatch ? 
      (areaPathMatch[1] || areaPathMatch[2] || areaPathMatch[3]) : 'null');

    const testCases = await extractTestCases(testFilePath);

    console.log('\nExtracted test cases:');
    console.log(JSON.stringify(testCases, null, 2));

    // Verify that the metadata was extracted correctly
    if (testCases.length > 0) {
      const testCase = testCases[0];
      console.log('\nVerifying metadata:');
      console.log(`TestPlanId: ${testCase.testPlanId === '12345' ? 'PASS' : 'FAIL'} (${testCase.testPlanId})`);
      console.log(`TestSuiteId: ${testCase.testSuiteId === '67890' ? 'PASS' : 'FAIL'} (${testCase.testSuiteId})`);
      console.log(`AreaPath: ${testCase.areaPath === 'MyProject\\MyArea' ? 'PASS' : 'FAIL'} (${testCase.areaPath})`);
    } else {
      console.log('\nNo test cases extracted!');
    }

    // Clean up
    fs.unlinkSync(testFilePath);
    fs.rmdirSync(testDir);
    console.log('\nCleaned up test files');

    console.log('\nTest completed!');
  } catch (error) {
    console.error('Error running test:', error);

    // Clean up if there was an error
    if (fs.existsSync(testFilePath)) {
      fs.unlinkSync(testFilePath);
      if (fs.existsSync(testDir)) {
        fs.rmdirSync(testDir);
      }
      console.log('Cleaned up test files due to error');
    }
  }
}

// Run the test
runTest();
