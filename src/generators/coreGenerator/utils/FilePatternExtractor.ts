/**
 * File Pattern Extractor
 * Extracts file naming patterns and folder structures from existing CodeDataInterface files
 * Language-agnostic - works with any file structure
 */

import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import { normalizeCodeDataInterface, createFileId } from './FilePathNormalizer';

/**
 * File naming patterns extracted from existing files
 */
export interface FilePatterns {
  /** Pattern for controller files (e.g., "{model}_controller.py" or "{Model}.controller.ts") */
  controllerPattern: string;
  /** Pattern for route files */
  routePattern: string;
  /** Pattern for service files */
  servicePattern: string;
  /** Pattern for schema/model files */
  schemaPattern: string;
  /** Pattern for middleware files */
  middlewarePattern: string;
  /** Base directory structure */
  baseDirectory: string;
  /** Example files for each type */
  examples: {
    controller?: CodeDataInterface;
    route?: CodeDataInterface;
    service?: CodeDataInterface;
    schema?: CodeDataInterface;
    middleware?: CodeDataInterface;
  };
}

/**
 * Extract file patterns from existing code files
 */
export function extractFilePatterns(files: CodeDataInterface[]): FilePatterns {
  const normalizedFiles = files.map(normalizeCodeDataInterface);
  
  // Group files by type based on filePath
  const controllers: CodeDataInterface[] = [];
  const routes: CodeDataInterface[] = [];
  const services: CodeDataInterface[] = [];
  const schemas: CodeDataInterface[] = [];
  const middlewares: CodeDataInterface[] = [];
  
  for (const file of normalizedFiles) {
    const filePath = (file.filePath || '').toLowerCase();
    const fileName = file.fileName.toLowerCase();
    
    // Flexible matching - check both path and filename
    // No hardcoded assumptions about specific folder names
    if (filePath.includes('controller') || fileName.includes('controller')) {
      controllers.push(file);
    }
    if (filePath.includes('route') || fileName.includes('route') || 
        filePath.includes('router') || fileName.includes('router')) {
      routes.push(file);
    }
    if (filePath.includes('service') || fileName.includes('service')) {
      services.push(file);
    }
    if (filePath.includes('schema') || fileName.includes('schema')) {
      schemas.push(file);
    }
    if (filePath.includes('middleware') || fileName.includes('middleware')) {
      middlewares.push(file);
    }
  }
  
  // Extract patterns from examples
  const controllerPattern = extractPattern(controllers, 'controller');
  const routePattern = extractPattern(routes, 'route');
  const servicePattern = extractPattern(services, 'service');
  const schemaPattern = extractPattern(schemas, 'schema');
  const middlewarePattern = extractPattern(middlewares, 'middleware');
  
  // Determine base directory (most common parent directory)
  const baseDirectory = extractBaseDirectory(normalizedFiles);
  
  return {
    controllerPattern,
    routePattern,
    servicePattern,
    schemaPattern,
    middlewarePattern,
    baseDirectory,
    examples: {
      controller: controllers[0],
      route: routes[0],
      service: services[0],
      schema: schemas[0],
      middleware: middlewares[0]
    }
  };
}

/**
 * Extract naming pattern from files
 * Completely dynamic - no hardcoded fallbacks
 */
function extractPattern(files: CodeDataInterface[], type: string): string {
  if (files.length === 0) {
    // No files exist - return flexible pattern that can adapt
    return `{model}_${type}`;
  }
  
  // Analyze first few files to find pattern
  const sample = files.slice(0, 3);
  const patterns: string[] = [];
  
  for (const file of sample) {
    const fileName = file.fileName;
    // Extract base name (remove extension)
    const baseName = fileName.replace(/\.[^.]+$/, '');
    
    // Try to identify model name pattern
    // Common patterns: "user_controller.py", "User.controller.ts", "userController.ts"
    if (baseName.includes('_')) {
      // Snake case: "user_controller" -> "{model}_controller"
      const parts = baseName.split('_');
      if (parts.length >= 2) {
        patterns.push(`{model}_${parts.slice(1).join('_')}`);
      }
    } else if (baseName.match(/[A-Z]/)) {
      // PascalCase or camelCase: "UserController" -> "{Model}Controller"
      const match = baseName.match(/^([A-Z][a-z]+)/);
      if (match) {
        patterns.push(`{Model}${baseName.substring(match[1].length)}`);
      }
    } else {
      // Simple: "usercontroller" -> "{model}controller"
      patterns.push(`{model}${baseName}`);
    }
  }
  
  // Return most common pattern
  if (patterns.length > 0) {
    return patterns[0]; // Use first pattern as representative
  }
  
  // If no pattern found, derive from first file's structure
  const firstFile = files[0];
  const baseName = firstFile.fileName.replace(/\.[^.]+$/, '');
  return `{model}_${baseName}`;
}

/**
 * Extract base directory structure
 * Completely dynamic - derives from actual files
 */
function extractBaseDirectory(files: CodeDataInterface[]): string {
  if (files.length === 0) {
    // No files - return empty string (let user decide)
    return '';
  }
  
  // Count directory occurrences
  const dirCounts = new Map<string, number>();
  
  for (const file of files) {
    const filePath = file.filePath || '';
    if (filePath) {
      // Get first directory level
      const firstDir = filePath.split('/').filter(p => p.length > 0)[0];
      if (firstDir) {
        dirCounts.set(firstDir, (dirCounts.get(firstDir) || 0) + 1);
      }
    }
  }
  
  // Return most common directory
  let maxCount = 0;
  let baseDir = '';
  
  for (const [dir, count] of dirCounts.entries()) {
    if (count > maxCount) {
      maxCount = count;
      baseDir = dir;
    }
  }
  
  return baseDir;
}

/**
 * Find file by model name and type
 */
export function findFileByModel(
  files: CodeDataInterface[],
  modelName: string,
  type: 'controller' | 'route' | 'service' | 'schema' | 'middleware'
): CodeDataInterface | null {
  const normalizedFiles = files.map(normalizeCodeDataInterface);
  const modelLower = modelName.toLowerCase();
  const modelPascal = modelName.charAt(0).toUpperCase() + modelName.slice(1).toLowerCase();
  
  for (const file of normalizedFiles) {
    const fileName = file.fileName.toLowerCase();
    const filePath = file.filePath.toLowerCase();
    
    // Check if file matches type
    const matchesType = 
      (type === 'controller' && (filePath.includes('controller') || fileName.includes('controller'))) ||
      (type === 'route' && (filePath.includes('route') || fileName.includes('route'))) ||
      (type === 'service' && (filePath.includes('service') || fileName.includes('service'))) ||
      (type === 'schema' && (filePath.includes('schema') || fileName.includes('schema'))) ||
      (type === 'middleware' && (filePath.includes('middleware') || fileName.includes('middleware')));
    
    if (matchesType) {
      // Check if file name contains model name
      if (fileName.includes(modelLower) || fileName.includes(modelPascal)) {
        return file;
      }
    }
  }
  
  return null;
}

/**
 * Get file path pattern for a model and type
 * Completely dynamic - derives from existing files, no hardcoded fallbacks
 */
export function getFilePathPattern(
  patterns: FilePatterns,
  modelName: string,
  type: 'controller' | 'route' | 'service' | 'schema' | 'middleware'
): { filePath: string; fileName: string } {
  const example = patterns.examples[type];
  
  if (example) {
    // Use the same directory structure as the example
    const filePath = example.filePath || '';
    
    // Generate fileName based on pattern
    let fileName = patterns[`${type}Pattern` as keyof FilePatterns] as string;
    fileName = fileName
      .replace(/{model}/g, modelName.toLowerCase())
      .replace(/{Model}/g, modelName.charAt(0).toUpperCase() + modelName.slice(1).toLowerCase());
    
    // Add extension from example
    const extMatch = example.fileName.match(/\.([^.]+)$/);
    if (extMatch) {
      const ext = extMatch[1];
      if (!fileName.includes('.')) {
        fileName += `.${ext}`;
      }
    }
    
    return { filePath, fileName };
  }
  
  // No example exists - derive from base directory and model name
  // Use the directory structure from the example's parent directory if available
  const filePath = patterns.baseDirectory || '';
  
  // Generate fileName from pattern or use simple fallback
  let fileName = patterns[`${type}Pattern` as keyof FilePatterns] as string;
  if (fileName && fileName !== `{model}_${type}`) {
    fileName = fileName
      .replace(/{model}/g, modelName.toLowerCase())
      .replace(/{Model}/g, modelName.charAt(0).toUpperCase() + modelName.slice(1).toLowerCase());
  } else {
    // Simple fallback - just model name and type
    fileName = `${modelName.toLowerCase()}_${type}`;
  }
  
  return { filePath, fileName };
}

