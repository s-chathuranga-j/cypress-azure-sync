/**
 * Test script to verify the fix for duplicate test names
 */
const fs = require('fs');
const path = require('path');
const { updateSpecFile } = require('../dist/specUpdater');

// Path to the test file
const testFilePath = path.join(__dirname, '../cypress/e2e/duplicate-tests.cy.js');

// Simulate test cases with IDs
const testCases = [
  {
    originalTitle: 'Duplicate test name',
    title: 'Duplicate test name',
    id: '12345',
    tags: ['tag1', 'tag2'],
    filePath: testFilePath
  },
  {
    originalTitle: 'Duplicate test name',
    title: 'Duplicate test name',
    id: '67890',
    tags: ['tag3', 'tag4'],
    filePath: testFilePath
  },
  {
    originalTitle: 'Duplicate test name',
    title: 'Duplicate test name',
    id: '13579',
    tags: ['tag5', 'tag6'],
    filePath: testFilePath
  },
  {
    originalTitle: 'Unique test name',
    title: 'Unique test name',
    id: '24680',
    tags: ['tag7', 'tag8'],
    filePath: testFilePath
  }
];

// Make a backup of the original file
const backupFilePath = `${testFilePath}.backup`;
fs.copyFileSync(testFilePath, backupFilePath);
console.log(`Created backup of test file at: ${backupFilePath}`);

// Run the updateSpecFile function
async function runTest() {
  try {
    console.log('Running test for duplicate test names...');
    const updatedCount = await updateSpecFile(testFilePath, testCases);
    console.log(`Updated ${updatedCount} test cases`);
    
    // Read the updated file
    const updatedContent = fs.readFileSync(testFilePath, 'utf8');
    console.log('\nUpdated file content:');
    console.log(updatedContent);
    
    // Restore the backup
    fs.copyFileSync(backupFilePath, testFilePath);
    console.log('\nRestored original test file');
    
    // Clean up
    fs.unlinkSync(backupFilePath);
    console.log('Removed backup file');
    
    console.log('\nTest completed successfully!');
  } catch (error) {
    console.error('Error running test:', error);
    
    // Restore the backup if there was an error
    if (fs.existsSync(backupFilePath)) {
      fs.copyFileSync(backupFilePath, testFilePath);
      console.log('Restored original test file due to error');
      fs.unlinkSync(backupFilePath);
      console.log('Removed backup file');
    }
  }
}

// Run the test
runTest();