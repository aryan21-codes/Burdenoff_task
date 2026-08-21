import { GraphQLError } from 'graphql';

export enum ErrorCode {
  BAD_USER_INPUT = 'BAD_USER_INPUT',
  NOT_FOUND = 'NOT_FOUND',
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
}

/**
 * Base custom application error inheriting from GraphQLError.
 * Provides structured error extensions including machine-readable error codes.
 */
export class AppError extends GraphQLError {
  constructor(message: string, code: ErrorCode, extensions?: Record<string, unknown>) {
    super(message, {
      extensions: {
        code,
        timestamp: new Date().toISOString(),
        ...extensions,
      },
    });
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Validation error thrown when user input fails constraints (e.g. invalid URL, blank title).
 */
export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, ErrorCode.BAD_USER_INPUT, details);
  }
}

/**
 * Not Found error thrown when a requested resource (Folder or Bookmark) does not exist.
 */
export class NotFoundError extends AppError {
  constructor(resource: 'Folder' | 'Bookmark', id: string) {
    super(`${resource} with ID "${id}" was not found.`, ErrorCode.NOT_FOUND, {
      resource,
      resourceId: id,
    });
  }
}
