export type ErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION_ERROR'
  | 'PAYLOAD_TOO_LARGE'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

export interface FieldErrorDetail {
  field: string;
  message: string;
}

export interface ErrorEnvelope {
  error: {
    code: ErrorCode;
    message: string;
    details?: FieldErrorDetail[];
    requestId: string;
    timestamp: string;
  };
}

export class AppError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly details?: FieldErrorDetail[];

  constructor(options: {
    status: number;
    code: ErrorCode;
    message: string;
    details?: FieldErrorDetail[];
  }) {
    super(options.message);
    this.name = 'AppError';
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Invalid request') {
    super({ status: 400, code: 'BAD_REQUEST', message });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super({ status: 401, code: 'UNAUTHORIZED', message });
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super({ status: 403, code: 'FORBIDDEN', message });
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super({ status: 404, code: 'NOT_FOUND', message });
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict') {
    super({ status: 409, code: 'CONFLICT', message });
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details?: FieldErrorDetail[]) {
    super({ status: 422, code: 'VALIDATION_ERROR', message, details });
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(message = 'Payload exceeds maximum allowed size') {
    super({ status: 413, code: 'PAYLOAD_TOO_LARGE', message });
  }
}

export class RateLimitError extends AppError {
  public readonly retryAfterSeconds: number;

  constructor(message = 'Too many requests. Please try again later.', retryAfterSeconds = 900) {
    super({ status: 429, code: 'RATE_LIMITED', message });
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
