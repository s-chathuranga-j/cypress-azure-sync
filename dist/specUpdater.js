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
exports.updateSpecFile = updateSpecFile;
exports.updateSpecFiles = updateSpecFiles;
/**
 * Utility to update Cypress spec files with test case IDs
 */
const fs = __importStar(require("fs"));
// Helper function to format title using a regex string as a template
// Replaces the first actual capturing group with newId, second with cleanOriginalTitle.
function formatTitleUsingRegexTemplate(newId, cleanOriginalTitle, regexFormat) {
    try {
        let pattern = regexFormat;
        const regexPartsMatch = pattern.match(/^\/(.+)\/([gimyus]*)$/);
        if (regexPartsMatch) {
            pattern = regexPartsMatch[1]; // Get the pattern without slashes and flags
        }
        pattern = pattern.replace(/^\^|\$$/g, ''); // Strip ^ and $ anchors
        // Using unique placeholders to avoid collision if newId/cleanOriginalTitle accidentally contain parts of the regex structure
        const idGroupPlaceholder = "___ID_GROUP_TMP_PLACEHOLDER___" + Math.random().toString(36).substring(2, 15);
        const titleGroupPlaceholder = "___TITLE_GROUP_TMP_PLACEHOLDER___" + Math.random().toString(36).substring(2, 15);
        let tempPattern = pattern;
        let idPlaced = false;
        let titlePlaced = false;
        // Regex to find an actual capturing group: an opening parenthesis `(` not followed by `?` (for non-capturing groups like ?:, ?=, ?!)
        const actualCapturingGroupRegex = /(\()(?!\?[:!=<])([^)]*)(\))/;
        // Find and replace the first actual capturing group for ID
        tempPattern = tempPattern.replace(actualCapturingGroupRegex, (match) => {
            if (!idPlaced) {
                idPlaced = true;
                return idGroupPlaceholder; // Replace first actual capturing group with ID placeholder
            }
            return match; // Return original match if ID placeholder already set (should ideally not happen with distinct replaces)
        });
        if (!idPlaced)
            return null; // ID group (first actual capture group) not found
        // Find and replace the second actual capturing group for Title
        tempPattern = tempPattern.replace(actualCapturingGroupRegex, (match) => {
            // This will find the *next* actual capturing group in the string modified by the first replace
            if (!titlePlaced) {
                titlePlaced = true;
                return titleGroupPlaceholder; // Replace second actual capturing group with Title placeholder
            }
            return match;
        });
        if (!titlePlaced)
            return null; // Title group (second actual capture group) not found
        // Now, replace placeholders with actual values
        let finalString = tempPattern.replace(idGroupPlaceholder, newId);
        finalString = finalString.replace(titleGroupPlaceholder, cleanOriginalTitle);
        // Final check: if placeholders are still there, something went wrong (e.g. newId/title contained a placeholder string)
        // This is very unlikely with random placeholders.
        if (finalString.includes(idGroupPlaceholder) || finalString.includes(titleGroupPlaceholder)) {
            console.error('Placeholder collision during title formatting. This is unexpected.');
            return null;
        }
        return finalString;
    }
    catch (e) {
        console.error(`Error formatting title with regex template "${regexFormat}":`, e);
        return null;
    }
}
/**
 * Update a spec file with test case IDs
 * @param filePath - Path to the spec file
 * @param testCases - Array of test cases with IDs. Each testCase should have 'id', 'title' (clean), and 'originalTitle'.
 * @param testCaseTitleFormats - Optional array of regex strings for formatting. First is used.
 * @returns Promise resolving to number of updated test cases
 */
async function updateSpecFile(filePath, testCases, // Elements should have: id, title (clean), originalTitle
testCaseTitleFormats) {
    try {
        // Read the file content
        let content = fs.readFileSync(filePath, 'utf8');
        let updatedCount = 0;
        // Group test cases by title to handle duplicates
        const testCasesByTitle = {};
        // Group test cases by title
        testCases.forEach(testCase => {
            if (!testCase.originalTitle || !testCase.id) {
                return;
            }
            if (!testCasesByTitle[testCase.originalTitle]) {
                testCasesByTitle[testCase.originalTitle] = [];
            }
            testCasesByTitle[testCase.originalTitle].push(testCase);
        });
        // Process each unique title
        for (const title in testCasesByTitle) {
            const casesWithSameTitle = testCasesByTitle[title];
            // Escape special characters for regex
            const escapedOriginalTitle = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            // Create a regex pattern that captures the it(), test(), etc. block with the title
            // It should handle 'it', "it", 'test', "test" etc.
            // And quote types ' or "
            const pattern = `((?:it|test)\\s*\\(\\s*)(['"])${escapedOriginalTitle}\\2`;
            const regex = new RegExp(pattern, 'g');
            // Find all matches
            let fileMatch; // Renamed from 'match' to avoid conflict with regex match object
            let matchCount = 0;
            let lastIndex = 0;
            let newContent = '';
            // Process each match in the file for the current originalTitle
            while (matchCount < casesWithSameTitle.length && (fileMatch = regex.exec(content)) !== null) {
                const testCase = casesWithSameTitle[matchCount]; // Get the corresponding test case data
                let newTitleString;
                // testCase.title is the clean title, testCase.id is the new ID.
                // title is the originalTitle being searched in the file.
                if (testCaseTitleFormats && testCaseTitleFormats.length > 0 && testCaseTitleFormats[0]) {
                    newTitleString = formatTitleUsingRegexTemplate(testCase.id, testCase.title, testCaseTitleFormats[0]);
                }
                // Fallback to default if regex template formatting failed or no formats provided
                if (!newTitleString) {
                    newTitleString = `${testCase.id}: ${testCase.title}`;
                }
                // Add content up to this match
                newContent += content.substring(lastIndex, fileMatch.index);
                // Add the replacement (preserving the original quote type and function like 'it' or 'test')
                newContent += `${fileMatch[1]}${fileMatch[2]}${newTitleString}${fileMatch[2]}`;
                // Update lastIndex to after the matched title
                lastIndex = fileMatch.index + fileMatch[0].length;
                matchCount++;
                updatedCount++;
                console.log(`Updated test case in ${filePath}: "${title}" -> "${newTitleString}"`); // title is originalTitle here
            }
            // Add the rest of the content
            if (matchCount > 0) {
                newContent += content.substring(lastIndex);
                content = newContent; // Update content for the next originalTitle
            }
            // If we have fewer matches than test cases, log a warning
            if (matchCount < casesWithSameTitle.length) {
                // title here is the originalTitle from the spec file
                console.warn(`Warning: For title "${title}" in ${filePath}, found ${matchCount} occurrences in file but have ${casesWithSameTitle.length} test cases mapped. Some test cases might not have been updated if they were intended for different identical titles.`);
            }
        }
        // Write the updated content back to the file if any changes were made
        if (updatedCount > 0) {
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`Updated ${updatedCount} test cases in ${filePath}`);
        }
        return updatedCount;
    }
    catch (error) {
        console.error(`Error updating spec file ${filePath}:`, error);
        throw error;
    }
}
/**
 * Update multiple spec files with test case IDs
 * @param testCases - Array of test cases with IDs and file paths
 * @param testCaseTitleFormats - Optional array of regex strings for formatting.
 * @returns Promise resolving to total number of updated test cases
 */
async function updateSpecFiles(testCases, testCaseTitleFormats) {
    try {
        // Group test cases by file path
        const fileGroups = {};
        testCases.forEach(testCase => {
            if (!testCase.filePath) { // Ensure test case has a file path
                return;
            }
            if (!fileGroups[testCase.filePath]) {
                fileGroups[testCase.filePath] = [];
            }
            fileGroups[testCase.filePath].push(testCase);
        });
        // Update each file
        let totalUpdatedCount = 0;
        for (const filePath in fileGroups) {
            const updatedCount = await updateSpecFile(filePath, fileGroups[filePath], testCaseTitleFormats);
            totalUpdatedCount += updatedCount;
        }
        console.log(`Total test cases updated: ${totalUpdatedCount}`);
        return totalUpdatedCount;
    }
    catch (error) {
        console.error('Error updating spec files:', error);
        throw error;
    }
}
exports.default = {
    updateSpecFile,
    updateSpecFiles
};
//# sourceMappingURL=specUpdater.js.map