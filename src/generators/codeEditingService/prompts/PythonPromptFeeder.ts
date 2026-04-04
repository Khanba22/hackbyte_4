/**
 * PythonPromptFeeder - Python/FastAPI specific prompt generation
 * Implements language-specific conventions for Python backend development
 */

import { EntityCategory } from '@/interfaces/codeeditingservice/EntityInterfaces';
import { Runtime } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';
import { 
  PromptFeeder, 
  FolderConventions, 
  NamingConventions, 
  ImportPatterns,
  FileNamingPatterns
} from './PromptFeeder';

/**
 * PythonPromptFeeder - Python/FastAPI specific implementation
 */
export class PythonPromptFeeder extends PromptFeeder {
  constructor() {
    super(Runtime.PYTHON);
  }

  /**
   * Get folder structure conventions for Python/FastAPI
   */
  getFolderConventions(): FolderConventions {
    return {
      services: 'src/services',
      controllers: 'src/controllers',
      middlewares: 'src/middlewares',
      routes: 'src/routes',
      models: 'src/models',
      utils: 'src/utils',
      config: 'src/config',
      schemas: 'src/schemas',
    };
  }

  /**
   * Get naming conventions for Python
   */
  getNamingConventions(): NamingConventions {
    return {
      fileCase: 'snake_case',
      classCase: 'PascalCase',
      functionCase: 'snake_case',
      variableCase: 'snake_case',
      constantCase: 'UPPER_SNAKE_CASE',
      fileExtension: '.py',
    };
  }

  /**
   * Get import patterns for Python
   */
  getImportPatterns(): ImportPatterns {
    return {
      example: `from src.services.user_service import UserService
from fastapi import APIRouter, Depends, HTTPException
from src.models.user import User
from typing import List, Optional`,
      pathAlias: undefined,
      preferRelative: true,
      template: 'from {{path}} import {{imports}}',
    };
  }

  /**
   * Get file naming patterns for Python/FastAPI
   * Pattern: {name} = snake_case, {Name} = PascalCase
   */
  getFileNamingPatterns(): FileNamingPatterns {
    return {
      route: '{name}_routes.py',
      service: '{name}_service.py',
      controller: '{name}_controller.py',
      middleware: '{name}_middleware.py',
      function: '{name}.py',
      schema: '{name}_schema.py',
    };
  }

  /**
   * Get code pattern examples for Python entities
   */
  getCodePatternExamples(entityType: EntityCategory): string {
    switch (entityType) {
      case 'service':
        return `\`\`\`python
# Service Pattern - Python
from typing import Optional, List
from sqlalchemy.orm import Session
from app.models.user import User
from app.schemas.user import UserCreate, UserUpdate
import logging

logger = logging.getLogger(__name__)


class UserService:
    """Service class for user-related operations."""
    
    def __init__(self, db: Session):
        self.db = db
    
    async def get_by_id(self, user_id: str) -> Optional[User]:
        """Get user by ID."""
        try:
            return self.db.query(User).filter(User.id == user_id).first()
        except Exception as e:
            logger.error(f"Error fetching user: {e}")
            raise
    
    async def create(self, user_data: UserCreate) -> User:
        """Create a new user."""
        try:
            db_user = User(**user_data.dict())
            self.db.add(db_user)
            self.db.commit()
            self.db.refresh(db_user)
            return db_user
        except Exception as e:
            logger.error(f"Error creating user: {e}")
            self.db.rollback()
            raise
    
    async def get_all(self, skip: int = 0, limit: int = 100) -> List[User]:
        """Get all users with pagination."""
        return self.db.query(User).offset(skip).limit(limit).all()
\`\`\``;

      case 'middleware':
        return `\`\`\`python
# Middleware Pattern - Python/FastAPI
from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
import logging

logger = logging.getLogger(__name__)


class AuthMiddleware(BaseHTTPMiddleware):
    """Authentication middleware."""
    
    async def dispatch(self, request: Request, call_next):
        try:
            # Get token from header
            auth_header = request.headers.get("Authorization")
            
            if not auth_header or not auth_header.startswith("Bearer "):
                return JSONResponse(
                    status_code=401,
                    content={"error": "No token provided"}
                )
            
            token = auth_header.split(" ")[1]
            
            # Verify token logic here
            user = await verify_token(token)
            request.state.user = user
            
            response = await call_next(request)
            return response
            
        except Exception as e:
            logger.error(f"Auth middleware error: {e}")
            return JSONResponse(
                status_code=401,
                content={"error": "Invalid token"}
            )


# Alternative: Dependency-based middleware
async def get_current_user(request: Request) -> User:
    """Dependency for getting current authenticated user."""
    auth_header = request.headers.get("Authorization")
    
    if not auth_header:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    token = auth_header.split(" ")[1] if " " in auth_header else auth_header
    user = await verify_token(token)
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    return user
\`\`\``;

      case 'endpoint':
        return `\`\`\`python
# Router/Endpoint Pattern - Python/FastAPI
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.services.user_service import UserService
from app.schemas.user import UserResponse, UserCreate
from app.database import get_db
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(user_id: str, db: Session = Depends(get_db)):
    """Get user by ID."""
    try:
        service = UserService(db)
        user = await service.get_by_id(user_id)
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        
        return user
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in get_user: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )


@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(user_data: UserCreate, db: Session = Depends(get_db)):
    """Create a new user."""
    try:
        service = UserService(db)
        user = await service.create(user_data)
        return user
    except Exception as e:
        logger.error(f"Error in create_user: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )


@router.get("/", response_model=List[UserResponse])
async def get_users(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get all users with pagination."""
    service = UserService(db)
    return await service.get_all(skip=skip, limit=limit)
\`\`\``;

      case 'function':
        return `\`\`\`python
# Function Pattern - Python
from typing import Optional, Dict, Any
import re
import logging

logger = logging.getLogger(__name__)


def validate_email(email: str) -> bool:
    """
    Validates email format.
    
    Args:
        email: Email string to validate
        
    Returns:
        bool indicating if email is valid
    """
    email_regex = r'^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$'
    return bool(re.match(email_regex, email))


async def process_data(data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Async function example with error handling.
    
    Args:
        data: Input data dictionary
        
    Returns:
        Processed data dictionary
        
    Raises:
        ValueError: If data processing fails
    """
    try:
        # Processing logic here
        result = await some_async_operation(data)
        return result
    except Exception as e:
        logger.error(f"Error processing data: {e}")
        raise ValueError("Failed to process data") from e


def calculate_hash(value: str, algorithm: str = "sha256") -> str:
    """
    Calculate hash of a string value.
    
    Args:
        value: String to hash
        algorithm: Hash algorithm to use
        
    Returns:
        Hexadecimal hash string
    """
    import hashlib
    
    hasher = hashlib.new(algorithm)
    hasher.update(value.encode('utf-8'))
    return hasher.hexdigest()
\`\`\``;

      default:
        return `\`\`\`python
# Generic Python Pattern
from typing import Any
import logging

logger = logging.getLogger(__name__)


async def example_function(param: str) -> Any:
    """
    Example async function.
    
    Args:
        param: Input parameter
        
    Returns:
        Result of operation
    """
    try:
        # Implementation here
        result = await some_operation(param)
        return result
    except Exception as e:
        logger.error(f"Error: {e}")
        raise
\`\`\``;
    }
  }

  /**
   * Get the file path for an entity based on Python conventions
   */
  getEntityFilePath(entityType: EntityCategory, entityName: string): string {
    const folders = this.getFolderConventions();
    const fileName = this.formatName(entityName, 'file');
    
    switch (entityType) {
      case 'service':
        return `${folders.services}/${fileName}.py`;
      case 'middleware':
        return `${folders.middlewares}/${fileName}.py`;
      case 'endpoint':
        return `${folders.controllers}/${fileName}.py`;
      case 'function':
        return `${folders.utils}/${fileName}.py`;
      default:
        return `app/${fileName}.py`;
    }
  }

  /**
   * Format a name according to Python conventions
   */
  formatName(name: string, type: 'class' | 'function' | 'file' | 'variable'): string {
    // Remove special characters and split into words
    const words = name
      .replace(/[^a-zA-Z0-9]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 0);

    switch (type) {
      case 'class':
        // PascalCase for classes
        return words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
      
      case 'function':
      case 'variable':
      case 'file':
        // snake_case for functions, variables, and files
        return words.map(w => w.toLowerCase()).join('_');
      
      default:
        return name;
    }
  }
}

export default PythonPromptFeeder;

