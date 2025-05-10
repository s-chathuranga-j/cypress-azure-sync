/**
 * Simple test script to verify the regex patterns for extracting test cases
 */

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

// Test the regex patterns
function testRegexPatterns() {
  try {
    console.log('Testing regex patterns for extracting test cases...');
    
    const testCases = [];
    
    // First, try to match array format: { tags: ['tag1', 'tag2'] }
    const arrayRegex = /it\s*\(\s*['"](.+?)['"]\s*,\s*\{\s*tags\s*:\s*\[(.*?)\]\s*\}\s*,/g;
    
    // Second, try to match string format: { tags: '@tag1, @tag2' }
    const stringRegex = /it\s*\(\s*['"](.+?)['"]\s*,\s*\{\s*tags\s*:\s*['"](.+?)['"].*?\}\s*,/g;
    
    // Process matches from array format
    let match;
    while ((match = arrayRegex.exec(sampleContent)) !== null) {
      const title = match[1];
      const tagsString = match[2];
      
      // Parse tags from string
      const tags = tagsString
        .split(',')
        .map(tag => tag.trim().replace(/['"]/g, ''))
        .filter(tag => tag);
      
      testCases.push({
        title,
        tags
      });
    }
    
    // Process matches from string format
    while ((match = stringRegex.exec(sampleContent)) !== null) {
      const title = match[1];
      const tagsString = match[2];
      
      // Parse tags from string
      const tags = tagsString
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag);
      
      testCases.push({
        title,
        tags
      });
    }
    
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
testRegexPatterns();