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
        // Process each test case
        for (const testCase of testCases) {
            // Skip if no original title or ID
            if (!testCase.originalTitle || !testCase.id) {
                continue;
            }
            // Create the new title with test case ID
            const newTitle = `${testCase.id}: ${testCase.title}`;
            // Replace the original title with the new title
            // We need to escape special characters in the original title for the regex
            const escapedTitle = testCase.originalTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(`it\\s*\\(\\s*['"]${escapedTitle}['"]`, 'g');
            // Check if the replacement would be different from the original
            const replacement = `it('${newTitle}'`;
            if (content.match(regex) && !content.includes(replacement)) {
                content = content.replace(regex, replacement);
                updatedCount++;
                console.log(`Updated test case in ${filePath}: "${testCase.originalTitle}" -> "${newTitle}"`);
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