---
description: Fix context management issues in code generation pipeline
---

# Context Management Pipeline Fix - COMPLETE

## Issues Addressed ✅

### Issue 1: Missing Linked Entity Context ✅
**Solution**: Created `LinkedEntityContextProvider` that provides structured context for linked entities.

### Issue 2: Processing Hierarchy ✅
**Solution**: Updated `EnhancedCodeEditingAgent.run()` with category-based index refresh.

### Issue 3: Service Skeleton + Implementation Flow ✅
**Solution**: Fixed `PayloadAnalyzer` to always process updated services/middlewares.

### Issue 4: Lack of File Structure Examples ✅
**Solution**: Enhanced `AIPlanner.formatEntityDetails()` and `EnhancedPrompts.ts` with:
- Detailed file structure guide for endpoints (where to create files)
- Route registration instructions for main.py (Python) and routes/index.ts (Node)
- Step-by-step process for checking if files exist
- Service and middleware usage instructions

### Issue 5: Function Signature Overwriting ✅
**Solution**: Updated `service_function` task instructions to:
- Use `symbol` context request instead of regex to find method
- Explicitly preserve method signature (def line) and docstring
- Replace ONLY the TODO/pass lines inside the method body
- Added concrete example showing correct line range for replacement

### Issue 6: File Name Mismatch (analytics_service.py vs analyticsservice.py) ✅ (NEW)
**Solution**: Created `AIToolkit` with `folder_structure` tool and updated prompts:
- Added `folder_structure` context request to show actual file structure
- Added `file_exists` context request with fuzzy matching for similar files
- Updated decision flow to use folder_structure FIRST before any file operations
- ContextEngine now supports both new request types

### Issue 7: Scattered Tool Management ✅ (NEW)
**Solution**: Created `AIToolkit` class that consolidates and modularizes AI tools:
- Unified interface for all tools (folder_structure, file_exists, file_outline, symbol, etc.)
- Fuzzy file matching to handle naming variations
- Comprehensive tool documentation for AI prompts
- Factory function for easy instantiation

## Files Changed

### Session 1: Context Management

#### New Files
- `src/generators/codeEditingService/context/LinkedEntityContextProvider.ts`

#### Modified Files
- `src/generators/codeEditingService/planner/AIPlanner.ts` - LinkedEntityContextProvider integration
- `src/generators/codeEditingService/core/EnhancedCodeEditingAgent.ts` - Category tracking, index refresh
- `src/generators/codeEditingService/analysis/PayloadAnalyzer.ts` - Fixed needsImplementation logic
- `src/generators/codeEditingService/context/index.ts` - Added exports
- `src/generators/codeEditingService/index.ts` - Added exports

### Session 2: Enhanced Prompts

#### Modified Files

**`src/generators/codeEditingService/planner/AIPlanner.ts`**
- `formatEntityDetails('endpoint')`: Added FILE STRUCTURE GUIDE with:
  - Route file location patterns
  - File existence checking steps
  - Route registration instructions
  - Services and middlewares usage
  
- `formatEntityDetails('service_function')`: Completely rewritten with:
  - Step-by-step process using `symbol` context request
  - Clear skeleton method structure example
  - Explicit instruction to preserve method signature
  - Correct line range example for replacement

**`src/generators/codeEditingService/prompts/EnhancedPrompts.ts`**
- `getPythonImplementationExamples()`: Added:
  - Route registration in main.py example
  - Skeleton method completion example (before/after)
  - Key points about preserving def line and docstring
  
- `getTypeScriptImplementationExamples()`: Added:
  - Route registration in routes/index.ts example
  - Skeleton method completion example (before/after)
  - Key points about preserving function signature

### Session 3: AIToolkit Integration

#### New Files
- `src/generators/codeEditingService/tools/AIToolkit.ts` - Unified AI toolkit with folder_structure, file_exists, and other tools

#### Modified Files

**`src/generators/codeEditingService/tools/index.ts`**
- Added exports for AIToolkit and related types

**`src/interfaces/codeeditingservice/ContextRequests.ts`**
- Added `folder_structure` and `file_exists` to ContextRequestType
- Made `filePath` optional (some requests use `directory` instead)
- Added `directory` property for folder_structure requests

**`src/generators/codeEditingService/context/ContextEngine.ts`**
- Added `getFolderStructure()` method - lists all files in a directory
- Added `checkFileExists()` method - with fuzzy matching for similar files
- Updated all methods to handle optional filePath

**`src/generators/codeEditingService/prompts/EnhancedPrompts.ts`**
- Added folder_structure as the FIRST tool to use (with ⭐ emphasis)
- Added file_exists tool documentation
- Updated decision flow: 1) folder_structure → 2) file_exists → 3) file_outline → then edits

## Expected AI Behavior After Fix

### For Any Task:
1. **FIRST**: AI requests `folder_structure` to see what files ACTUALLY exist
2. **SECOND**: AI uses `file_exists` to verify exact paths (handles naming variations)
3. **THIRD**: AI uses `file_outline` or `symbol` to get exact line numbers

### For Endpoints:
1. AI requests `folder_structure` for src/routes or src/controllers
2. AI identifies correct file path from actual file list
3. If file exists → uses `insert_after_match` to add endpoint
4. If file not found → creates new file with `replace_lines` from line 1
5. Then checks `main.py` and adds route registration if needed

### For Service Functions:
1. AI requests `folder_structure` for src/services
2. AI identifies correct service file from actual list (handles analyticsservice.py vs analytics_service.py)
3. AI requests `symbol` context for the method
4. AI identifies the TODO comment and pass statement lines
5. AI uses `replace_lines` targeting ONLY the body lines (after docstring)
6. Method signature (def line) and docstring are preserved

## Testing

// turbo
```bash
npx tsc --noEmit --skipLibCheck
```

Run code generation with:
1. An endpoint with linked services
2. An updated service with skeleton code
3. Verify method signatures are preserved in output
4. Verify files are found even with naming variations

### Session 4: AIToolkit-AIPlanner Integration ✅ (NEW)

#### Modified Files

**`src/generators/codeEditingService/planner/AIPlanner.ts`**
- Added import for `AIToolkit, createAIToolkit, ToolRequest, ToolResponse`
- Added `private aiToolkit: AIToolkit` field
- Initialized AIToolkit in constructor: `this.aiToolkit = createAIToolkit(existingFiles)`
- Updated `updateFiles()` to also call `this.aiToolkit.updateFiles(files)`
- Rewrote `processContextRequests()` to:
  - Use AIToolkit for enhanced tool types: folder_structure, file_exists, file_outline, file_content, symbol, import_block, search_files, entity_lookup
  - Fall back to ContextEngine for legacy request types
  - Log useful info when files are found with fuzzy matching
  
#### Fixed Output Files

**`output/src/services/analyticsservice.py`**
- Completely rebuilt from corrupted state
- Proper class structure with `__init__(self, db: Session)`
- All methods have correct signatures and docstrings
- Clean TODO placeholders ready for AI implementation

**`output/src/routes/analytics_routes.py`**
- Fixed import from `analytics_service` → `analyticsservice`
- Fixed service instantiation: `AnalyticsService()` → `AnalyticsService(db)`

## Status: COMPLETE ✅

All identified issues have been fixed:
1. ✅ LinkedEntityContextProvider created
2. ✅ Category-based index refresh implemented
3. ✅ PayloadAnalyzer needsImplementation logic fixed
4. ✅ File structure examples added to prompts
5. ✅ Function signature preservation instructions added
6. ✅ AIToolkit created with fuzzy file matching
7. ✅ **AIToolkit integrated into AIPlanner** (FINAL STEP)
8. ✅ Corrupted output files repaired

