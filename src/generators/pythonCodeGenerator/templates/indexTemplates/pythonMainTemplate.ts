import { MetaDataInterface, StorageType, DatabaseType } from "@/interfaces";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { toSnakeCase } from "@/generators/pythonCodeGenerator/utils/normalise";

/**
 * Generates the content for the main.py file, which is the
 * entry point for the FastAPI application.
 */
export const pythonMainTemplate = (
  models: ModelInterface[],
  metaData: MetaDataInterface
): string => {
  const modelRouterImports = models
    .map(
      (model) =>
        `from src.routes.${toSnakeCase(model.name)}_routes import router as ${toSnakeCase(model.name)}_router`
    )
    .join("\n");

  const modelRouterIncludes = models
    .map(
      (model) => `app.include_router(${toSnakeCase(model.name)}_router)`
    )
    .join("\n");

  const authImport = metaData.authentication ? `from src.routes.auth_routes import router as auth_router` : "";
  const authInclude = metaData.authentication ? `app.include_router(auth_router)` : "";

  return `from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Initialize logging if enabled
LOGGING_ENABLED = os.getenv("LOGGING_ENABLED", "true").lower() == "true"
if LOGGING_ENABLED:
    from src.utils.logger_config import setup_logging
    setup_logging(
        log_dir=os.getenv("LOG_DIR", "logs"),
        log_file=os.getenv("LOG_FILE", "app.log"),
        log_level=os.getenv("LOG_LEVEL", "INFO"),
        enabled=True
    )

# Import routers for models and authentication
${modelRouterImports}
${authImport}

# Initialize the FastAPI app
app = FastAPI(
    title="Generated FastAPI App",
    description="This is an auto-generated API from your schema.",
    version="1.0.0"
)

# CORS Middleware Configuration
# Allows requests from all origins, methods, and headers.
# Update this in production for better security.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Or specify your frontend URL e.g., ["http://localhost:3000"]
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Health check endpoint
@app.get("/health", tags=["Health"])
def read_root():
    return {"status": "ok"}

# Include all the generated routers
${modelRouterIncludes}
${authInclude}

# Example of how to run the app using uvicorn
# You would typically run this from the command line: uvicorn main:app --reload
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
`;
};
