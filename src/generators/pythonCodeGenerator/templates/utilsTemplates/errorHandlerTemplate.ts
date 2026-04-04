export const pythonErrorHandlerTemplate = `from typing import Any, Callable
from fastapi import Request, Response, HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError, IntegrityError, NoResultFound
from fastapi.exceptions import RequestValidationError
from src.utils.logger_config import get_logger

logger = get_logger(__name__)

def handle_api_error(func: Callable) -> Callable:
    """
    Decorator to wrap API route handlers (or controller methods) 
    and standardize SQLAlchemy/Pydantic error responses.
    """
    async def wrapper(*args, **kwargs):
        try:
            return await func(*args, **kwargs)
        except IntegrityError as e:
            logger.error(f"Integrity Error: {str(e)}")
            error_msg = str(e.orig) if e.orig else str(e)
            error_msg_lower = error_msg.lower()
            
            # Check for unique constraint violations
            if any(keyword in error_msg_lower for keyword in ["unique constraint", "duplicate key", "unique violation"]):
                return JSONResponse(
                    status_code=409,
                    content={
                        "success": False,
                        "message": "Resource already exists",
                        "error": "Unique constraint violation"
                    }
                )
            # Check for foreign key constraint violations (multiple patterns)
            elif any(keyword in error_msg_lower for keyword in [
                "foreign key constraint", 
                "foreign key violation",
                "violates foreign key",
                "referential integrity",
                "invalid foreign key",
                "no matching row",
                "cannot add or update",
                "constraint failed"
            ]):
                return JSONResponse(
                    status_code=400,
                    content={
                        "success": False,
                        "message": "Invalid reference to related resource",
                        "error": "Foreign key constraint violation"
                    }
                )
            else:
                # For other integrity errors, return 400 (bad request) instead of 500
                return JSONResponse(
                    status_code=400,
                    content={
                        "success": False,
                        "message": "Database constraint violation",
                        "error": "Invalid data provided"
                    }
                )
        
        except NoResultFound:
            return JSONResponse(
                status_code=404,
                content={
                    "success": False,
                    "message": "Resource not found",
                    "error": "The requested resource does not exist"
                }
            )
            
        except SQLAlchemyError as e:
            logger.error(f"Database Error: {str(e)}")
            error_msg = str(e).lower()
            
            # Check if this might be a foreign key or constraint error that wasn't caught as IntegrityError
            if any(keyword in error_msg for keyword in [
                "foreign key",
                "constraint",
                "invalid",
                "not found",
                "does not exist",
                "no such",
                "referential"
            ]):
                return JSONResponse(
                    status_code=400,
                    content={
                        "success": False,
                        "message": "Invalid reference to related resource",
                        "error": "The referenced resource does not exist"
                    }
                )
            
            return JSONResponse(
                status_code=500,
                content={
                    "success": False,
                    "message": "Internal Database Error",
                    "error": "An unexpected database error occurred"
                }
            )
            
        except Exception as e:
            logger.error(f"Unexpected Error: {str(e)}")
            error_msg = str(e).lower()
            
            # Check if this might be a validation or reference error
            if any(keyword in error_msg for keyword in [
                "foreign key",
                "constraint",
                "invalid",
                "not found",
                "does not exist",
                "no such",
                "referential",
                "invalid reference",
                "invalid id"
            ]):
                return JSONResponse(
                    status_code=400,
                    content={
                        "success": False,
                        "message": "Invalid reference to related resource",
                        "error": "The referenced resource does not exist"
                    }
                )
            
            return JSONResponse(
                status_code=500,
                content={
                    "success": False,
                    "message": "An unexpected error occurred",
                    "error": "An internal server error occurred"
                }
            )
    return wrapper

# Optional: Synchronous version if controllers are not async
def handle_sync_api_error(func: Callable) -> Callable:
    def wrapper(*args, **kwargs):
        try:
            return func(*args, **kwargs)
        except IntegrityError as e:
            logger.error(f"Integrity Error: {str(e)}")
            error_msg = str(e.orig) if e.orig else str(e)
            error_msg_lower = error_msg.lower()
            
            # Check for unique constraint violations
            if any(keyword in error_msg_lower for keyword in ["unique constraint", "duplicate key", "unique violation"]):
                raise HTTPException(
                    status_code=409,
                    detail="Resource already exists"
                )
            # Check for foreign key constraint violations (multiple patterns)
            elif any(keyword in error_msg_lower for keyword in [
                "foreign key constraint", 
                "foreign key violation",
                "violates foreign key",
                "referential integrity",
                "invalid foreign key",
                "no matching row",
                "cannot add or update",
                "constraint failed"
            ]):
                raise HTTPException(
                    status_code=400,
                    detail="Invalid reference to related resource"
                )
            else:
                # For other integrity errors, return 400 (bad request) instead of 500
                raise HTTPException(
                    status_code=400,
                    detail="Database constraint violation"
                )
        except HTTPException:
            # Re-raise HTTPExceptions as-is
            raise
        except SQLAlchemyError as e:
            logger.error(f"Database Error: {str(e)}")
            error_msg = str(e).lower()
            
            # Check if this might be a foreign key or constraint error
            if any(keyword in error_msg for keyword in [
                "foreign key",
                "constraint",
                "invalid",
                "not found",
                "does not exist",
                "no such",
                "referential"
            ]):
                raise HTTPException(
                    status_code=400,
                    detail="Invalid reference to related resource"
                )
            
            raise HTTPException(
                status_code=500,
                detail="Internal Database Error"
            )
        except Exception as e:
            logger.exception("Error in controller")
            error_msg = str(e).lower()
            
            # Check if this might be a validation or reference error
            if any(keyword in error_msg for keyword in [
                "foreign key",
                "constraint",
                "invalid",
                "not found",
                "does not exist",
                "no such",
                "referential",
                "invalid reference",
                "invalid id"
            ]):
                raise HTTPException(
                    status_code=400,
                    detail="Invalid reference to related resource"
                )
            
            raise HTTPException(
                status_code=500,
                detail="An unexpected error occurred"
            )
    return wrapper
`;
