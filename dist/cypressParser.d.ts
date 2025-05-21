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
interface TitleParseResult {
    testCaseId: string | null;
    cleanTitle: string;
}
export declare function extractTestCaseIdFromTitle(title: string, testCaseTitleFormats?: string[] | null): TitleParseResult;
interface SpecFileMetadata {
    testPlanId: string | null;
    testSuiteId: string | null;
    areaPath: string | null;
}
export declare function extractMetadataFromComments(content: string): SpecFileMetadata;
export declare function extractTestCases(pattern: string, testCaseTitleFormats: string[]): Promise<TestCase[]>;
declare const _default: {
    extractTestCases: typeof extractTestCases;
    extractTestCaseIdFromTitle: typeof extractTestCaseIdFromTitle;
};
export default _default;
