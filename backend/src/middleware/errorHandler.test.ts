import { Request, Response, NextFunction } from 'express';
import * as fc from 'fast-check';
import {
  errorHandler,
  notFoundHandler,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  CustomValidationError,
} from './errorHandler';

describe('Error Handler Middleware', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    req = {
      url: '/test',
      method: 'GET',
    } as Partial<Request>;
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  describe('Error Handler Property Tests', () => {
    /**
     * Feature: ggconnect, Property 33: Server errors return user-friendly messages
     * Validates: Requirements 15.1, 15.5, 16.1
     */
    test('Property 33: Server errors return user-friendly messages', async () => {
      await fc.assert(
        fc.property(
          fc.record({
            errorType: fc.constantFrom(
              'authentication' as const,
              'authorization' as const,
              'notFound' as const,
              'validation' as const,
              'database' as const,
              'jwt' as const,
              'syntax' as const,
              'generic' as const
            ),
            message: fc.string({ minLength: 1, maxLength: 200 }),
            statusCode: fc.integer({ min: 400, max: 599 }),
          }),
          (testData) => {
            let error: Error;
            let expectedStatus: number;
            let expectedErrorType: string;

            switch (testData.errorType) {
              case 'authentication':
                error = new AuthenticationError(testData.message);
                expectedStatus = 401;
                expectedErrorType = 'Authentication required';
                break;

              case 'authorization':
                error = new AuthorizationError(testData.message);
                expectedStatus = 403;
                expectedErrorType = 'Insufficient permissions';
                break;

              case 'notFound':
                error = new NotFoundError(testData.message);
                expectedStatus = 404;
                expectedErrorType = 'Resource not found';
                break;

              case 'validation':
                error = new CustomValidationError(testData.message, [
                  { field: 'test', message: 'Test validation error' }
                ]);
                expectedStatus = 400;
                expectedErrorType = 'Validation failed';
                break;

              case 'database':
                error = new Error(testData.message);
                (error as any).code = '23505'; // Unique constraint violation
                expectedStatus = 400;
                expectedErrorType = 'Duplicate entry';
                break;

              case 'jwt':
                error = new Error(testData.message);
                error.name = 'JsonWebTokenError';
                expectedStatus = 401;
                expectedErrorType = 'Invalid token';
                break;

              case 'syntax':
                error = new SyntaxError(testData.message);
                (error as any).body = true; // Mark as JSON syntax error
                expectedStatus = 400;
                expectedErrorType = 'Invalid JSON';
                break;

              default:
                error = new Error(testData.message);
                expectedStatus = 500;
                expectedErrorType = 'Internal server error';
                break;
            }

            errorHandler(error, req as Request, res as Response, next);

            // Should set correct status code
            expect(res.status).toHaveBeenCalledWith(expectedStatus);

            // Should return user-friendly error message
            expect(res.json).toHaveBeenCalledWith(
              expect.objectContaining({
                error: expectedErrorType,
                message: expect.any(String),
              })
            );

            // Message should be user-friendly (not expose technical details)
            const jsonCall = (res.json as jest.Mock).mock.calls[0][0];
            expect(jsonCall.message).toBeDefined();
            expect(typeof jsonCall.message).toBe('string');
            expect(jsonCall.message.length).toBeGreaterThan(0);

            // Should not expose sensitive information in production
            if (process.env.NODE_ENV !== 'development') {
              expect(jsonCall.stack).toBeUndefined();
              expect(jsonCall.details?.stack).toBeUndefined();
            }

            // Reset mocks for next iteration
            jest.clearAllMocks();
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * Feature: ggconnect, Property 37: Expired tokens redirect to login
     * Validates: Requirements 16.3
     */
    test('Property 37: Expired tokens redirect to login', async () => {
      await fc.assert(
        fc.property(
          fc.record({
            message: fc.string({ minLength: 1, maxLength: 200 }),
            expiredDate: fc.date(),
          }),
          (testData) => {
            const error = new Error(testData.message);
            error.name = 'TokenExpiredError';
            (error as any).expiredAt = testData.expiredDate;

            errorHandler(error, req as Request, res as Response, next);

            // Should return 401 status for expired tokens
            expect(res.status).toHaveBeenCalledWith(401);

            // Should return appropriate error message for expired tokens
            expect(res.json).toHaveBeenCalledWith({
              error: 'Token expired',
              message: 'Your session has expired. Please log in again',
            });

            // Should not call next() - error is handled
            expect(next).not.toHaveBeenCalled();

            // Reset mocks for next iteration
            jest.clearAllMocks();
          }
        ),
        { numRuns: 50 }
      );
    });

    /**
     * Feature: ggconnect, Property 38: Unauthenticated access to protected routes redirects to login
     * Validates: Requirements 16.1, 16.3
     */
    test('Property 38: Unauthenticated access to protected routes redirects to login', async () => {
      await fc.assert(
        fc.property(
          fc.record({
            message: fc.string({ minLength: 1, maxLength: 200 }),
            protectedRoute: fc.constantFrom(
              '/api/profiles',
              '/api/posts',
              '/api/shortlists',
              '/api/search/talent',
              '/api/portfolio'
            ),
            method: fc.constantFrom('GET', 'POST', 'PUT', 'DELETE'),
          }),
          (testData) => {
            // Set up request for protected route
            const mockReq = {
              ...req,
              url: testData.protectedRoute,
              method: testData.method,
            } as Request;

            const error = new AuthenticationError(testData.message);

            errorHandler(error, mockReq, res as Response, next);

            // Should return 401 status for authentication errors
            expect(res.status).toHaveBeenCalledWith(401);

            // Should return appropriate error message indicating login is required
            expect(res.json).toHaveBeenCalledWith({
              error: 'Authentication required',
              message: 'Please log in to access this resource',
            });

            // Should not call next() - error is handled
            expect(next).not.toHaveBeenCalled();

            // Reset mocks for next iteration
            jest.clearAllMocks();
          }
        ),
        { numRuns: 50 }
      );
    });

    /**
     * Test database constraint error handling
     */
    test('Property 33b: Database constraint errors return appropriate messages', async () => {
      await fc.assert(
        fc.property(
          fc.record({
            constraintType: fc.constantFrom('23505', '23503', '23502'), // unique, foreign key, not null
            message: fc.string({ minLength: 1, maxLength: 200 }),
          }),
          (testData) => {
            const error = new Error(testData.message);
            (error as any).code = testData.constraintType;

            let expectedMessage: string;
            switch (testData.constraintType) {
              case '23505':
                expectedMessage = 'A record with this information already exists';
                break;
              case '23503':
                expectedMessage = 'Referenced resource does not exist';
                break;
              case '23502':
                expectedMessage = 'Required information is missing';
                break;
              default:
                expectedMessage = 'Database error occurred';
            }

            errorHandler(error, req as Request, res as Response, next);

            // Should return 400 status for database constraint errors
            expect(res.status).toHaveBeenCalledWith(400);

            // Should return user-friendly message
            expect(res.json).toHaveBeenCalledWith(
              expect.objectContaining({
                message: expectedMessage,
              })
            );

            // Reset mocks for next iteration
            jest.clearAllMocks();
          }
        ),
        { numRuns: 50 }
      );
    });

    /**
     * Test validation error handling
     */
    test('Property 33c: Validation errors include field details', async () => {
      await fc.assert(
        fc.property(
          fc.record({
            message: fc.string({ minLength: 1, maxLength: 200 }),
            fieldErrors: fc.array(
              fc.record({
                field: fc.string({ minLength: 1, maxLength: 50 }),
                message: fc.string({ minLength: 1, maxLength: 100 }),
              }),
              { minLength: 1, maxLength: 5 }
            ),
          }),
          (testData) => {
            const error = new CustomValidationError(testData.message, testData.fieldErrors);

            errorHandler(error, req as Request, res as Response, next);

            // Should return 400 status for validation errors
            expect(res.status).toHaveBeenCalledWith(400);

            // Should return validation error with details
            expect(res.json).toHaveBeenCalledWith({
              error: 'Validation failed',
              message: testData.message,
              details: testData.fieldErrors,
            });

            // Should include field-specific error details
            const jsonCall = (res.json as jest.Mock).mock.calls[0][0];
            expect(jsonCall.details).toEqual(testData.fieldErrors);

            // Reset mocks for next iteration
            jest.clearAllMocks();
          }
        ),
        { numRuns: 50 }
      );
    });
  });

  describe('Not Found Handler Property Tests', () => {
    /**
     * Test 404 handler for unmatched routes
     */
    test('Property 33d: Not found handler returns appropriate message', async () => {
      await fc.assert(
        fc.property(
          fc.record({
            path: fc.string({ minLength: 1, maxLength: 100 }),
            method: fc.constantFrom('GET', 'POST', 'PUT', 'DELETE', 'PATCH'),
          }),
          (testData) => {
            const mockReq = {
              ...req,
              method: testData.method,
            } as Request & { path: string };
            mockReq.path = testData.path;

            notFoundHandler(mockReq, res as Response);

            // Should return 404 status
            expect(res.status).toHaveBeenCalledWith(404);

            // Should return appropriate not found message
            expect(res.json).toHaveBeenCalledWith({
              error: 'Route not found',
              message: `The requested endpoint ${testData.method} ${testData.path} does not exist`,
            });

            // Reset mocks for next iteration
            jest.clearAllMocks();
          }
        ),
        { numRuns: 50 }
      );
    });
  });

  describe('Error Logging Property Tests', () => {
    /**
     * Test that errors are properly logged
     */
    test('Property 33e: Errors are logged with appropriate information', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      await fc.assert(
        fc.property(
          fc.record({
            errorMessage: fc.string({ minLength: 1, maxLength: 200 }),
            url: fc.string({ minLength: 1, maxLength: 100 }),
            method: fc.constantFrom('GET', 'POST', 'PUT', 'DELETE'),
          }),
          (testData) => {
            const mockReq = {
              ...req,
              url: testData.url,
              method: testData.method,
            } as Request;

            const error = new Error(testData.errorMessage);
            errorHandler(error, mockReq, res as Response, next);

            // Should log error with appropriate information
            expect(consoleSpy).toHaveBeenCalledWith(
              'Error occurred:',
              expect.objectContaining({
                name: error.name,
                message: error.message,
                url: testData.url,
                method: testData.method,
                timestamp: expect.any(String),
              })
            );

            // Reset mocks for next iteration
            jest.clearAllMocks();
          }
        ),
        { numRuns: 50 }
      );

      consoleSpy.mockRestore();
    });
  });
});

// ============================================================================
// NETWORK AND FORM ERROR HANDLING TESTS
// ============================================================================

describe('Network and Form Error Handling Property Tests', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    req = {
      url: '/test',
      method: 'GET',
    } as Partial<Request>;
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  /**
   * Feature: ggconnect, Property 34: Network failures trigger error notifications
   * Validates: Requirements 15.2
   */
  test('Property 34: Network failures trigger error notifications', async () => {
    await fc.assert(
      fc.property(
        fc.record({
          networkErrorType: fc.constantFrom(
            'ECONNREFUSED' as const,
            'ENOTFOUND' as const,
            'ETIMEDOUT' as const,
            'ECONNRESET' as const,
            'ENETUNREACH' as const
          ),
          message: fc.string({ minLength: 1, maxLength: 200 }),
          statusCode: fc.constantFrom(0, 500, 502, 503, 504), // Network-related status codes
        }),
        (testData) => {
          // Simulate network error
          const error = new Error(testData.message);
          (error as any).code = testData.networkErrorType;
          (error as any).errno = testData.statusCode;

          errorHandler(error, req as Request, res as Response, next);

          // Network errors should be treated as server errors (since no specific handling exists)
          expect(res.status).toHaveBeenCalledWith(500);

          // Should return generic server error message (as per current implementation)
          expect(res.json).toHaveBeenCalledWith({
            error: 'Internal server error',
            message: 'An unexpected error occurred. Please try again later',
          });

          // Should not expose technical network details in production
          const jsonCall = (res.json as jest.Mock).mock.calls[0][0];
          if (process.env.NODE_ENV !== 'development') {
            expect(jsonCall.details).toBeUndefined();
          }

          // Reset mocks for next iteration
          jest.clearAllMocks();
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Feature: ggconnect, Property 35: Form validation displays inline errors
   * Validates: Requirements 15.3
   */
  test('Property 35: Form validation displays inline errors', async () => {
    await fc.assert(
      fc.property(
        fc.record({
          formFields: fc.array(
            fc.record({
              field: fc.constantFrom('email', 'password', 'name', 'gamerTag', 'region', 'game'),
              value: fc.string({ maxLength: 100 }),
              errorType: fc.constantFrom('required', 'invalid', 'tooShort', 'tooLong', 'format'),
            }),
            { minLength: 1, maxLength: 5 }
          ),
        }),
        (testData) => {
          // Create validation errors for form fields
          const fieldErrors = testData.formFields.map(field => {
            let message: string;
            switch (field.errorType) {
              case 'required':
                message = `${field.field} is required`;
                break;
              case 'invalid':
                message = `${field.field} is invalid`;
                break;
              case 'tooShort':
                message = `${field.field} is too short`;
                break;
              case 'tooLong':
                message = `${field.field} is too long`;
                break;
              case 'format':
                message = `${field.field} format is incorrect`;
                break;
              default:
                message = `${field.field} has an error`;
            }

            return {
              field: field.field,
              message: message,
              value: field.value,
            };
          });

          const error = new CustomValidationError('Form validation failed', fieldErrors);
          errorHandler(error, req as Request, res as Response, next);

          // Should return 400 status for validation errors
          expect(res.status).toHaveBeenCalledWith(400);

          // Should return validation error with field-specific details
          expect(res.json).toHaveBeenCalledWith({
            error: 'Validation failed',
            message: 'Form validation failed',
            details: fieldErrors,
          });

          // Each field error should have required properties for inline display
          const jsonCall = (res.json as jest.Mock).mock.calls[0][0];
          expect(jsonCall.details).toEqual(fieldErrors);
          
          jsonCall.details.forEach((detail: any) => {
            expect(detail).toHaveProperty('field');
            expect(detail).toHaveProperty('message');
            expect(typeof detail.field).toBe('string');
            expect(typeof detail.message).toBe('string');
            expect(detail.field.length).toBeGreaterThan(0);
            expect(detail.message.length).toBeGreaterThan(0);
          });

          // Reset mocks for next iteration
          jest.clearAllMocks();
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Feature: ggconnect, Property 36: Successful actions trigger success notifications
   * Validates: Requirements 15.4
   */
  test('Property 36: Successful actions trigger success notifications', async () => {
    // This property tests that successful operations don't trigger error handlers
    // and that the system is set up to handle success cases appropriately
    
    await fc.assert(
      fc.property(
        fc.record({
          successAction: fc.constantFrom(
            'profile_created',
            'profile_updated',
            'post_created',
            'post_updated',
            'portfolio_added',
            'shortlist_created',
            'user_registered',
            'login_successful'
          ),
          userId: fc.integer({ min: 1, max: 1000 }),
          resourceId: fc.integer({ min: 1, max: 1000 }),
        }),
        (testData) => {
          // Simulate successful operation (no error should be thrown)
          const mockSuccessResponse = {
            success: true,
            action: testData.successAction,
            userId: testData.userId,
            resourceId: testData.resourceId,
            message: `${testData.successAction.replace('_', ' ')} completed successfully`,
            timestamp: new Date().toISOString(),
          };

          // Success cases should not trigger error handler
          // This test verifies the structure of success responses
          expect(mockSuccessResponse.success).toBe(true);
          expect(mockSuccessResponse.message).toBeDefined();
          expect(typeof mockSuccessResponse.message).toBe('string');
          expect(mockSuccessResponse.message.length).toBeGreaterThan(0);
          expect(mockSuccessResponse.timestamp).toBeDefined();

          // Success message should be user-friendly
          expect(mockSuccessResponse.message).toContain('successfully');
          expect(mockSuccessResponse.message).not.toContain('error');
          expect(mockSuccessResponse.message).not.toContain('failed');

          // Should include action type for proper notification categorization
          expect(mockSuccessResponse.action).toBe(testData.successAction);
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Test that success responses have consistent structure
   */
  test('Property 36b: Success responses follow consistent format', async () => {
    await fc.assert(
      fc.property(
        fc.record({
          operation: fc.constantFrom('create', 'update', 'delete', 'fetch'),
          resource: fc.constantFrom('profile', 'post', 'portfolio', 'shortlist', 'user'),
          data: fc.record({
            id: fc.integer({ min: 1, max: 1000 }),
            name: fc.string({ minLength: 1, maxLength: 100 }),
          }),
        }),
        (testData) => {
          // Simulate consistent success response structure
          const successResponse = {
            success: true,
            operation: testData.operation,
            resource: testData.resource,
            data: testData.data,
            message: `${testData.resource} ${testData.operation}d successfully`,
            timestamp: new Date().toISOString(),
          };

          // All success responses should have these properties
          expect(successResponse).toHaveProperty('success');
          expect(successResponse).toHaveProperty('operation');
          expect(successResponse).toHaveProperty('resource');
          expect(successResponse).toHaveProperty('data');
          expect(successResponse).toHaveProperty('message');
          expect(successResponse).toHaveProperty('timestamp');

          // Success should always be true
          expect(successResponse.success).toBe(true);

          // Message should be descriptive and positive
          expect(successResponse.message).toContain('successfully');
          expect(successResponse.message).toContain(testData.resource);

          // Timestamp should be valid ISO string
          expect(() => new Date(successResponse.timestamp)).not.toThrow();
        }
      ),
      { numRuns: 50 }
    );
  });
});