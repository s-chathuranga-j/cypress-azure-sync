/**
 * Utility to generate mapping between test titles and Azure Test Plan IDs
 */
const fs = require('fs');
const path = require('path');

/**
 * Generate mapping document between test titles and Azure Test Plan IDs
 * @param {Array<Object>} testCases - Array of test cases with IDs
 * @param {string} outputPath - Path to output file
 * @returns {Promise<void>}
 */
async function generateMappingDocument(testCases, outputPath) {
  try {
    // Create mapping object
    const mapping = testCases.map(testCase => ({
      title: testCase.title,
      id: testCase.id,
      tags: testCase.tags.join(', '),
      areaPath: testCase.areaPath || '',
      testPlanId: testCase.testPlanId || '',
      testSuiteId: testCase.testSuiteId || ''
    }));

    // Generate CSV content
    let csvContent = 'Test Case ID,Test Title,Tags,Area Path,Test Plan ID,Test Suite ID\n';
    mapping.forEach(item => {
      csvContent += `${item.id},"${item.title}","${item.tags}","${item.areaPath}",${item.testPlanId},${item.testSuiteId}\n`;
    });

    // Generate JSON content
    const jsonContent = JSON.stringify(mapping, null, 2);

    // Write CSV file
    const csvPath = outputPath.endsWith('.csv') ? outputPath : `${outputPath}.csv`;
    fs.writeFileSync(csvPath, csvContent, 'utf8');
    console.log(`CSV mapping document created at: ${csvPath}`);

    // Write JSON file
    const jsonPath = outputPath.endsWith('.json') ? outputPath : `${path.parse(outputPath).dir}/${path.parse(outputPath).name}.json`;
    fs.writeFileSync(jsonPath, jsonContent, 'utf8');
    console.log(`JSON mapping document created at: ${jsonPath}`);

    return {
      csvPath,
      jsonPath
    };
  } catch (error) {
    console.error('Error generating mapping document:', error);
    throw error;
  }
}

module.exports = {
  generateMappingDocument
};
