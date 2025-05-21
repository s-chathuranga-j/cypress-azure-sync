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
// Function to be sure it's the version I expect
function stringToRegex(regexString) {
    if (!regexString || typeof regexString !== 'string') {
        return null;
    }
    const regexParts = regexString.match(/^\/(.+)\/([gimyus]*)$/);
    if (regexParts) {
        try {
            return new RegExp(regexParts[1], regexParts[2]);
        }
        catch (e) {
            console.error(`Invalid regex: /${regexParts[1]}/${regexParts[2]}`, e);
            return null;
        }
    }
    else {
        try {
            return new RegExp(regexString);
        }
        catch (e) {
            console.error(`Invalid regex string: ${regexString}`, e);
            return null;
        }
    }
}
function extractTestCaseIdFromTitle(title, testCaseTitleFormats) {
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
function extractMetadataFromComments(content) {
    const metadata = {
        testPlanId: null,
        testSuiteId: null,
        areaPath: null
    };
    const extractMetadata = (key, valuePattern) => {
        const regularPattern = new RegExp(`\\/\\/\\s*${key}\\s*=\\s*${valuePattern}`);
        const regularMatch = content.match(regularPattern);
        if (regularMatch)
            return regularMatch[1];
        const jsdocFirstLinePattern = new RegExp(`\\/\\*\\*[\\s\\*]*${key}\\s*=\\s*${valuePattern}`);
        const jsdocFirstLineMatch = content.match(jsdocFirstLinePattern);
        if (jsdocFirstLineMatch)
            return jsdocFirstLineMatch[1];
        const jsdocSubsequentLinePattern = new RegExp(`\\/\\*\\*[\\s\\S]*?\\*\\s*${key}\\s*=\\s*${valuePattern}`);
        const jsdocSubsequentLineMatch = content.match(jsdocSubsequentLinePattern);
        if (jsdocSubsequentLineMatch)
            return jsdocSubsequentLineMatch[1];
        return null;
    };
    metadata.testPlanId = extractMetadata('TestPlanId', '(\\d+)');
    metadata.testSuiteId = extractMetadata('TestSuiteId', '(\\d+)');
    let areaPath = null;
    const jsdocAreaPathMatch = content.match(/\*\s*AreaPath\s*=\s*'([^']+)'/);
    if (jsdocAreaPathMatch && jsdocAreaPathMatch[1]) {
        areaPath = jsdocAreaPathMatch[1];
    }
    else {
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
async function extractTestCases(pattern, testCaseTitleFormats) {
    try {
        const files = await (0, glob_1.glob)(pattern);
        console.log(`Found ${files.length} spec files`);
        const allTestCases = [];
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
    }
    catch (error) {
        console.error('Error extracting test cases:', error);
        throw error;
    }
}
function extractTestCasesFromContent(content, testCaseTitleFormats) {
    const testCases = [];
    const arrayRegex = /it\s*\(\s*['"](.+?)['"]\s*,\s*\{\s*tags\s*:\s*\[(.*?)\]\s*\}\s*,/g;
    const stringRegex = /it\s*\(\s*['"](.+?)['"]\s*,\s*\{\s*tags\s*:\s*['"](.+?)['"].*?\}\s*,/g;
    let match;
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
exports.default = {
    extractTestCases,
    extractTestCaseIdFromTitle
};
//# sourceMappingURL=cypressParser.js.map