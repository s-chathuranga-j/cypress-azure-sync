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
export declare function generateMappingDocument(testCases: any[], outputPath: string): Promise<MappingResult>;
declare const _default: {
    generateMappingDocument: typeof generateMappingDocument;
};
export default _default;
