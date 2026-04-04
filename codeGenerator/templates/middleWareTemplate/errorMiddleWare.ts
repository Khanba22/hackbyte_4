export const errorMiddleWareTemplate = `
import express from "express"

export const errorMiddleWare = 
  (
    err: Error,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    console.error(\`Error: \${err.message}\`, { stack: err.stack });
    res.status(500).json({
      error: {
        message:
          process.env.NODE_ENV === "production"
            ? "Internal server error"
            : err.message,
      },
    });
  }

`