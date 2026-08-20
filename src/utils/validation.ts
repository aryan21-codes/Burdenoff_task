import { ValidationError } from '../errors/index.js';

/**
 * Validates and sanitizes a folder name.
 * Rejects empty strings and whitespace-only strings.
 */
export function validateFolderName(name: unknown): string {
  if (typeof name !== 'string') {
    throw new ValidationError('Folder name must be a string.');
  }

  const trimmed = name.trim();
  if (trimmed.length === 0) {
    throw new ValidationError('Folder name cannot be empty or whitespace-only.');
  }

  if (trimmed.length > 255) {
    throw new ValidationError('Folder name cannot exceed 255 characters.');
  }

  return trimmed;
}

/**
 * Validates and sanitizes a bookmark title.
 * Rejects empty strings and whitespace-only strings.
 */
export function validateBookmarkTitle(title: unknown): string {
  if (typeof title !== 'string') {
    throw new ValidationError('Bookmark title must be a string.');
  }

  const trimmed = title.trim();
  if (trimmed.length === 0) {
    throw new ValidationError('Bookmark title cannot be empty or whitespace-only.');
  }

  if (trimmed.length > 500) {
    throw new ValidationError('Bookmark title cannot exceed 500 characters.');
  }

  return trimmed;
}

/**
 * Validates a bookmark URL string.
 * Must be a well-formed URL with http: or https: protocol.
 */
export function validateBookmarkUrl(url: unknown): string {
  if (typeof url !== 'string') {
    throw new ValidationError('Bookmark URL must be a string.');
  }

  const trimmed = url.trim();
  if (trimmed.length === 0) {
    throw new ValidationError('Bookmark URL cannot be empty.');
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new ValidationError(
        `Bookmark URL must use http or https protocol. Received: "${parsed.protocol}"`
      );
    }
    return parsed.href;
  } catch (error) {
    if (error instanceof ValidationError) {
      throw error;
    }
    throw new ValidationError(`Malformed or invalid URL: "${trimmed}".`);
  }
}

/**
 * Validates and sanitizes an array of tags.
 */
export function validateTags(tags: unknown): string[] {
  if (tags === undefined || tags === null) {
    return [];
  }

  if (!Array.isArray(tags)) {
    throw new ValidationError('Tags must be an array of strings.');
  }

  const sanitized: string[] = [];
  for (const tag of tags) {
    if (typeof tag !== 'string') {
      throw new ValidationError('Each tag must be a string.');
    }
    const trimmed = tag.trim();
    if (trimmed.length > 0) {
      sanitized.push(trimmed);
    }
  }

  // Deduplicate tags while preserving order
  return Array.from(new Set(sanitized));
}

/**
 * Validates pagination parameters `take` and `cursor`.
 */
export function validatePaginationArgs(
  take?: number | null,
  cursor?: string | null
): { take: number; cursor?: string } {
  const DEFAULT_TAKE = 10;
  const MAX_TAKE = 100;

  let limit = DEFAULT_TAKE;

  if (take !== undefined && take !== null) {
    if (!Number.isInteger(take) || take <= 0) {
      throw new ValidationError('Pagination "take" must be a positive integer greater than 0.');
    }
    if (take > MAX_TAKE) {
      throw new ValidationError(`Pagination "take" cannot exceed maximum limit of ${MAX_TAKE}.`);
    }
    limit = take;
  }

  return {
    take: limit,
    cursor: cursor && cursor.trim().length > 0 ? cursor.trim() : undefined,
  };
}
