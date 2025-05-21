import { extractTestCaseIdFromTitle } from './cypressParser'; // Assuming stringToRegex is tested via this

describe('cypressParser', () => {
  describe('extractTestCaseIdFromTitle', () => {
    it('should return null ID and original title if formats array is null or empty', () => {
      expect(extractTestCaseIdFromTitle('123: Test', null as any)).toEqual({
        testCaseId: null,
        cleanTitle: '123: Test',
      });
      expect(extractTestCaseIdFromTitle('123: Test', [])).toEqual({
        testCaseId: null,
        cleanTitle: '123: Test',
      });
    });

    it('should use the first matching regex format', () => {
      const formats = ['/^TEST-(\\d+) - (.*)$/', '/^(\\d+):\\s*(.*)$/'];
      expect(extractTestCaseIdFromTitle('TEST-123 - My Test', formats)).toEqual({
        testCaseId: '123',
        cleanTitle: 'My Test',
      });
      expect(extractTestCaseIdFromTitle('456: Another Test', formats)).toEqual({
        testCaseId: '456',
        cleanTitle: 'Another Test',
      });
    });

    it('should return null ID if no format matches', () => {
      const formats = ['/^TEST-(\\d+) - (.*)$/', '/^(\\d+):\\s*(.*)$/'];
      expect(extractTestCaseIdFromTitle('A regular title', formats)).toEqual({
        testCaseId: null,
        cleanTitle: 'A regular title',
      });
    });

    it('should handle regex strings with and without / delimiters and flags', () => {
      const formatsWithSlashes = ['/^TC-(\\d+): (.*)$/i'];
      const formatsWithoutSlashes = ['^TC-(\\d+): (.*)$']; // effectively no 'i' flag here if stringToRegex doesn't add it

      expect(extractTestCaseIdFromTitle('tc-001: Case Test', formatsWithSlashes)).toEqual({
        testCaseId: '001',
        cleanTitle: 'Case Test',
      });
      // Without 'i' flag, "tc-001" should not match "^TC-"
      expect(extractTestCaseIdFromTitle('tc-001: Case Test', formatsWithoutSlashes)).toEqual({
        testCaseId: null,
        cleanTitle: 'tc-001: Case Test',
      });
      expect(extractTestCaseIdFromTitle('TC-002: Case Test', formatsWithoutSlashes)).toEqual({
        testCaseId: '002',
        cleanTitle: 'Case Test',
      });
    });
    
    it('should correctly parse regex with flags from string like "/pattern/flags"', () => {
        const formats = ['/^id-(\\d+)\\s*-\\s*(.*)$/im']; // case-insensitive, multiline
        expect(extractTestCaseIdFromTitle('ID-123 - My Test Title', formats)).toEqual({
            testCaseId: '123',
            cleanTitle: 'My Test Title'
        });
    });


    it('should skip invalid regex strings and use subsequent valid ones', () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const formats = ['/invalid[regex/', '/^(\\d+):\\s*(.*)$/'];
      expect(extractTestCaseIdFromTitle('123: Valid Test', formats)).toEqual({
        testCaseId: '123',
        cleanTitle: 'Valid Test',
      });
      expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('Invalid regex'), expect.any(Error));
      consoleErrorSpy.mockRestore();
    });
    
    it('should skip null or empty regex strings in the array', () => {
        const formats = [null, "", "/^(\\d+):\\s*(.*)$/"] as any[];
        expect(extractTestCaseIdFromTitle('456: Valid Test after nulls', formats)).toEqual({
          testCaseId: '456',
          cleanTitle: 'Valid Test after nulls',
        });
      });

    // This test reflects the current behavior: ID is group 1, Title is group 2.
    it('should extract ID from group 1 and Title from group 2 (current behavior)', () => {
      const formats = ['/^(.*) \\(#(\\d+)\\)$/']; // Title in group 1, ID in group 2 as per regex
      // Current extractTestCaseIdFromTitle expects ID=match[1], cleanTitle=match[2]
      expect(extractTestCaseIdFromTitle('My Test Title (#789)', formats)).toEqual({
        testCaseId: 'My Test Title', // This is match[1] from the regex
        cleanTitle: '789',          // This is match[2] from the regex
      });
    });

    it('should return null ID if regex matches but second capture group is undefined (e.g. regex expects more parts)', () => {
      // This regex matches the whole string in group 1, but group 2 is missing
      const formats = ['/^Bugfix (\\d+)$/']; // Only one capture group for ID
      expect(extractTestCaseIdFromTitle('Bugfix 12345', formats)).toEqual({
        testCaseId: null, // Because match[2] will be undefined
        cleanTitle: 'Bugfix 12345',
      });
    });
    
    it('should handle regex where the second capture group can be empty string', () => {
        const formats = ['/^ID-(\\d+):(.*)$/'];
        expect(extractTestCaseIdFromTitle('ID-999:', formats)).toEqual({
            testCaseId: '999',
            cleanTitle: '' // match[2] is an empty string
        });
        expect(extractTestCaseIdFromTitle('ID-1000:Non-empty title', formats)).toEqual({
            testCaseId: '1000',
            cleanTitle: 'Non-empty title'
        });
    });

    it('should handle titles with special regex characters if pattern accounts for them', () => {
        // Pattern: "[PROJ-ID]: Title" where ID is one or more digits.
        // Regex: \Q[PROJ-\E(\d+)\Q]: \E(.*)  -- \Q \E for literal, not standard in JS RegExp
        // JS equivalent: /^\[PROJ-(\d+)\]:\s*(.*)$/
        const formats = ['/^\\[PROJ-(\\d+)\\]:\\s*(.*)$/'];
        expect(extractTestCaseIdFromTitle('[PROJ-123]: Resolve issue with special chars & symbols', formats)).toEqual({
            testCaseId: '123',
            cleanTitle: 'Resolve issue with special chars & symbols'
        });
    });

    it('should handle complex regex patterns correctly if they provide two main capture groups', () => {
        // Example: "Story [US-12345] - Implement the new feature"
        const formats = ['/^Story \\[US-(\\d+)\\] - (.*)$/'];
        expect(extractTestCaseIdFromTitle('Story [US-12345] - Implement the new feature', formats)).toEqual({
            testCaseId: '12345',
            cleanTitle: 'Implement the new feature'
        });
    });
  });
});
