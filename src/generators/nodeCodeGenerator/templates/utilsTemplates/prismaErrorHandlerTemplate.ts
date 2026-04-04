export const prismaErrorHandlerTemplate = `import { Response } from 'express';
import { Prisma } from "@/src/prisma/generated/prisma/client";
import logger from "@/src/utils/logger";

export function handlePrismaError(error: unknown, res: Response, operation: string, entityName: string): void {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case 'P2002': {
        const target = (error.meta?.target as string[])?.join(', ') || 'field';
        res.status(409).json({
          success: false,
          message: \`\${entityName} with this \${target} already exists\`,
          error: \`Unique constraint failed on: \${target}\`
        });
        return;
      }
      case 'P2003': {
        const field = (error.meta?.field_name as string) || 'reference';
        res.status(400).json({
          success: false,
          message: \`Invalid reference: \${field}\`,
          error: \`Foreign key constraint failed on: \${field}\`
        });
        return;
      }
      case 'P2025': {
        res.status(404).json({
          success: false,
          message: \`\${entityName} not found\`,
          error: 'Record to update/delete does not exist'
        });
        return;
      }
      case 'P2014': {
        res.status(400).json({
          success: false,
          message: 'Required relation is missing',
          error: error.message
        });
        return;
      }
      default: {
        res.status(400).json({
          success: false,
          message: \`Database constraint error during \${operation}\`,
          error: error.message
        });
        return;
      }
    }
  }
  
  if (error instanceof Prisma.PrismaClientValidationError) {
    res.status(400).json({
      success: false,
      message: 'Invalid data provided',
      error: error.message
    });
    return;
  }
  
  logger.error(\`Failed to \${operation} \${entityName}:\`, error);
  
  res.status(500).json({
    success: false,
    message: \`Failed to \${operation} \${entityName}\`,
    error: error instanceof Error ? error.message : undefined
  });
}
`;
