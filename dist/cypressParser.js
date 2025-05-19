"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractTestCaseIdFromTitle = extractTestCaseIdFromTitle;
exports.extractMetadataFromComments = extractMetadataFromComments;
exports.extractTestCases = extractTestCases;
/**
 * Utility to parse Cypress spec files and extract test titles and tags
 */
const fs = __importStar(require("fs"));
const glob_1 = require("glob");
/**
 * Extract test case ID from title if it exists
 * @param title - Test title
 * @returns Object containing testCaseId and cleanTitle
 */
function extractTestCaseIdFromTitle(title) {
    // Check if title has format "123456: test title"
    const match = title.match(/^(\d+):\s*(.+)$/);
    if (match) {
        return {
            testCaseId: match[1],
            cleanTitle: match[2]
        };
    }
    return {
        testCaseId: null,
        cleanTitle: title
    };
}
/**
 * Extract metadata from spec file comments
 * @param content - File content
 * @returns Object containing TestPlanId, TestSuiteId, and AreaPath
 */
function extractMetadataFromComments(content) {
    const metadata = {
        testPlanId: null,
        testSuiteId: null,
        areaPath: null
    };
    // Helper function to extract metadata using both comment styles
    const extractMetadata = (key, valuePattern) => {
        // Try regular comment format
        const regularPattern = new RegExp(`\\/\\/\\s*${key}\\s*=\\s*${valuePattern}`);
        const regularMatch = content.match(regularPattern);
        if (regularMatch) {
            return regularMatch[1];
        }
        // Try JSDoc comment format (first line)
        const jsdocFirstLinePattern = new RegExp(`\\/\\*\\*[\\s\\*]*${key}\\s*=\\s*${valuePattern}`);
        const jsdocFirstLineMatch = content.match(jsdocFirstLinePattern);
        if (jsdocFirstLineMatch) {
            return jsdocFirstLineMatch[1];
        }
        // Try JSDoc comment format (subsequent lines)
        const jsdocSubsequentLinePattern = new RegExp(`\\/\\*\\*[\\s\\S]*?\\*\\s*${key}\\s*=\\s*${valuePattern}`);
        const jsdocSubsequentLineMatch = content.match(jsdocSubsequentLinePattern);
        if (jsdocSubsequentLineMatch) {
            return jsdocSubsequentLineMatch[1];
        }
        return null;
    };
    // Extract TestPlanId
    metadata.testPlanId = extractMetadata('TestPlanId', '(\\d+)');
    // Extract TestSuiteId
    metadata.testSuiteId = extractMetadata('TestSuiteId', '(\\d+)');
    // Extract AreaPath - handles both quoted and unquoted formats
    // For JSDoc comments, we need to handle the case where the area path is on a separate line
    // and might contain spaces and special characters
    let areaPath = null;
    // Try to match JSDoc comment with area path on a separate line
    const jsdocAreaPathMatch = content.match(/\*\s*AreaPath\s*=\s*'([^']+)'/);
    if (jsdocAreaPathMatch && jsdocAreaPathMatch[1]) {
        areaPath = jsdocAreaPathMatch[1];
    }
    else {
        // Try the regular approach with extractMetadata
        const areaPathValue = extractMetadata('AreaPath', `(?:'([^']+)'|"([^"]+)"|([^\\s]+))`);
        if (areaPathValue) {
            // Parse the area path value
            const areaPathMatch = areaPathValue.match(/(?:'([^']+)'|"([^"]+)"|([^\s]+))/);
            if (areaPathMatch) {
                // Get the matched value (could be in group 1, 2, or 3)
                areaPath = areaPathMatch[1] || areaPathMatch[2] || areaPathMatch[3];
            }
        }
    }
    // If we found an area path, process it
    if (areaPath) {
        // If the area path contains escaped backslashes (\\), replace them with single backslashes
        // This is necessary because in JavaScript strings, backslashes need to be escaped
        if (areaPath.includes('\\\\')) {
            areaPath = areaPath.replace(/\\\\/g, '\\');
        }
        metadata.areaPath = areaPath;
    }
    return metadata;
}
/**
 * Extract test cases from Cypress spec files
 * @param pattern - Glob pattern to find spec files
 * @returns Array of test cases with titles, tags, and metadata
 */
async function extractTestCases(pattern) {
    try {
        // Find all spec files matching the pattern
        const files = await (0, glob_1.glob)(pattern);
        console.log(`Found ${files.length} spec files`);
        const allTestCases = [];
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
    }
    catch (error) {
        console.error('Error extracting test cases:', error);
        throw error;
    }
}
/**
 * Extract test cases from file content using regex
 * @param content - File content
 * @returns Array of test cases with titles, tags, and test case IDs
 */
function extractTestCasesFromContent(content) {
    const testCases = [];
    // Regular expression to match it() blocks with tags
    // This regex looks for patterns like:
    // 1. it('title', { tags: ['tag1', 'tag2'] }, () => {
    // 2. it('title', { tags: '@tag1, @tag2' }, () => {
    // 3. it('123456: title', { tags: ['tag1', 'tag2'] }, () => {
    // First, try to match array format: { tags: ['tag1', 'tag2'] }
    const arrayRegex = /it\s*\(\s*['"](.+?)['"]\s*,\s*\{\s*tags\s*:\s*\[(.*?)\]\s*\}\s*,/g;
    // Second, try to match string format: { tags: '@tag1, @tag2' }
    const stringRegex = /it\s*\(\s*['"](.+?)['"]\s*,\s*\{\s*tags\s*:\s*['"](.+?)['"].*?\}\s*,/g;
    // Process matches from array format
    let match;
    while ((match = arrayRegex.exec(content)) !== null) {
        const fullTitle = match[1];
        const tagsString = match[2];
        // Extract test case ID from title if it exists
        const { testCaseId, cleanTitle } = extractTestCaseIdFromTitle(fullTitle);
        // Parse tags from string
        const tags = tagsString
            .split(',')
            .map(tag => tag.trim().replace(/['"]/g, ''))
            .filter(tag => tag);
        testCases.push({
            title: cleanTitle,
            originalTitle: fullTitle,
            testCaseId,
            tags
        });
    }
    // Process matches from string format
    while ((match = stringRegex.exec(content)) !== null) {
        const fullTitle = match[1];
        const tagsString = match[2];
        // Extract test case ID from title if it exists
        const { testCaseId, cleanTitle } = extractTestCaseIdFromTitle(fullTitle);
        // Parse tags from string
        const tags = tagsString
            .split(',')
            .map(tag => tag.trim())
            .filter(tag => tag);
        testCases.push({
            title: cleanTitle,
            originalTitle: fullTitle,
            testCaseId,
            tags
        });
    }
    return testCases;
}
exports.default = {
    extractTestCases,
    extractTestCaseIdFromTitle
};
//# sourceMappingURL=cypressParser.js.map