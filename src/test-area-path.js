/**
 * Test script to verify area path extraction
 */
const fs = require('fs');
const path = require('path');
const { extractMetadataFromComments } = require('./cypressParser.js');

// Path to the test file
const testFilePath = path.join(__dirname, '../cypress/e2e/test-area-path.cy.js');

// Read the test file
const content = fs.readFileSync(testFilePath, 'utf8');

// Log the file content for debugging
console.log('File content:');
console.log(content);

// Extract metadata from the file
const metadata = extractMetadataFromComments(content);

// Log all extracted metadata
console.log('Extracted metadata:', metadata);

// Log the extracted area path
console.log('Extracted area path:', metadata.areaPath);

// Check if the area path was extracted correctly
if (metadata.areaPath === 'Team Sports Application\\Baseball Contextual Services\\Cache Service') {
  console.log('SUCCESS: Area path extracted correctly!');
} else {
  console.error('ERROR: Area path not extracted correctly!');
  console.error('Expected: Team Sports Application\\Baseball Contextual Services\\Cache Service');
  console.error('Actual:', metadata.areaPath);
}
