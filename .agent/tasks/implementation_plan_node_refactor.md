# Implementation Plan - Node.js Code Generator Optimization

This plan addresses critical security vulnerabilities, best practice violations, and code quality issues identified in the Node.js code generator (controller templates, validation, and factory logic).

## Problem Analysis

1.  **Security Vulnerability (Mass Assignment/Injection)**:
    -   **Issue**: `controllerTemplate.ts` in `getAll${className}s` passes `req.query` directly to `db.findMany({ where: filters })`. malicious users can inject complex Prisma filter objects.
    -   **Impact**: Data leakage, DoS (via expensive nested queries), or unintended data access.
    
2.  **Weak Validation & Type Safety**:
    -   **Issue**: `ValidatorFactory.ts` generates `z.string()` for Reference fields (Foreign Keys), but Controllers expect Integers.
    -   **Issue**: `controllerTemplate.ts` manually parses/casts inputs (`parseInt`, `preparePayload`), ignoring the benefits of Zod middleware.
    -   **Issue**: `UPDATE` (PUT) operations use partial schemas, violating REST semantics where PUT should be idempotent/full replacement.

3.  **Code Duplication & Maintenance**:
    -   **Issue**: `handlePrismaError` logic is duplicated in every generated controller file.
    -   **Issue**: Status codes are hardcoded integers.

4.  **Variable Naming & strictness**:
    -   **Issue**: usage of `any` types in generated typescript code.
    -   **Issue**: Inconsistent handling of Foreign Key naming (camelCase vs snake_case_fk) spread across templates.

## Proposed Changes

### 1. Centralize Error Handling
Create a shared utility template for Prisma error handling to remove duplication from controllers.

-   **New Template**: `src/generators/nodeCodeGenerator/templates/utils/prismaErrorHandlerTemplate.ts`
-   **Output File**: `src/utils/prismaErrorHandler.ts`

### 2. Strengthen Validation (`ValidatorFactory.ts`)
Update `ValidatorFactory.ts` to generate stricter Zod schemas.

-   **Reference Fields**: Use `z.coerce.number().int().positive()` for numeric foreign keys (resolves string-to-int conversion safely at the gate).
-   **PUT vs PATCH**: Ensure `UpdateSchema` (for PUT) requires non-optional fields (excluding ID/Audit fields), while `PatchSchema` remains partial.

### 3. Refactor Controller Template (`controllerTemplate.ts`)
Rewrite the controller template to be secure and "dumb" (relying on middleware).

-   **Remove `preparePayload`**: Rely on Zod's `coerce` to handle type conversion (String -> Int for IDs). Input field names (camelCase) will be mapped to DB names (snake_case_fk) via a clean object transformation *after* validation but before Prisma call.
-   **Secure Filtering**: In `getAll`, replace direct `...filters` with a whitelisted approach or strict sub-selection of allowed query parameters.
-   **Use Shared Error Handler**: Import `handlePrismaError`.
-   **Strict Types**: Remove `any` casts.

### 4. Code Quality Improvements
-   Add `http-status-codes` or similar constants usage (optional, if package addition is allowed, otherwise use named constants).

## Verification Plan

### Automated Checks
-   **Build Check**: Run `npm run build` to ensure generator code compiles.
-   **Generation Check**: Run the generator locally (if possible via existing tests) to verify it produces valid TS code.

### Manual Review
-   Inspect generated controller to confirm `req.query` is sanitized.
-   Inspect generated validator to confirm `z.coerce.number()` is used for IDs.
