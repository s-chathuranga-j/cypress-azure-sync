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
exports.generateMappingDocument = generateMappingDocument;
/**
 * Utility to generate mapping between test titles and Azure Test Plan IDs
 */
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
/**
 * Generate mapping document between test titles and Azure Test Plan IDs
 * @param testCases - Array of test cases with IDs
 * @param outputPath - Path to output file
 * @returns Promise resolving to mapping result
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
        const jsonPath = outputPath.endsWith('.json')
            ? outputPath
            : `${path.parse(outputPath).dir}/${path.parse(outputPath).name}.json`;
        fs.writeFileSync(jsonPath, jsonContent, 'utf8');
        console.log(`JSON mapping document created at: ${jsonPath}`);
        return {
            csvPath,
            jsonPath
        };
    }
    catch (error) {
        console.error('Error generating mapping document:', error);
        throw error;
    }
}
exports.default = {
    generateMappingDocument
};
//# sourceMappingURL=mappingGenerator.js.map