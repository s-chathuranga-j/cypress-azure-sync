/**
 * Utility to parse Cypress spec files and extract test titles and tags
 */
import * as fs from 'fs';
import * as path from 'path';
import { glob } from 'glob';

export interface TestCase {
  title: string;
  originalTitle?: string;
  testCaseId?: string | null;
  tags: string[];
  filePath?: string;
  testPlanId?: string | null;
  testSuiteId?: string | null;
  areaPath?: string | null;
}

interface TitleParseResult {
  testCaseId: string | null;
  cleanTitle: string;
}

// Function to be sure it's the version I expect
function stringToRegex(regexString: string): RegExp | null {
  if (!regexString || typeof regexString !== 'string') {
    return null;
  }
  const regexParts = regexString.match(/^\/(.+)\/([gimyus]*)$/);
  if (regexParts) {
    try {
      return new RegExp(regexParts[1], regexParts[2]);
    } catch (e) {
      console.error(`Invalid regex: /${regexParts[1]}/${regexParts[2]}`, e);
      return null;
    }
  } else {
    try {
      return new RegExp(regexString);
    } catch (e) {
      console.error(`Invalid regex string: ${regexString}`, e);
      return null;
    }
  }
}

export function extractTestCaseIdFromTitle(title: string, testCaseTitleFormats?: string[] | null): TitleParseResult {
  if (testCaseTitleFormats && testCaseTitleFormats.length > 0) {
    for (const patternString of testCaseTitleFormats) {
      if (!patternString) { // Skip null or empty strings in the array
        continue;
      }
      const regex = stringToRegex(patternString);
      if (regex) {
        const match = title.match(regex);
        if (match && match[1] !== undefined && match[2] !== undefined) {
          return {
            testCaseId: match[1],
            cleanTitle: match[2]
          };
        }
      }
    }
  }
  return {
    testCaseId: null,
    cleanTitle: title
  };
}

interface SpecFileMetadata {
  testPlanId: string | null;
  testSuiteId: string | null;
  areaPath: string | null;
}

export function extractMetadataFromComments(content: string): SpecFileMetadata {
  const metadata: SpecFileMetadata = {
    testPlanId: null,
    testSuiteId: null,
    areaPath: null
  };
  const extractMetadata = (key: string, valuePattern: string): string | null => {
    const regularPattern = new RegExp(`\\/\\/\\s*${key}\\s*=\\s*${valuePattern}`);
    const regularMatch = content.match(regularPattern);
    if (regularMatch) return regularMatch[1];
    const jsdocFirstLinePattern = new RegExp(`\\/\\*\\*[\\s\\*]*${key}\\s*=\\s*${valuePattern}`);
    const jsdocFirstLineMatch = content.match(jsdocFirstLinePattern);
    if (jsdocFirstLineMatch) return jsdocFirstLineMatch[1];
    const jsdocSubsequentLinePattern = new RegExp(`\\/\\*\\*[\\s\\S]*?\\*\\s*${key}\\s*=\\s*${valuePattern}`);
    const jsdocSubsequentLineMatch = content.match(jsdocSubsequentLinePattern);
    if (jsdocSubsequentLineMatch) return jsdocSubsequentLineMatch[1];
    return null;
  };
  metadata.testPlanId = extractMetadata('TestPlanId', '(\\d+)');
  metadata.testSuiteId = extractMetadata('TestSuiteId', '(\\d+)');
  let areaPath: string | null = null;
  const jsdocAreaPathMatch = content.match(/\*\s*AreaPath\s*=\s*'([^']+)'/);
  if (jsdocAreaPathMatch && jsdocAreaPathMatch[1]) {
    areaPath = jsdocAreaPathMatch[1];
  } else {
    const areaPathValue = extractMetadata('AreaPath', `(?:'([^']+)'|"([^"]+)"|([^\\s]+))`);
    if (areaPathValue) {
      const areaPathMatch = areaPathValue.match(/(?:'([^']+)'|"([^"]+)"|([^\s]+))/);
      if (areaPathMatch) {
        areaPath = areaPathMatch[1] || areaPathMatch[2] || areaPathMatch[3];
      }
    }
  }
  if (areaPath) {
    if (areaPath.includes('\\\\')) {
      areaPath = areaPath.replace(/\\\\/g, '\\');
    }
    metadata.areaPath = areaPath;
  }
  return metadata;
}

export async function extractTestCases(pattern: string, testCaseTitleFormats: string[]): Promise<TestCase[]> {
  try {
    const files = await glob(pattern);
    console.log(`Found ${files.length} spec files`);
    const allTestCases: TestCase[] = [];
    for (const file of files) {
      console.log(`Processing file: ${file}`);
      const content = fs.readFileSync(file, 'utf8');
      const metadata = extractMetadataFromComments(content);
      console.log(`Extracted metadata from ${file}:`, metadata);
      const testCases = extractTestCasesFromContent(content, testCaseTitleFormats);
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

function extractTestCasesFromContent(content: string, testCaseTitleFormats: string[]): TestCase[] {
  const testCases: TestCase[] = [];
  const arrayRegex = /it\s*\(\s*['"](.+?)['"]\s*,\s*\{\s*tags\s*:\s*\[(.*?)\]\s*\}\s*,/g;
  const stringRegex = /it\s*\(\s*['"](.+?)['"]\s*,\s*\{\s*tags\s*:\s*['"](.+?)['"].*?\}\s*,/g;
  let match: RegExpExecArray | null;
  while ((match = arrayRegex.exec(content)) !== null) {
    const fullTitle = match[1];
    const tagsString = match[2];
    const { testCaseId, cleanTitle } = extractTestCaseIdFromTitle(fullTitle, testCaseTitleFormats);
    const tags = tagsString.split(',').map(tag => tag.trim().replace(/['"]/g, '')).filter(tag => tag);
    testCases.push({ title: cleanTitle, originalTitle: fullTitle, testCaseId, tags });
  }
  while ((match = stringRegex.exec(content)) !== null) {
    const fullTitle = match[1];
    const tagsString = match[2];
    const { testCaseId, cleanTitle } = extractTestCaseIdFromTitle(fullTitle, testCaseTitleFormats); // Corrected this line
    const tags = tagsString.split(',').map(tag => tag.trim()).filter(tag => tag);
    testCases.push({ title: cleanTitle, originalTitle: fullTitle, testCaseId, tags });
  }
  return testCases;
}

export default {
  extractTestCases,
  extractTestCaseIdFromTitle
};
