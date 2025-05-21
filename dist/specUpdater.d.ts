/**
 * Update a spec file with test case IDs
 * @param filePath - Path to the spec file
 * @param testCases - Array of test cases with IDs. Each testCase should have 'id', 'title' (clean), and 'originalTitle'.
 * @param testCaseTitleFormats - Optional array of regex strings for formatting. First is used.
 * @returns Promise resolving to number of updated test cases
 */
export declare function updateSpecFile(filePath: string, testCases: any[], // Elements should have: id, title (clean), originalTitle
testCaseTitleFormats?: string[]): Promise<number>;
/**
 * Update multiple spec files with test case IDs
 * @param testCases - Array of test cases with IDs and file paths
 * @param testCaseTitleFormats - Optional array of regex strings for formatting.
 * @returns Promise resolving to total number of updated test cases
 */
export declare function updateSpecFiles(testCases: any[], testCaseTitleFormats?: string[]): Promise<number>;
declare const _default: {
    updateSpecFile: typeof updateSpecFile;
    updateSpecFiles: typeof updateSpecFiles;
};
export default _default;
