export const fileHandlingMiddlewareTemplate = `from fastapi import UploadFile, HTTPException, status
import shutil
import os
from pathlib import Path

# Configuration
UPLOAD_DIR = Path("./uploads")
FILE_SIZE_LIMIT = 10 * 1024 * 1024  # 10MB
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".pdf", ".txt"}

def setup_file_handling():
    """Create the upload directory if it doesn't exist."""
    UPLOAD_DIR.mkdir(exist_ok=True)

async def save_upload_file(upload_file: UploadFile) -> str:
    """
    Validates and saves an uploaded file locally.
    In a real application, this would be replaced with a cloud storage service.
    
    Returns the path to the saved file.
    """
    if not upload_file:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No file provided.")

    # Validate file size
    if upload_file.size > FILE_SIZE_LIMIT:
        raise HTTPException(status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail=f"File size exceeds the limit of {FILE_SIZE_LIMIT / (1024*1024)}MB.")

    # Validate file extension
    file_extension = Path(upload_file.filename).suffix.lower()
    if file_extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"File type '{file_extension}' is not allowed.")

    try:
        # Create a safe filename (in a real app, use UUIDs to avoid conflicts)
        safe_filename = f"{Path(upload_file.filename).stem}_{os.urandom(4).hex()}{file_extension}"
        destination_path = UPLOAD_DIR / safe_filename
        
        with destination_path.open("wb") as buffer:
            shutil.copyfileobj(upload_file.file, buffer)
            
        # Return the path or URL where the file is stored
        # For local storage, this is just the file path
        return str(destination_path)
    
    finally:
        upload_file.file.close()

`;