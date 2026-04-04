export const errorHandlersMiddlewareTemplate = `from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

class AppError(Exception):
    """Custom exception class to be used for application-specific errors."""
    def __init__(self, message: str, status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR):
        self.message = message
        self.status_code = status_code

def setup_error_handlers(app: FastAPI):
    """Adds custom exception handlers to the FastAPI app instance."""

    @app.exception_handler(AppError)
    async def app_exception_handler(request: Request, exc: AppError):
        """Handler for custom AppError."""
        return JSONResponse(
            status_code=exc.status_code,
            content={"success": False, "error": "Application Error", "message": exc.message},
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        """Handler for Pydantic's validation errors."""
        # Reformat Pydantic's error details for a cleaner response
        details = []
        for error in exc.errors():
            details.append({
                "field": ".".join(str(loc) for loc in error["loc"]),
                "message": error["msg"],
                "code": error["type"],
            })
        
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "success": False,
                "error": "Validation Failed",
                "message": "Invalid request data",
                "details": details,
            },
        )

    @app.exception_handler(Exception)
    async def generic_exception_handler(request: Request, exc: Exception):
        """Handler for all other unhandled exceptions."""
        # In a production environment, you might want to log this error
        # and return a more generic message.
        print(f"Unhandled exception: {exc}")
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "success": False,
                "error": "Internal Server Error",
                "message": "An unexpected error occurred on the server.",
            },
        )
`;