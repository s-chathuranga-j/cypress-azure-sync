/**
 * Utility to parse Cypress spec files and extract test titles and tags
 */
import * as fs from 'fs';
import * as path from 'path';
import { glob } from 'glob';

/**
 * Metadata extracted from spec file comments
 */
interface SpecFileMetadata {
  testPlanId: string | null;
  testSuiteId: string | null;
  areaPath: string | null;
}

/**
 * Test case extracted from spec file
 */
export interface TestCase {
  title: string;
  tags: string[];
  filePath?: string;
  testPlanId?: string | null;
  testSuiteId?: string | null;
  areaPath?: string | null;
}

/**
 * Extract metadata from spec file comments
 * @param content - File content
 * @returns Object containing TestPlanId, TestSuiteId, and AreaPath
 */
function extractMetadataFromComments(content: string): SpecFileMetadata {
  const metadata: SpecFileMetadata = {
    testPlanId: null,
    testSuiteId: null,
    areaPath: null
  };

  // Extract TestPlanId
  const testPlanMatch = content.match(/\/\/\s*TestPlanId\s*=\s*(\d+)/);
  if (testPlanMatch && testPlanMatch[1]) {
    metadata.testPlanId = testPlanMatch[1];
  }

  // Extract TestSuiteId
  const testSuiteMatch = content.match(/\/\/\s*TestSuiteId\s*=\s*(\d+)/);
  if (testSuiteMatch && testSuiteMatch[1]) {
    metadata.testSuiteId = testSuiteMatch[1];
  }

  // Extract AreaPath - handles both quoted and unquoted formats
  const areaPathMatch = content.match(/\/\/\s*AreaPath\s*=\s*(?:'([^']+)'|"([^"]+)"|([^\s]+))/);
  if (areaPathMatch) {
    // Use the first non-undefined capture group
    metadata.areaPath = areaPathMatch[1] || areaPathMatch[2] || areaPathMatch[3];
  }

  return metadata;
}

/**
 * Extract test cases from Cypress spec files
 * @param pattern - Glob pattern to find spec files
 * @returns Array of test cases with titles, tags, and metadata
 */
export async function extractTestCases(pattern: string): Promise<TestCase[]> {
  try {
    // Find all spec files matching the pattern
    const files = await glob(pattern);
    console.log(`Found ${files.length} spec files`);

    const allTestCases: TestCase[] = [];

    // Process each file
    for (const file of files) {
      console.log(`Processing file: ${file}`);

      // Read file content
      const content = fs.readFileSync(file, 'utf8');

      // Extract metadata from comments
      const metadata = extractMetadataFromComments(content);
      console.log(`Extracted metadata from ${file}:`, metadata);

      // Extract test cases using regex
      const testCases = extractTestCasesFromContent(content);

      // Add file path and metadata to each test case
      testCases.forEach(testCase => {
        testCase.filePath = file;
        testCase.testPlanId = metadata.testPlanId;
        testCase.testSuiteId = metadata.testSuiteId;
        testCase.areaPath = metadata.areaPath;
      });

      allTestCases.push(...testCases);
    }

    console.log(`Extracted ${allTestCases.length} test cases`);
    return allTestCases;
  } catch (error) {
    console.error('Error extracting test cases:', error);
    throw error;
  }
}

/**
 * Extract test cases from file content using regex
 * @param content - File content
 * @returns Array of test cases with titles and tags
 */
function extractTestCasesFromContent(content: string): TestCase[] {
  const testCases: TestCase[] = [];

  // Regular expression to match it() blocks with tags
  // This regex looks for patterns like:
  // 1. it('title', { tags: ['tag1', 'tag2'] }, () => {
  // 2. it('title', { tags: '@tag1, @tag2' }, () => {

  // First, try to match array format: { tags: ['tag1', 'tag2'] }
  const arrayRegex = /it\s*\(\s*['"](.+?)['"]\s*,\s*\{\s*tags\s*:\s*\[(.*?)\]\s*\}\s*,/g;

  // Second, try to match string format: { tags: '@tag1, @tag2' }
  const stringRegex = /it\s*\(\s*['"](.+?)['"]\s*,\s*\{\s*tags\s*:\s*['"](.+?)['"].*?\}\s*,/g;

  // Process matches from array format
  let match: RegExpExecArray | null;
  while ((match = arrayRegex.exec(content)) !== null) {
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
  while ((match = stringRegex.exec(content)) !== null) {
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

  return testCases;
}

export default {
  extractTestCases
};