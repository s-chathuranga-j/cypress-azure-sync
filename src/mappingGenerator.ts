/**
 * Utility to generate mapping between test titles and Azure Test Plan IDs
 */
import * as fs from 'fs';
import * as path from 'path';
import { TestCase } from './cypressParser';

/**
 * Mapping item for a test case
 */
interface MappingItem {
  title: string;
  id: string;
  tags: string;
  areaPath: string;
  testPlanId: string;
  testSuiteId: string;
}

/**
 * Result of generating mapping documents
 */
interface MappingResult {
  csvPath: string;
  jsonPath: string;
}

/**
 * Generate mapping document between test titles and Azure Test Plan IDs
 * @param testCases - Array of test cases with IDs
 * @param outputPath - Path to output file
 * @returns Promise resolving to mapping result
 */
export async function generateMappingDocument(
  testCases: any[],
  outputPath: string
): Promise<MappingResult> {
  try {
    // Create mapping object
    const mapping: MappingItem[] = testCases.map(testCase => ({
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
    const jsonPath = outputPath.endsWith('.json') 
      ? outputPath 
      : `${path.parse(outputPath).dir}/${path.parse(outputPath).name}.json`;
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

export default {
  generateMappingDocument
};