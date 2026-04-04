export const validationMiddlewareTemplate = `import { Request, Response, NextFunction } from "express";
import { ZodError, ZodSchema, ZodIssue } from "zod";
import logger from "@/src/utils/logger";

/**
 * Validation error detail interface
 */
interface ValidationErrorDetail {
  field: string;
  message: string;
  code: string;
}

/**
 * Validation error response interface
 */
interface ValidationErrorResponse {
  success: false;
  error: string;
  message: string;
  details: ValidationErrorDetail[];
}

/**
 * Formats Zod errors into a more readable structure
 */
const formatZodErrors = (errors: ZodIssue[]): ValidationErrorDetail[] => {
  return errors.map((error) => ({
    field: error.path.join("."),
    message: error.message,
    code: error.code,
  }));
};

/**
 * Request validation target
 */
type ValidationTarget = "body" | "query" | "params";

/**
 * Validates request data against a Zod schema
 * @param schema - Zod schema to validate against
 * @param target - Which part of the request to validate (body, query, or params)
 */
export const validateRequest = (
  schema: ZodSchema,
  target: ValidationTarget = "body"
) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      // Select the target data to validate
      const dataToValidate = req[target];

      // Parse and validate the data
      const validatedData = await schema.parseAsync(dataToValidate);

      // Replace the request data with validated and typed data
      req[target] = validatedData;

      next();
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        const formattedErrors = formatZodErrors(error.errors);
        
        const errorResponse: ValidationErrorResponse = {
          success: false,
          error: "Validation failed",
          message: \`Invalid \${target} data\`,
          details: formattedErrors,
        };

        res.status(400).json(errorResponse);
        return;
      }

      // Handle unexpected errors
      logger.error("Validation middleware error:", error);
      res.status(500).json({
        success: false,
        error: "Validation error",
        message: "An unexpected error occurred during validation",
        details: [],
      });
    }
  };
};

/**
 * Validates multiple request targets
 */
export const validateMultiple = (validations: {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const allErrors: ValidationErrorDetail[] = [];

      // Validate body
      if (validations.body) {
        try {
          req.body = await validations.body.parseAsync(req.body);
        } catch (error) {
          if (error instanceof ZodError) {
            allErrors.push(...formatZodErrors(error.errors));
          }
        }
      }

      // Validate query
      if (validations.query) {
        try {
          req.query = await validations.query.parseAsync(req.query);
        } catch (error) {
          if (error instanceof ZodError) {
            allErrors.push(...formatZodErrors(error.errors));
          }
        }
      }

      // Validate params
      if (validations.params) {
        try {
          req.params = await validations.params.parseAsync(req.params);
        } catch (error) {
          if (error instanceof ZodError) {
            allErrors.push(...formatZodErrors(error.errors));
          }
        }
      }

      // If there are any errors, return them
      if (allErrors.length > 0) {
        const errorResponse: ValidationErrorResponse = {
          success: false,
          error: "Validation failed",
          message: "Request validation failed",
          details: allErrors,
        };

        res.status(400).json(errorResponse);
        return;
      }

      next();
    } catch (error) {
      logger.error("Multiple validation middleware error:", error);
      res.status(500).json({
        success: false,
        error: "Validation error",
        message: "An unexpected error occurred during validation",
        details: [],
      });
    }
  };
};
`;
