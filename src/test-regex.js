/**
 * Test script to verify the regex patterns for extracting test cases
 */
const fs = require('fs');
const path = require('path');

// Import the function directly from the file
const cypressParserContent = fs.readFileSync(path.join(__dirname, 'cypressParser.js'), 'utf8');
// Extract the function definition using regex
const extractTestCasesFromContentFn = cypressParserContent.match(/function extractTestCasesFromContent\(content\) \{[\s\S]+?return testCases;\n\}/)[0];

// Create a function from the extracted code
const extractTestCasesFromContent = new Function('content', extractTestCasesFromContentFn.replace('function extractTestCasesFromContent(content) {', '').replace(/return testCases;\n\}$/, 'return testCases;'));

// Sample test content with both tag formats
const sampleContent = `
describe('Example Test Suite', () => {
  it('should login successfully', { tags: ['login', 'smoke'] }, () => {
    // Test implementation
  });

  it('should display user profile correctly', { tags: ['profile', 'regression'] }, () => {
    // Test implementation
  });
});

describe('API Tests', () => {
  it('Validate get all CSV recipients response schema', { tags: '@csvrecipients, @api' }, () => {
    // Test implementation
  });
});
`;

// Test the function
function testRegex() {
  try {
    console.log('Testing regex patterns for extracting test cases...');
    
    // Create a context for the function to run in
    const context = {
      testCases: [],
      console: console
    };
    
    // Extract test cases from the sample content
    const testCases = extractTestCasesFromContent.call(context, sampleContent);
    
    // Log the extracted test cases
    console.log('Extracted test cases:');
    testCases.forEach((testCase, index) => {
      console.log(`\nTest Case #${index + 1}:`);
      console.log(`Title: ${testCase.title}`);
      console.log(`Tags: ${testCase.tags.join(', ')}`);
    });
    
    console.log('\nTest completed successfully!');
  } catch (error) {
    console.error('Error testing regex:', error);
  }
}

// Run the test
testRegex();