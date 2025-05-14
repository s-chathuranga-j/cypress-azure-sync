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
/**
 * Update a spec file with test case IDs
 * @param filePath - Path to the spec file
 * @param testCases - Array of test cases with IDs
 * @returns Promise resolving to number of updated test cases
 */
async function updateSpecFile(filePath, testCases) {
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
            const escapedTitle = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            // Create a regex pattern that captures the entire it() block with the title
            const pattern = `(it\\s*\\(\\s*)(['"])${escapedTitle}\\2`;
            const regex = new RegExp(pattern, 'g');
            // Find all matches
            let match;
            let matchCount = 0;
            let lastIndex = 0;
            let newContent = '';
            // Process each match
            while (matchCount < casesWithSameTitle.length && (match = regex.exec(content)) !== null) {
                const testCase = casesWithSameTitle[matchCount];
                const newTitle = `${testCase.id}: ${testCase.title}`;
                // Add content up to this match
                newContent += content.substring(lastIndex, match.index);
                // Add the replacement (preserving the original quote type)
                newContent += `${match[1]}${match[2]}${newTitle}${match[2]}`;
                // Update lastIndex to after the matched title
                lastIndex = match.index + match[0].length;
                matchCount++;
                updatedCount++;
                console.log(`Updated test case in ${filePath}: "${title}" -> "${newTitle}"`);
            }
            // Add the rest of the content
            if (matchCount > 0) {
                newContent += content.substring(lastIndex);
                content = newContent;
            }
            // If we have fewer matches than test cases, log a warning
            if (matchCount < casesWithSameTitle.length) {
                console.warn(`Warning: Found ${matchCount} occurrences of "${title}" but have ${casesWithSameTitle.length} test cases with this title`);
            }
        }
        // Write the updated content back to the file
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
 * @returns Promise resolving to total number of updated test cases
 */
async function updateSpecFiles(testCases) {
    try {
        // Group test cases by file path
        const fileGroups = {};
        testCases.forEach(testCase => {
            if (!testCase.filePath) {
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
            const updatedCount = await updateSpecFile(filePath, fileGroups[filePath]);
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