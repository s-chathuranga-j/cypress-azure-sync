/**
 * Utility to update Cypress spec files with test case IDs
 */
import * as fs from 'fs';

/**
 * Update a spec file with test case IDs
 * @param filePath - Path to the spec file
 * @param testCases - Array of test cases with IDs
 * @returns Promise resolving to number of updated test cases
 */
export async function updateSpecFile(
  filePath: string,
  testCases: any[]
): Promise<number> {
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
  } catch (error) {
    console.error(`Error updating spec file ${filePath}:`, error);
    throw error;
  }
}

/**
 * Update multiple spec files with test case IDs
 * @param testCases - Array of test cases with IDs and file paths
 * @returns Promise resolving to total number of updated test cases
 */
export async function updateSpecFiles(testCases: any[]): Promise<number> {
  try {
    // Group test cases by file path
    const fileGroups: Record<string, any[]> = {};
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
  } catch (error) {
    console.error('Error updating spec files:', error);
    throw error;
  }
}

export default {
  updateSpecFile,
  updateSpecFiles
};