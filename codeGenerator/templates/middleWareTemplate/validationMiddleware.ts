export const validationMiddlewareTemplate = `

import { Request, Response, NextFunction } from "express";
import { ZodError, ZodSchema } from "zod";

export const validateRequest = (schema: ZodSchema) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await schema.parseAsync(req.body);
      next();
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        res
          .status(400)
          .json({ error: "Validation failed", details: error.errors });
      } else {
        res
          .status(400)
          .json({
            error: "Validation Failed",
            details: "Internal Server Error",
          });
      }
    }
  };
};

      
`;
