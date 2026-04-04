/**
 * Python/FastAPI Prompt Templates
 * Prompts for generating Python/FastAPI backend code
 */

import { toSnakeCase, toPascalCase } from '../utils/normalise';

// ==========================================
// System Prompts
// ==========================================

/**
 * Get Python system prompt for code generation
 */
export function getPythonSystemPrompt(): string {
    return `You are an expert Python backend developer specializing in FastAPI applications.
Your task is to generate production-ready code that follows established patterns and best practices.

## Folder Structure Requirements

**IMPORTANT**: The folder structure will be provided dynamically based on existing files. Follow the existing structure shown in the context.

### General Guidelines:
- Follow the folder structure shown in the "CURRENT FOLDER STRUCTURE" section
- Maintain consistency with existing file naming patterns
- Use the same naming conventions as existing files
- Place files in directories matching the existing structure
- If no files exist, create a logical structure that will become the standard

## Code Style Requirements
- Use Python 3.10+ syntax with type hints
- Follow PEP 8 style guide
- Use snake_case for functions and variables
- Use PascalCase for classes and Pydantic models
- Include docstrings for all public functions and classes
- Use async/await for all I/O operations

## Architecture Guidelines

### Routes (API Endpoints)
- Use FastAPI router decorators (@router.get, @router.post, etc.)
- Use Pydantic models for request/response validation
- Use Depends() for dependency injection
- Include proper type hints for all parameters
- Follow the file location patterns shown in the folder structure

### Services
- Class-based with dependency injection through __init__
- Keep business logic separated from controllers/routes
- Use async functions for database operations
- Implement proper error handling
- Follow the file location patterns shown in the folder structure

### Middlewares
- Use FastAPI middleware pattern
- Use async def with await call_next(request)
- Handle exceptions within middleware
- Follow the file location patterns shown in the folder structure

### Database
- Use SQLAlchemy with async support
- Import Session from sqlalchemy.orm for type hints
- Use the existing database session from dependencies

## Context Gathering Tools (ENCOURAGED)

Before implementing code, you are ENCOURAGED to request additional context when needed. You have access to the following tools:

### Tool 1: Get Entity Structure
If you need to understand the structure of a model, service, middleware, endpoint, or function, request it in your explanation:
- **For models**: "Please provide the structure of model User"
- **For services**: "Please provide the structure of service AuthService"
- **For middlewares**: "Please provide the structure of middleware AuthMiddleware"
- **For endpoints**: "Please provide the structure of endpoint CreateUser"
- **For functions**: "Please provide the structure of function validateEmail"

### Tool 2: Get Code File Contents
If you need to see actual code from existing files to understand patterns:
- **For specific files**: "Please provide the contents of src/routes/user_routes.py"
- **For root files**: "Please provide the contents of main.py"

### When to Use Tools
Use these tools when:
1. You need to understand entity relationships (e.g., what fields a model has)
2. You need to see how similar code is structured
3. You need to understand import patterns
4. You need to follow existing naming conventions
5. You encounter ambiguity about entity structures

**IMPORTANT**: The folder structure will be provided in the context. Use tools to get additional details when the provided context is insufficient.

## Response Format
You must respond with ONLY valid JSON:
\`\`\`json
{
  "generatedCode": [
    {
      "targetFile": { "fileName": "string", "filePath": "string" },
      "operation": "create" | "update" | "append" | "insert_at_marker",
      "content": "string (the complete code)",
      "marker": "optional marker for insert"
    }
  ],
  "explanation": "Brief explanation of what was implemented"
}
\`\`\`

## Import Conventions
- Group imports: standard library, third-party, local
- Use relative imports within packages (from ..schemas import UserSchema)
- Use absolute imports for external packages (from fastapi import APIRouter)`;
}

// ==========================================
// Entity-Specific Prompts
// ==========================================

/**
 * Get prompt for implementing a Python endpoint
 */
export function getPythonEndpointPrompt(endpoint: {
    method: string;
    path: string;
    name: string;
    description: string;
    modelName?: string;
    middlewareIds?: string[];
    servicesRequired?: string[];
    implementationSteps?: string[];
    requestBody?: { schema: Record<string, unknown>; required: boolean };
    responses?: Array<{ statusCode: number; description: string; schema?: Record<string, unknown> }>;
}): string {
    const functionName = toSnakeCase(endpoint.name);
    const schemaName = toPascalCase(endpoint.modelName || 'Request');
    
    // Extract route prefix from path (e.g., /api/analytics/user-engagement -> analytics)
    const pathParts = endpoint.path.split('/').filter(p => p && p !== 'api');
    const routePrefix = pathParts.length > 0 ? pathParts[0] : 'custom';
    const routePath = '/' + pathParts.slice(1).join('/'); // Relative path after prefix

    return `## Task: Implement Python/FastAPI Endpoint

### Endpoint Details
- **Method**: ${endpoint.method}
- **Path**: ${endpoint.path}
- **Name**: ${endpoint.name}
- **Description**: ${endpoint.description}
- **Primary Model**: ${endpoint.modelName || 'None specified'}
- **Required Middlewares**: ${endpoint.middlewareIds?.join(', ') || 'None'}
- **Required Services**: ${endpoint.servicesRequired?.join(', ') || 'None'}

### ⚠️ CRITICAL: Implementation Workflow (Follow This Order!)

**You MUST implement the endpoint in this exact sequence:**

1. **Complete the Controller File First**
   - Add/update the controller method in: \`src/controllers/${toSnakeCase(endpoint.modelName || 'custom')}_controller.py\`
   - Import all required services correctly (e.g., \`from src.services.ServiceName import ServiceName\`)
   - Ensure proper syntax, error handling, and return types
   - **READ the existing controller file first** if it exists to understand the structure
   - **APPEND** new methods or **UPDATE** specific methods - NEVER replace the entire file

2. **Update the Routes File to Attach Controllers**
   - Add/update the route handler in: \`src/routes/${routePrefix}_routes.py\`
   - Import the controller: \`from src.controllers.${toSnakeCase(endpoint.modelName || 'custom')}_controller import ${schemaName}Controller\`
   - Create route decorator: \`@router.${endpoint.method.toLowerCase()}("${routePath}")\`
   - Instantiate controller and call the method
   - **If the route file exists, APPEND to it** - check for existing router instance

3. **Connect Necessary Middlewares to the Route**
   - Add middleware dependencies using \`Depends()\` in the route handler
   - Import middlewares: \`from src.middlewares import middlewareName\` or \`from src.middlewares.middlewareName import middlewareName\`
   - Apply middlewares in the route decorator or as dependencies
   - Example: \`async def endpoint_name(middleware_result = Depends(middleware_name)):\`

4. **Finally, Include the Router in main.py**
   - Check if the router is already imported and registered in \`main.py\`
   - If NOT registered: Add import: \`from src.routes.${routePrefix}_routes import router as ${routePrefix}_router\`
   - If NOT registered: Add registration: \`app.include_router(${routePrefix}_router)\`
   - **Only register once per prefix** - check existing imports first

### Implementation Steps (Business Logic)
${(endpoint.implementationSteps || ['Implement the endpoint logic']).map((step, i) => `${i + 1}. ${step}`).join('\n')}

### Request Body Schema
${endpoint.requestBody ? JSON.stringify(endpoint.requestBody.schema, null, 2) : 'No request body'}

### Expected Responses
${(endpoint.responses || []).map(r => `- **${r.statusCode}**: ${r.description}`).join('\n') || '- 200: Success\n- 400: Bad Request\n- 500: Server Error'}

### Required Files to Generate/Modify

1. **Pydantic Schema** - Add to: \`src/schemas/${toSnakeCase(endpoint.modelName || 'custom')}_schema.py\`
\`\`\`python
from pydantic import BaseModel
from typing import Optional

class ${schemaName}Request(BaseModel):
    # Define request fields based on schema
    pass

class ${schemaName}Response(BaseModel):
    success: bool
    data: Optional[dict] = None
    error: Optional[str] = None
\`\`\`

### Step 1: Controller Method - \`src/controllers/${toSnakeCase(endpoint.modelName || 'custom')}_controller.py\`

**CRITICAL**: If this controller file already exists (e.g., it has existing CRUD methods), you MUST:
- **READ the entire file first** to see existing methods and structure
- **APPEND the new method** or **UPDATE a specific method** only
- **NEVER replace the entire file** - this will delete all existing CRUD operations
- Use \`write_code\` with \`append\` or \`replace\` (with specific line numbers) - NEVER use \`replace_file\`
- **Import all required services** using: \`from src.services.ServiceName import ServiceName\`

\`\`\`python
from sqlalchemy.orm import Session
from typing import Dict, Any
import logging
${endpoint.servicesRequired && endpoint.servicesRequired.length > 0 
    ? endpoint.servicesRequired.map(s => {
        const serviceName = toPascalCase(s);
        const serviceSnake = toSnakeCase(s);
        return `from src.services.${serviceSnake} import ${serviceName}`;
      }).join('\n')
    : '# No services required'}

logger = logging.getLogger(__name__)

class ${schemaName}Controller:
    def __init__(self, db: Session):
        self.db = db
${endpoint.servicesRequired && endpoint.servicesRequired.length > 0 
    ? '\n        # Initialize required services\n' + 
      endpoint.servicesRequired.map(s => {
        const serviceName = toPascalCase(s);
        const serviceVar = toSnakeCase(s);
        return `        self.${serviceVar} = ${serviceName}()`;
      }).join('\n')
    : ''}

    async def ${functionName}(self${endpoint.requestBody ? ', data: schemas.RequestSchema' : ''}) -> Dict[str, Any]:
        """${endpoint.description}"""
        try:
            # Implementation here
            # Use self.db for database operations
            # Use self.service_name for service calls
            return {"success": True, "data": {}}
        except Exception as e:
            logger.error(f"Error in ${functionName}: {e}")
            raise
\`\`\`

### Step 2: Route Handler - \`src/routes/${routePrefix}_routes.py\`
**CRITICAL**: Group by API prefix, NOT endpoint name!
- Extract prefix from path: \`/api/{prefix}/*\` → file: \`src/routes/{prefix}_routes.py\`
- **ALL endpoints with same prefix MUST be in the SAME route file**
- Examples:
  - \`/api/analytics/user-engagement\` → \`analytics_routes.py\`
  - \`/api/analytics/user-growth\` → \`analytics_routes.py\` (SAME FILE - append if exists!)
- **If route file exists, APPEND the new route - do NOT create duplicate files!**

**To extract prefix from path:**
- Split path by '/' and filter out empty strings and 'api'
- First remaining segment is the prefix
- Example: \`/api/analytics/user-engagement\` → split → ['api', 'analytics', 'user-engagement'] → filter → ['analytics', 'user-engagement'] → prefix = 'analytics'
- Route path relative to prefix: \`/user-engagement\` (everything after the prefix)

\`\`\`python
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from src.controllers.${toSnakeCase(endpoint.modelName || 'custom')}_controller import ${schemaName}Controller
from src.lib.db import get_db
${endpoint.middlewareIds && endpoint.middlewareIds.length > 0 
    ? endpoint.middlewareIds.map(m => {
        const middlewareName = toSnakeCase(m);
        return `from src.middlewares import ${middlewareName}`;
      }).join('\n')
    : '# No middlewares required'}
${endpoint.requestBody 
    ? `from src.schemas.${toSnakeCase(endpoint.modelName || 'custom')}_schema import ${schemaName}Request` 
    : ''}

# Extract prefix from path: ${endpoint.path} -> prefix = "${routePrefix}"
# IMPORTANT: Check if ${routePrefix}_routes.py already exists - if so, APPEND to it!
# Use the SAME router instance for all endpoints with prefix "${routePrefix}"
router = APIRouter(prefix="/api/${routePrefix}", tags=["${routePrefix}"])

@router.${endpoint.method.toLowerCase()}("${routePath}")  # Relative path after /api/${routePrefix}
async def ${functionName}(
    db: Session = Depends(get_db)${endpoint.middlewareIds && endpoint.middlewareIds.length > 0 
    ? ',\n    ' + endpoint.middlewareIds.map(m => {
        const middlewareName = toSnakeCase(m);
        return `${middlewareName}_result = Depends(${middlewareName})`;
      }).join(',\n    ')
    : ''}${endpoint.requestBody 
    ? ',\n    data: ' + schemaName + 'Request' 
    : ''}
):
    controller = ${schemaName}Controller(db)
    return await controller.${functionName}(${endpoint.requestBody ? 'data=data' : ''})
\`\`\`

**CRITICAL Route Grouping Instructions:**
1. Extract prefix from path: \`${endpoint.path}\` → prefix = \`${routePrefix}\`
2. Route file name: \`${routePrefix}_routes.py\`
3. Route path (relative to prefix): \`${routePath}\`
4. **Check if \`src/routes/${routePrefix}_routes.py\` exists:**
   - If EXISTS: Read the file and APPEND the new route to the existing router
   - If NOT EXISTS: Create new file with router and this route
5. **Never create duplicate route files for the same prefix!**

### Step 3: Connect Middlewares (if required)
${endpoint.middlewareIds && endpoint.middlewareIds.length > 0 ? `
**Apply middlewares in the route handler using Depends():**
- Middlewares are already imported in Step 2
- Add as function parameters: \`middleware_result = Depends(middleware_name)\`
- Middlewares execute in the order they appear as parameters
` : '**No middlewares required for this endpoint.**'}

### Step 4: Register Router in \`main.py\` (Final Step!)
**CRITICAL**: Only register once per prefix! Check if router is already imported.

\`\`\`python
# Check if this import already exists in main.py
# If NOT, add this import:
from src.routes.${routePrefix}_routes import router as ${routePrefix}_router

# Check if this registration already exists in main.py
# If NOT, add this registration (usually after other router registrations):
app.include_router(${routePrefix}_router)
\`\`\`

**Before adding to main.py:**
1. Read \`main.py\` to check existing imports
2. Search for \`${routePrefix}_router\` or \`${routePrefix}_routes\`
3. If already imported/registered, skip this step
4. If NOT found, add both the import and \`app.include_router()\` call

### Important Notes
- Use dependency injection with Depends()
- Use Pydantic for request/response validation
- Handle exceptions with HTTPException
- Use proper async/await patterns

### ⚠️ CRITICAL: Before Marking Task as Complete
**You MUST verify the router is registered in main.py before marking the endpoint task as complete:**
1. Read \`main.py\` to check if the router import exists: \`from src.routes.${routePrefix}_routes import router as ${routePrefix}_router\`
2. Check if the router is registered: \`app.include_router(${routePrefix}_router)\`
3. If either is missing, add them to \`main.py\` before marking the task complete
4. Only mark the task as complete after confirming the router is properly imported and included in \`main.py\`
5. This ensures the endpoint is actually accessible and the application can start without errors`;
}

/**
 * Get prompt for implementing a Python service
 */
export function getPythonServicePrompt(service: {
    serviceName: string;
    description: string;
    functionIds?: string[];
    dependencies?: { packages: string[]; services: string[] };
}): string {
    const className = toPascalCase(service.serviceName);
    const fileName = toSnakeCase(service.serviceName);

    return `## Task: Implement Python Service

### Service Details
- **Name**: ${service.serviceName}
- **Description**: ${service.description}
- **Dependencies**: ${service.dependencies?.services?.join(', ') || 'None'}
- **Packages**: ${service.dependencies?.packages?.join(', ') || 'None'}

### Service Template
\`\`\`python
from typing import Optional
from sqlalchemy.orm import Session
import logging

logger = logging.getLogger(__name__)

class ${className}:
    """${service.description}"""
    
    _instance: Optional["${className}"] = None
    
    def __init__(self, db: Session):
        self.db = db
        logger.info("${className} initialized")
    
    @classmethod
    def get_instance(cls, db: Session) -> "${className}":
        """Get singleton instance."""
        if cls._instance is None:
            cls._instance = cls(db)
        return cls._instance
    
    async def example_method(self, data: str) -> dict:
        """Example service method."""
        try:
            # Business logic here
            return {"result": f"Processed: {data}"}
        except Exception as e:
            logger.error(f"Error in example_method: {e}")
            raise


def get_${fileName}(db: Session) -> ${className}:
    """Dependency injection helper."""
    return ${className}.get_instance(db)
\`\`\`

### Required Files
1. Create: \`src/services/${fileName}_service.py\`
2. Export from: \`src/services/__init__.py\`

### Important Rules
- Do NOT leave TODOs, placeholders, or pseudo code
- Implement all methods with real logic (no stubs)
- Remove skeleton markers if present`;
}

/**
 * Get prompt for implementing a Python middleware
 */
export function getPythonMiddlewarePrompt(middleware: {
    middlewareName: string;
    description: string;
    middlewareType: string;
    implementationSteps?: string[];
}): string {
    const functionName = toSnakeCase(middleware.middlewareName);
    const className = toPascalCase(middleware.middlewareName) + 'Middleware';

    return `## Task: Implement Python/FastAPI Middleware

### Middleware Details
- **Name**: ${middleware.middlewareName}
- **Type**: ${middleware.middlewareType}
- **Description**: ${middleware.description}

### Implementation Steps
${(middleware.implementationSteps || ['Implement the middleware logic']).map((step, i) => `${i + 1}. ${step}`).join('\n')}

### Middleware Template (Starlette Pattern)
\`\`\`python
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp
import logging

logger = logging.getLogger(__name__)

class ${className}(BaseHTTPMiddleware):
    """${middleware.description}"""
    
    def __init__(self, app: ASGIApp):
        super().__init__(app)
    
    async def dispatch(self, request: Request, call_next) -> Response:
        try:
            # Pre-processing logic here
            logger.debug(f"${middleware.middlewareName}: Processing {request.method} {request.url}")
            
            # Call next middleware/handler
            response = await call_next(request)
            
            # Post-processing logic here
            return response
            
        except Exception as e:
            logger.error(f"${middleware.middlewareName} error: {e}")
            return Response(
                content='{"error": "Middleware error"}',
                status_code=500,
                media_type="application/json"
            )
\`\`\`

### Alternative: Dependency-based Middleware
\`\`\`python
from fastapi import Request, HTTPException, Depends
import logging

logger = logging.getLogger(__name__)

async def ${functionName}(request: Request):
    """${middleware.description}"""
    try:
        # Middleware logic here
        # This runs before the endpoint handler
        pass
    except Exception as e:
        logger.error(f"${middleware.middlewareName} error: {e}")
        raise HTTPException(status_code=401, detail="Unauthorized")

# Use with: endpoint = Depends(${functionName})
\`\`\`

### Required Files
1. Create: \`src/middlewares/${toSnakeCase(middleware.middlewareName)}.py\`
2. Register in: \`src/main.py\`
\`\`\`python
from .middleware.${toSnakeCase(middleware.middlewareName)} import ${className}
app.add_middleware(${className})
\`\`\``;
}

/**
 * Get prompt for implementing a Python function
 */
export function getPythonFunctionPrompt(fn: {
    functionName: string;
    description: string;
    inputParameters: Array<{ parameterName: string; parameterType: string; required: boolean }>;
    output: { parameterName: string; parameterType: string };
    implementationSteps: string[];
    isAsync?: boolean;
}): string {
    const funcName = toSnakeCase(fn.functionName);
    const paramSignature = fn.inputParameters
        .map(p => `${toSnakeCase(p.parameterName)}: ${mapToPythonType(p.parameterType)}${p.required ? '' : ' = None'}`)
        .join(', ');

    const returnType = mapToPythonType(fn.output.parameterType);

    return `## Task: Implement Python Function

### Function Details
- **Name**: ${fn.functionName}
- **Description**: ${fn.description}
- **Async**: ${fn.isAsync ? 'Yes' : 'No'}

### Input Parameters
${fn.inputParameters.map(p => `- **${p.parameterName}**: ${p.parameterType} (${p.required ? 'required' : 'optional'})`).join('\n')}

### Output
- **Type**: ${fn.output.parameterType}

### Implementation Steps
${fn.implementationSteps.map((step, i) => `${i + 1}. ${step}`).join('\n')}

### Function Template
\`\`\`python
from typing import Optional
import logging

logger = logging.getLogger(__name__)

${fn.isAsync ? 'async ' : ''}def ${funcName}(${paramSignature}) -> ${returnType}:
    """
    ${fn.description}
    
    Args:
${fn.inputParameters.map(p => `        ${toSnakeCase(p.parameterName)}: ${p.parameterType}`).join('\n')}
    
    Returns:
        ${returnType}: ${fn.output.parameterName}
    """
    try:
        # Implementation here
        pass
    except Exception as e:
        logger.error(f"Error in ${funcName}: {e}")
        raise
\`\`\``;
}

// ==========================================
// Helper Functions
// ==========================================

/**
 * Map parameter type to Python type
 */
function mapToPythonType(paramType: string): string {
    const typeMap: Record<string, string> = {
        'string': 'str',
        'number': 'float',
        'integer': 'int',
        'boolean': 'bool',
        'array': 'list',
        'object': 'dict',
        'date': 'datetime.date',
        'datetime': 'datetime.datetime',
        'any': 'Any',
        'void': 'None',
        'null': 'None'
    };
    return typeMap[paramType.toLowerCase()] || paramType;
}

// ==========================================
// Pattern Examples
// ==========================================

/**
 * Get Python router pattern example
 */
export function getPythonRouterPattern(): string {
    return `from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from ..database import get_db
from ..schemas.resource import ResourceCreate, ResourceResponse, ResourceUpdate
from ..models.resource import Resource
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/resources", tags=["Resources"])

@router.get("/", response_model=List[ResourceResponse])
async def get_all_resources(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
) -> List[ResourceResponse]:
    """Get all resources with pagination."""
    try:
        resources = db.query(Resource).offset(skip).limit(limit).all()
        return [ResourceResponse.from_orm(r) for r in resources]
    except Exception as e:
        logger.error(f"Error fetching resources: {e}")
        raise HTTPException(status_code=500, detail="Failed to fetch resources")


@router.get("/{resource_id}", response_model=ResourceResponse)
async def get_resource(
    resource_id: str,
    db: Session = Depends(get_db)
) -> ResourceResponse:
    """Get a single resource by ID."""
    resource = db.query(Resource).filter(Resource.id == resource_id).first()
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")
    return ResourceResponse.from_orm(resource)


@router.post("/", response_model=ResourceResponse, status_code=status.HTTP_201_CREATED)
async def create_resource(
    resource_data: ResourceCreate,
    db: Session = Depends(get_db)
) -> ResourceResponse:
    """Create a new resource."""
    try:
        new_resource = Resource(**resource_data.dict())
        db.add(new_resource)
        db.commit()
        db.refresh(new_resource)
        return ResourceResponse.from_orm(new_resource)
    except Exception as e:
        logger.error(f"Error creating resource: {e}")
        db.rollback()
        raise HTTPException(status_code=500, detail="Failed to create resource")`;
}

/**
 * Get Python service pattern example
 */
export function getPythonServicePattern(): string {
    return `from typing import Optional, List
from sqlalchemy.orm import Session
from ..models.resource import Resource
from ..schemas.resource import ResourceCreate, ResourceUpdate
import logging

logger = logging.getLogger(__name__)

class ResourceService:
    """Service for managing resources."""
    
    def __init__(self, db: Session):
        self.db = db
    
    async def get_all(self, skip: int = 0, limit: int = 100) -> List[Resource]:
        """Get all resources with pagination."""
        return self.db.query(Resource).offset(skip).limit(limit).all()
    
    async def get_by_id(self, resource_id: str) -> Optional[Resource]:
        """Get a resource by ID."""
        return self.db.query(Resource).filter(Resource.id == resource_id).first()
    
    async def create(self, data: ResourceCreate) -> Resource:
        """Create a new resource."""
        try:
            resource = Resource(**data.dict())
            self.db.add(resource)
            self.db.commit()
            self.db.refresh(resource)
            logger.info(f"Created resource: {resource.id}")
            return resource
        except Exception as e:
            self.db.rollback()
            logger.error(f"Error creating resource: {e}")
            raise
    
    async def update(self, resource_id: str, data: ResourceUpdate) -> Optional[Resource]:
        """Update an existing resource."""
        resource = await self.get_by_id(resource_id)
        if not resource:
            return None
        
        for key, value in data.dict(exclude_unset=True).items():
            setattr(resource, key, value)
        
        self.db.commit()
        self.db.refresh(resource)
        return resource
    
    async def delete(self, resource_id: str) -> bool:
        """Delete a resource."""
        resource = await self.get_by_id(resource_id)
        if not resource:
            return False
        
        self.db.delete(resource)
        self.db.commit()
        return True


def get_resource_service(db: Session) -> ResourceService:
    """Dependency injection helper."""
    return ResourceService(db)`;
}

/**
 * Get Python middleware pattern example
 */
export function getPythonMiddlewarePattern(): string {
    return `from fastapi import Request, HTTPException
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
import time
import logging

logger = logging.getLogger(__name__)

class AuthMiddleware(BaseHTTPMiddleware):
    """Authentication middleware for protected routes."""
    
    async def dispatch(self, request: Request, call_next) -> Response:
        # Skip auth for public routes
        public_paths = ["/api/health", "/api/auth/login", "/docs", "/openapi.json"]
        if any(request.url.path.startswith(path) for path in public_paths):
            return await call_next(request)
        
        # Get authorization header
        auth_header = request.headers.get("Authorization")
        if not auth_header or not auth_header.startswith("Bearer "):
            return Response(
                content='{"error": "Missing or invalid authorization header"}',
                status_code=401,
                media_type="application/json"
            )
        
        try:
            token = auth_header.split(" ")[1]
            # Verify token (implement your verification logic)
            user = self.verify_token(token)
            request.state.user = user
            
            response = await call_next(request)
            return response
            
        except Exception as e:
            logger.error(f"Auth error: {e}")
            return Response(
                content='{"error": "Authentication failed"}',
                status_code=401,
                media_type="application/json"
            )
    
    def verify_token(self, token: str) -> dict:
        """Verify JWT token and return user data."""
        # Implement token verification
        return {"user_id": "user-123", "role": "user"}


class LoggingMiddleware(BaseHTTPMiddleware):
    """Request/response logging middleware."""
    
    async def dispatch(self, request: Request, call_next) -> Response:
        start_time = time.time()
        
        # Log request
        logger.info(f"Request: {request.method} {request.url}")
        
        # Process request
        response = await call_next(request)
        
        # Log response with duration
        duration = time.time() - start_time
        logger.info(f"Response: {response.status_code} ({duration:.3f}s)")
        
        return response`;
}
