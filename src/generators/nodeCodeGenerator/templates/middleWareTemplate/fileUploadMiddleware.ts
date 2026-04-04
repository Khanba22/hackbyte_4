export const fileUploadMiddlewareTemplate = `import { Request, Response, NextFunction } from "express";
import multer, { FileFilterCallback } from "multer";
import fileService from "@/src/services/FileService";
import logger from "@/src/utils/logger";

/**
 * File upload configuration
 */
const FILE_SIZE_LIMIT = 10 * 1024 * 1024; // 10MB
const MAX_FILES = 5;
const ALLOWED_FILE_TYPES = /jpeg|jpg|png|gif|pdf|doc|docx|txt|xlsx|xls|csv/;

/**
 * File filter to validate file types
 */
const fileFilter = (
  req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
): void => {
  const extname = ALLOWED_FILE_TYPES.test(
    file.originalname.toLowerCase().split(".").pop() || ""
  );
  const mimetype = ALLOWED_FILE_TYPES.test(file.mimetype);

  if (mimetype && extname) {
    cb(null, true);
  } else {
    cb(
      new Error(
        \`Invalid file type for \${file.originalname}. Only images, PDFs, and documents are allowed.\`
      )
    );
  }
};

/**
 * Multer configuration
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: FILE_SIZE_LIMIT,
    files: MAX_FILES,
  },
  fileFilter,
});

/**
 * File upload result interface
 */
interface FileUploadResult {
  fieldName: string;
  url: string;
  originalName: string;
  size: number;
  mimetype: string;
}

/**
 * Extended request with file upload results
 */
export interface FileUploadRequest extends Request {
  fileUrls?: Record<string, string | string[]>;
  uploadResults?: FileUploadResult[];
}

/**
 * File upload middleware chain
 */
export const fileUploadMiddleware = [
  upload.any(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const files = req.files as Express.Multer.File[];

      if (!files || files.length === 0) {
        next();
        return;
      }

      const fileMap: Record<string, string | string[]> = {};
      const uploadResults: FileUploadResult[] = [];
      const errors: string[] = [];

      // Process all uploaded files
      for (const file of files) {
        try {
          const fileUrl = await fileService.uploadFile(file);

          // Track upload result
          uploadResults.push({
            fieldName: file.fieldname,
            url: fileUrl,
            originalName: file.originalname,
            size: file.size,
            mimetype: file.mimetype,
          });

          // Handle multiple files with same field name
          if (file.fieldname in fileMap) {
            const current = fileMap[file.fieldname];
            fileMap[file.fieldname] = Array.isArray(current)
              ? [...current, fileUrl]
              : [current as string, fileUrl];
          } else {
            fileMap[file.fieldname] = fileUrl;
          }
        } catch (fileError) {
          const errorMessage = \`Failed to upload \${file.originalname}: \${
            fileError instanceof Error ? fileError.message : "Unknown error"
          }\`;
          errors.push(errorMessage);
          logger.error(errorMessage, fileError);
        }
      }

      // If all files failed to upload, return error
      if (errors.length === files.length) {
        res.status(500).json({
          success: false,
          error: "File upload failed",
          message: "All files failed to upload",
          details: errors,
        });
        return;
      }

      // Add file URLs to request body
      for (const [key, value] of Object.entries(fileMap)) {
        req.body[key] = value;
      }

      // Attach metadata to request
      (req as FileUploadRequest).fileUrls = fileMap;
      (req as FileUploadRequest).uploadResults = uploadResults;

      // Log partial failures
      if (errors.length > 0) {
        logger.warn(\`Partial file upload failure: \${errors.length}/\${files.length} files failed\`);
      }

      next();
    } catch (error) {
      logger.error("File upload middleware error:", error);
      res.status(500).json({
        success: false,
        error: "File upload failed",
        message:
          error instanceof Error ? error.message : "Unknown error occurred",
      });
    }
  },
];

/**
 * Multer error handling middleware
 */
export const handleMulterError = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      res.status(400).json({
        success: false,
        error: "File too large",
        message: \`File size must be less than \${FILE_SIZE_LIMIT / (1024 * 1024)}MB\`,
      });
      return;
    }

    if (err.code === "LIMIT_FILE_COUNT") {
      res.status(400).json({
        success: false,
        error: "Too many files",
        message: \`Maximum \${MAX_FILES} files allowed per request\`,
      });
      return;
    }

    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      res.status(400).json({
        success: false,
        error: "Unexpected field",
        message: \`Unexpected file field: \${err.field}\`,
      });
      return;
    }

    res.status(400).json({
      success: false,
      error: "File upload error",
      message: err.message,
    });
    return;
  }

  if (err.message && err.message.includes("Invalid file type")) {
    res.status(400).json({
      success: false,
      error: "Invalid file type",
      message: err.message,
    });
    return;
  }

  next(err);
};
`;
