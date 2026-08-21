import { describe, it, expect } from 'bun:test';
import {
  validateFolderName,
  validateBookmarkTitle,
  validateBookmarkUrl,
  validateTags,
  validatePaginationArgs,
} from '../../src/utils/validation.js';
import { ValidationError } from '../../src/errors/index.js';

describe('Validation Utilities', () => {
  describe('validateFolderName', () => {
    it('accepts valid non-empty string and trims it', () => {
      expect(validateFolderName('  Tech Articles  ')).toBe('Tech Articles');
    });

    it('rejects empty string', () => {
      expect(() => validateFolderName('')).toThrow(ValidationError);
      expect(() => validateFolderName('')).toThrow('Folder name cannot be empty or whitespace-only.');
    });

    it('rejects whitespace-only string', () => {
      expect(() => validateFolderName('    \t\n  ')).toThrow(ValidationError);
    });

    it('rejects non-string input', () => {
      expect(() => validateFolderName(123 as unknown as string)).toThrow(ValidationError);
      expect(() => validateFolderName(null as unknown as string)).toThrow(ValidationError);
    });

    it('rejects excessively long string (> 255 characters)', () => {
      const longName = 'a'.repeat(256);
      expect(() => validateFolderName(longName)).toThrow(ValidationError);
      expect(() => validateFolderName(longName)).toThrow('cannot exceed 255 characters');
    });
  });

  describe('validateBookmarkTitle', () => {
    it('accepts valid title and trims whitespace', () => {
      expect(validateBookmarkTitle('  GraphQL Best Practices ')).toBe('GraphQL Best Practices');
    });

    it('rejects empty title', () => {
      expect(() => validateBookmarkTitle('')).toThrow(ValidationError);
      expect(() => validateBookmarkTitle('')).toThrow('Bookmark title cannot be empty or whitespace-only.');
    });

    it('rejects whitespace-only title', () => {
      expect(() => validateBookmarkTitle('   ')).toThrow(ValidationError);
    });

    it('rejects non-string input', () => {
      expect(() => validateBookmarkTitle(undefined as unknown as string)).toThrow(ValidationError);
    });

    it('rejects excessively long title (> 500 characters)', () => {
      const longTitle = 'a'.repeat(501);
      expect(() => validateBookmarkTitle(longTitle)).toThrow(ValidationError);
    });
  });

  describe('validateBookmarkUrl', () => {
    it('accepts valid https URL', () => {
      expect(validateBookmarkUrl('https://graphql.org/learn/')).toBe('https://graphql.org/learn/');
    });

    it('accepts valid http URL', () => {
      expect(validateBookmarkUrl('http://example.com/page?query=1')).toBe('http://example.com/page?query=1');
    });

    it('trims whitespace around URL', () => {
      expect(validateBookmarkUrl('  https://bun.sh  ')).toBe('https://bun.sh/');
    });

    it('rejects non-http/https protocols (e.g. javascript:, file:, ftp:)', () => {
      expect(() => validateBookmarkUrl('javascript:alert(1)')).toThrow(ValidationError);
      expect(() => validateBookmarkUrl('ftp://ftp.example.com')).toThrow(ValidationError);
      expect(() => validateBookmarkUrl('file:///C:/test.txt')).toThrow(ValidationError);
    });

    it('rejects malformed URLs', () => {
      expect(() => validateBookmarkUrl('not-a-valid-url')).toThrow(ValidationError);
      expect(() => validateBookmarkUrl('htp://missing-t.com')).toThrow(ValidationError);
      expect(() => validateBookmarkUrl('')).toThrow(ValidationError);
    });

    it('rejects non-string input', () => {
      expect(() => validateBookmarkUrl(12345 as unknown as string)).toThrow(ValidationError);
    });
  });

  describe('validateTags', () => {
    it('returns empty array when undefined or null', () => {
      expect(validateTags(undefined)).toEqual([]);
      expect(validateTags(null)).toEqual([]);
    });

    it('trims and filters empty tags, deduplicates', () => {
      const result = validateTags([' graphql ', 'typescript', '  ', 'graphql', 'bun']);
      expect(result).toEqual(['graphql', 'typescript', 'bun']);
    });

    it('rejects non-array input', () => {
      expect(() => validateTags('not-an-array' as unknown as string[])).toThrow(ValidationError);
    });

    it('rejects non-string tag items', () => {
      expect(() => validateTags(['valid', 123 as unknown as string])).toThrow(ValidationError);
    });
  });

  describe('validatePaginationArgs', () => {
    it('provides default take=10 when not specified', () => {
      expect(validatePaginationArgs()).toEqual({ take: 10, cursor: undefined });
      expect(validatePaginationArgs(null, null)).toEqual({ take: 10, cursor: undefined });
    });

    it('accepts valid positive take', () => {
      expect(validatePaginationArgs(25, 'cursor123')).toEqual({ take: 25, cursor: 'cursor123' });
    });

    it('rejects non-positive or non-integer take', () => {
      expect(() => validatePaginationArgs(0)).toThrow(ValidationError);
      expect(() => validatePaginationArgs(-5)).toThrow(ValidationError);
      expect(() => validatePaginationArgs(3.14)).toThrow(ValidationError);
    });

    it('rejects take exceeding MAX_TAKE (100)', () => {
      expect(() => validatePaginationArgs(101)).toThrow(ValidationError);
      expect(() => validatePaginationArgs(101)).toThrow('cannot exceed maximum limit of 100');
    });
  });
});
