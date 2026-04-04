# Complete User-Facing Documentation Guide

## Overview

This documentation provides a comprehensive, interactive guide to the entire no-code-node platform. The documentation is organized into three main sections, each with interactive components that allow users to explore features before using them.

## Documentation Structure

### 1. Database & Schema Design

This section covers all aspects of database schema creation and management:

#### **Generate Schema (SRS)**
- **Interactive Component**: `InteractiveSRS`
- **Purpose**: AI-powered schema generation from natural language
- **Features**:
  - Natural language input for application description
  - File upload support for requirements documents
  - Automatic model and relationship inference
  - Real-time schema generation

#### **Chat with Schema**
- **Interactive Component**: `InteractiveChat`
- **Purpose**: Conversational interface for schema refinement
- **Features**:
  - Context-aware AI that understands current schema
  - Add/modify fields and relationships via chat
  - Explain design decisions
  - Support for complex commands (M2M relations, normalization, etc.)

#### **Choose Template**
- **Static Mockup**: `TemplateMockup`
- **Purpose**: Pre-built schema templates for common use cases
- **Features**:
  - E-commerce, SaaS, Social Network templates
  - Industry best practices
  - Fully customizable after import

#### **Add Nodes**
- **Static Mockups**: `NodeMockup`, `ModelTemplateMockup`
- **Purpose**: Manual schema creation and individual model templates
- **Features**:
  - Blank node creation for custom structures
  - Library of pre-configured models (User, Auth, Orders, etc.)
  - Full control over fields and constraints

#### **Toolbar Actions**
- **Interactive Component**: `InteractiveToolbar`
- **Purpose**: Workspace management tools
- **Features**:
  - Save/load workspace state
  - Preview schema
  - Export options

---

### 2. Backend & Infrastructure

This section covers backend entity design and configuration:

#### **API Endpoints**
- **Interactive Component**: `InteractiveEndpoint`
- **Entity Type**: `EndPointInterface`
- **Purpose**: Design RESTful API endpoints
- **Key Features**:
  - HTTP method selection (GET, POST, PUT, DELETE, PATCH)
  - Path configuration with parameters
  - Authentication requirements
  - Request/response schema definition
  - Middleware attachment
  - Function handler selection
- **Important Inputs**:
  - `method`: HTTP method
  - `path`: Endpoint route (e.g., `/api/users/:id`)
  - `requiresAuth`: Boolean for authentication
  - `functionId`: Reference to handler function
  - `middlewareIds`: Array of middleware IDs
  - `inputs`: Request parameters (path, query, headers, body)
  - `outputs`: Response schemas by status code

#### **Business Services**
- **Interactive Component**: `InteractiveService`
- **Entity Type**: `ServiceInterface`
- **Purpose**: Organize business logic into service classes
- **Key Features**:
  - Service class definition
  - Data member management
  - Function orchestration
  - Dependency injection
  - Singleton patterns
- **Important Inputs**:
  - `serviceName`: Name of the service class
  - `description`: Purpose of the service
  - `dataMembers`: Class properties with types
  - `functionIds`: Array of function references
  - `dependencies`: Required packages, services, models
  - `servicesRequired`: Other services this depends on

#### **Functions**
- **Interactive Component**: `InteractiveFunction`
- **Entity Type**: `FunctionInterface`
- **Purpose**: Reusable function building blocks
- **Key Features**:
  - Typed input parameters
  - Return type specification
  - Async/sync configuration
  - Implementation steps documentation
  - Dependency declaration
- **Important Inputs**:
  - `functionName`: Function identifier
  - `description`: What the function does
  - `inputParameters`: Array of typed parameters
  - `output`: Return type definition
  - `implementationSteps`: Step-by-step instructions for AI
  - `isAsync`: Boolean for async functions
  - `servicesNeeded`: Required service dependencies
  - `modelsRequired`: Required model dependencies
  - `attachmentTypes`: Where function can be used (service, middleware, endpoint)

#### **Middleware**
- **Interactive Component**: `InteractiveMiddleware`
- **Entity Type**: `MiddlewareInterface`
- **Purpose**: Request processing pipeline
- **Key Features**:
  - Authentication, Authorization, Validation
  - Rate limiting, Logging, CORS
  - Custom middleware creation
  - Execution order configuration
  - Success/failure response definitions
- **Important Inputs**:
  - `middlewareName`: Middleware identifier
  - `middlewareType`: Type (authentication, authorization, validation, etc.)
  - `description`: Purpose of the middleware
  - `functionId`: Handler function reference
  - `enabled`: Boolean to enable/disable
  - `order`: Execution priority
  - `successResponses`: Array of success status codes
  - `failedResponses`: Array of error status codes

#### **Backend Chat Agent**
- **Interactive Component**: `InteractiveBackendChat`
- **Purpose**: AI assistant for backend architecture
- **Key Features**:
  - Context-aware of all entities
  - Automatic dependency resolution
  - Architectural pattern suggestions
  - Natural language entity creation
- **Capabilities**:
  - Create endpoints with complete configuration
  - Design services with proper dependencies
  - Build functions with typed parameters
  - Configure middleware pipelines
  - Suggest best practices and patterns

#### **Settings**
- **Interactive Component**: `InteractiveSettings`
- **Entity Type**: `MetaDataInterface`
- **Purpose**: Workspace configuration
- **Key Features**:
  - Runtime selection (Node.js, Python)
  - Authentication methods (Email/Password, Google OAuth)
  - Database type (PostgreSQL, MySQL, MongoDB, SQLite)
  - File storage (AWS S3, Google Cloud, Azure)
  - Rate limiting configuration
  - CORS settings
  - Auto-scaling configuration
- **Important Inputs**:
  - `runtime`: "nodejs" or "python"
  - `authentication`: Boolean
  - `authenticationMethods`: Object with provider flags
  - `databaseType`: Database engine
  - `fileStorage`: Boolean
  - `storageType`: Storage provider
  - `rateLimiterEnabled`: Boolean
  - `rateLimiterConfig`: Window, max requests, headers
  - `corsEnabled`: Boolean
  - `corsConfig`: Origins, methods, headers
  - `autoScaleConfig`: Cloud provider, scaling policy, thresholds

#### **Generate Code**
- **Static Mockup**: `CodeGenMockup`
- **Purpose**: Export production-ready code
- **Key Features**:
  - NestJS/Express (Node.js) or FastAPI (Python)
  - Complete project structure
  - TypeORM/Mongoose/SQLAlchemy integration
  - Authentication and middleware
  - Docker configuration
  - Deployment files

---

### 3. Architecture & Code Generation

This section explains the underlying architecture and code generation process:

#### **Entity Relationships**
- **Purpose**: Understand entity dependencies
- **Key Concepts**:
  - Endpoints → Functions → Services → Models
  - Endpoints → Middlewares → Functions
  - Services → Services (orchestration)
  - Automatic dependency resolution
  - Circular dependency prevention
  - Validation before code generation

#### **Code Generation Pipeline**
- **Purpose**: From visual design to production code
- **Supported Runtimes**:
  - **Node.js**: NestJS or Express with TypeScript
  - **Python**: FastAPI with Pydantic and SQLAlchemy
- **Generated Artifacts**:
  - Models & Schemas
  - Services & Business Logic
  - Controllers & Routes
  - Middleware & Guards
  - DTOs & Validation
  - Authentication & Authorization
  - Database Configuration
  - Docker & Deployment files

---

## Entity Dependency Graph

```
┌─────────────┐
│  Endpoint   │ (Final aggregation layer)
└──────┬──────┘
       │
       ├──────► Function (Handler)
       │
       ├──────► Middleware[] (Ordered pipeline)
       │
       └──────► Model[] (Schema references)

┌─────────────┐
│   Service   │ (Business logic orchestration)
└──────┬──────┘
       │
       ├──────► Function[] (Methods)
       │
       ├──────► Service[] (Dependencies)
       │
       └──────► Model[] (Data access)

┌─────────────┐
│  Function   │ (Reusable logic blocks)
└──────┬──────┘
       │
       ├──────► Service[] (Dependencies)
       │
       ├──────► Model[] (Data access)
       │
       └──────► Function[] (External functions)

┌─────────────┐
│ Middleware  │ (Request processing)
└──────┬──────┘
       │
       ├──────► Function (Handler)
       │
       └──────► Service[] (Dependencies)

┌─────────────┐
│    Model    │ (Database schema - leaf nodes)
└─────────────┘
```

---

## Chat Agents

### Database Chat Agent
- **Location**: `src/agents/databaseChatAgent/DatabaseChatAgent.ts`
- **Purpose**: AI-powered database schema design
- **Capabilities**:
  - Analyze current schema for normalization (3NF)
  - Generate queries to modify schema
  - Add/remove models and properties
  - Create relationships (1:1, 1:M, M:M)
  - Explain design decisions
  - Suggest improvements
- **Key Methods**:
  - `processMessage()`: Single-turn interaction
  - `executeFullLoop()`: Multi-turn with query execution
  - `generateQueries()`: Create schema modification queries
  - `getSchemaAnalysis()`: Analyze schema quality

### Backend Chat Agent
- **Location**: `src/agents/backendChatAgent/BackendChatAgent.ts`
- **Purpose**: AI-powered backend architecture design
- **Capabilities**:
  - Create endpoints, services, functions, middlewares
  - Analyze dependencies between entities
  - Suggest architectural patterns
  - Generate complete entity definitions
  - Validate entity relationships
- **Context Awareness**:
  - Understands all existing entities
  - Resolves dependencies automatically
  - Prevents circular dependencies
  - Suggests best practices

---

## Important Form Inputs Summary

### Endpoint Configuration
- HTTP Method, Path, Authentication
- Request: Path params, Query params, Headers, Body schema
- Response: Status codes, Schemas, Content types
- Dependencies: Function ID, Middleware IDs, Model IDs

### Service Configuration
- Service Name, Description
- Data Members (properties with types)
- Function IDs (methods)
- Dependencies: Packages, Services, Models

### Function Configuration
- Function Name, Description
- Input Parameters (name, type, required, validation)
- Output/Return Type
- Implementation Steps
- Async/Sync flag
- Dependencies: Services, Models, External Functions

### Middleware Configuration
- Middleware Name, Type, Description
- Function ID (handler)
- Enabled flag, Execution Order
- Success Responses (status codes, messages)
- Failure Responses (status codes, messages)

### Workspace Settings
- Runtime (Node.js/Python)
- Authentication (enabled, methods)
- Database (type, connection)
- File Storage (enabled, provider)
- Rate Limiting (enabled, config)
- CORS (enabled, config)
- Auto-scaling (enabled, provider, policy)

---

## UI Design Pattern

All interactive components follow a consistent design pattern:

1. **Header Bar**
   - Icon with background
   - Component name
   - Window controls (red, yellow, green dots)

2. **Content Area**
   - Gradient background (surface → background)
   - Labeled input sections
   - Interactive controls (toggles, dropdowns, inputs)
   - Visual feedback on hover/focus

3. **Preview Section**
   - Shows current configuration
   - Syntax-highlighted code preview
   - Real-time updates

4. **Color Coding**
   - Primary: Main actions and selected states
   - Success (Green): Completed states, valid items
   - Warning (Amber): Authentication, important notices
   - Error (Red): Failures, delete actions
   - Info (Blue): GET methods, informational
   - Purple: POST methods, special types

---

## File Structure

```
src/
├── app/
│   └── docs/
│       ├── page.tsx          # Main docs page
│       └── data.tsx          # Documentation data and sections
├── components/
│   └── docs/
│       ├── DocsHero.tsx                  # Hero section
│       ├── DocsSidebar.tsx               # Navigation sidebar
│       ├── InteractiveSRS.tsx            # SRS generator
│       ├── InteractiveChat.tsx           # Database chat
│       ├── InteractiveSettings.tsx       # Settings panel
│       ├── InteractiveToolbar.tsx        # Toolbar actions
│       ├── InteractiveEndpoint.tsx       # Endpoint builder
│       ├── InteractiveService.tsx        # Service builder
│       ├── InteractiveFunction.tsx       # Function builder
│       ├── InteractiveMiddleware.tsx     # Middleware builder
│       ├── InteractiveBackendChat.tsx    # Backend chat agent
│       └── FeatureMockups.tsx            # Static mockups
├── interfaces/
│   └── entities/
│       └── entity_blueprints/
│           ├── EndPointInterface.ts      # Endpoint schema
│           ├── ServiceInterface.ts       # Service schema
│           ├── FunctionInterface.ts      # Function schema
│           ├── MiddlewareInterface.ts    # Middleware schema
│           ├── ModelInterface.ts         # Model schema
│           └── MetaDataInterface.ts      # Settings schema
└── agents/
    ├── databaseChatAgent/                # Database AI agent
    └── backendChatAgent/                 # Backend AI agent
```

---

## Next Steps for Users

1. **Explore Database Design**
   - Try the SRS generator with a sample application
   - Use the chat agent to refine the schema
   - Import a template or create custom models

2. **Design Backend Architecture**
   - Create endpoints for your API
   - Organize logic into services
   - Build reusable functions
   - Configure middleware pipeline

3. **Configure Workspace**
   - Select runtime and database
   - Enable authentication methods
   - Configure CORS and rate limiting
   - Set up file storage if needed

4. **Generate Code**
   - Review the complete architecture
   - Click "Generate Code"
   - Download the production-ready project
   - Deploy to your preferred platform

---

## Technical Notes

- All entities are stored in a normalized structure
- Dependencies are tracked via IDs, not embedded objects
- The system prevents circular dependencies
- Auto-generated fields (id, createdAt, updatedAt) are handled automatically
- Code generation supports both Node.js and Python runtimes
- The platform targets 3NF (Third Normal Form) for database schemas

---

This documentation is designed to be interactive and educational, allowing users to understand the platform's capabilities before committing to use it. Each component is a working demonstration of the actual features available in the platform.
