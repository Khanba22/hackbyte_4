export const fileUploadMiddlewareTemplate = `
import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { uploadFile } from '../services/fileService';

// Configure multer with proper error handling
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 5 // Maximum 5 files per request
  },
  fileFilter: (req, file, cb) => {
    // Allow common file types
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt/;
    const extname = allowedTypes.test(file.originalname.toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images, PDFs, and documents are allowed.'));
    }
  }
});

export const fileUploadMiddleware = [
  upload.any(),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const files = req.files as Express.Multer.File[];

      if (!files || files.length === 0) {
        return next();
      }

      const fileMap: Record<string, string | string[]> = {};

      for (const file of files) {
        try {
          const uri = await uploadFile(file);

          if (file.fieldname in fileMap) {
            const current = fileMap[file.fieldname];
            fileMap[file.fieldname] = Array.isArray(current) ? [...current, uri] : [current as string, uri];
          } else {
            fileMap[file.fieldname] = uri;
          }
        } catch (fileError) {
          console.error(\`Error uploading file \${file.originalname}:\`, fileError);
          // Continue with other files, but log the error
        }
      }

      // Add file URLs to request body
      for (const key of Object.keys(fileMap)) {
        req.body[key] = fileMap[key];
      }
      
      next();
    } catch (err) {
      console.error('File upload error:', err);
      res.status(500).json({ 
        success: false,
        error: 'File upload failed',
        message: err instanceof Error ? err.message : 'Unknown error occurred'
      });
    }
  }
];

// Error handling middleware for multer
export const handleMulterError = (err: any, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File too large',
        message: 'File size must be less than 10MB'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: 'Too many files',
        message: 'Maximum 5 files allowed per request'
      });
    }
  }
  
  if (err.message.includes('Invalid file type')) {
    return res.status(400).json({
      success: false,
      error: 'Invalid file type',
      message: err.message
    });
  }
  
  next(err);
};
`