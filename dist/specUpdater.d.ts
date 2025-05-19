/**
 * Update a spec file with test case IDs
 * @param filePath - Path to the spec file
 * @param testCases - Array of test cases with IDs
 * @returns Promise resolving to number of updated test cases
 */
export declare function updateSpecFile(filePath: string, testCases: any[]): Promise<number>;
/**
 * Update multiple spec files with test case IDs
 * @param testCases - Array of test cases with IDs and file paths
 * @returns Promise resolving to total number of updated test cases
 */
export declare function updateSpecFiles(testCases: any[]): Promise<number>;
declare const _default: {
    updateSpecFile: typeof updateSpecFile;
    updateSpecFiles: typeof updateSpecFiles;
};
export default _default;
