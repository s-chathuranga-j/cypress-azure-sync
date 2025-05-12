/**
 * Test case extracted from spec file
 */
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
/**
 * Result of extracting test case ID from title
 */
interface TitleParseResult {
    testCaseId: string | null;
    cleanTitle: string;
}
/**
 * Extract test case ID from title if it exists
 * @param title - Test title
 * @returns Object containing testCaseId and cleanTitle
 */
export declare function extractTestCaseIdFromTitle(title: string): TitleParseResult;
/**
 * Extract test cases from Cypress spec files
 * @param pattern - Glob pattern to find spec files
 * @returns Array of test cases with titles, tags, and metadata
 */
export declare function extractTestCases(pattern: string): Promise<TestCase[]>;
declare const _default: {
    extractTestCases: typeof extractTestCases;
    extractTestCaseIdFromTitle: typeof extractTestCaseIdFromTitle;
};
export default _default;
