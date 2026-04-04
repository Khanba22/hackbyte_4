import { GeneratedCodeFile, RouteRegisterInfo } from "@/interfaces/codeGeneratorInterfaces/AIPipelineInterface";
import { logM } from '@/managers/LogManager';

/**
 * Dependency with version information
 */
interface DependencyInfo {
  package: string;
  version: string;
  source: string; // Which file/task it came from
}

/**
 * Merged dependencies result
 */
export interface MergedDependencies {
  dependencies: Record<string, string>;
  conflicts: Array<{
    package: string;
    versions: string[];
    selected: string;
  }>;
}

/**
 * Post-processing result from AI-generated code
 */
export interface AIPostProcessingResult {
  dependencies: Record<string, string>;
  routes: RouteRegisterInfo[];
  swaggerDocs: { paths: Record<string, any>; components: Record<string, any> };
  conflicts: Array<{
    package: string;
    versions: string[];
    selected: string;
  }>;
}

/**
 * AIPostProcessor - Processes AI-generated code to extract and merge metadata
 * 
 * Features:
 * - Extracts dependencies from all generated files
 * - Resolves version conflicts by selecting the latest version
 * - Merges route registration metadata
 * - Combines Swagger documentation
 */
export class AIPostProcessor {
  /**
   * Process all AI-generated files and extract metadata
   * @param files - Array of generated code files
   * @returns Post-processing result with merged metadata
   */
  static process(files: GeneratedCodeFile[]): AIPostProcessingResult {
    logM.log(`\n📊 [AIPostProcessor] Processing ${files.length} AI-generated files...`);

    // Extract dependencies
    const dependencyResult = this.extractAndMergeDependencies(files);
    
    // Extract routes with validation
    const routes = this.extractAndValidateRoutes(files);
    
    // Extract swagger docs with validation
    const swaggerDocs = this.extractAndValidateSwagger(files);

    logM.success(`✅ [AIPostProcessor] Processing complete:`);
    logM.log(`   - Dependencies: ${Object.keys(dependencyResult.dependencies).length} packages`);
    logM.log(`   - Conflicts resolved: ${dependencyResult.conflicts.length}`);
    logM.log(`   - Routes: ${routes.length} route(s) registered`);
    logM.log(`   - Swagger paths: ${Object.keys(swaggerDocs.paths).length} endpoint(s)`);
    
    const componentKeys = Object.keys(swaggerDocs.components);
    if (componentKeys.length > 0) {
      logM.log(`   - Swagger components: [${componentKeys.join(', ')}]`);
      Object.entries(swaggerDocs.components).forEach(([key, value]) => {
        if (typeof value === 'object' && value !== null) {
          const count = Object.keys(value).length;
          logM.log(`      • ${key}: ${count} item(s)`);
        }
      });
    }

    return {
      dependencies: dependencyResult.dependencies,
      routes,
      swaggerDocs,
      conflicts: dependencyResult.conflicts,
    };
  }

  /**
   * Extract and merge dependencies from all files with version conflict resolution
   * @param files - Array of generated code files
   * @returns Merged dependencies with conflict information
   */
  private static extractAndMergeDependencies(files: GeneratedCodeFile[]): MergedDependencies {
    const dependencyMap = new Map<string, DependencyInfo[]>();
    
    // Collect all dependencies
    files.forEach((file, index) => {
      if (!file.dependencies || file.dependencies.length === 0) return;
      
      file.dependencies.forEach((dep) => {
        const parsed = this.parseDependency(dep);
        if (!parsed) return;
        
        const { package: pkg, version } = parsed;
        
        if (!dependencyMap.has(pkg)) {
          dependencyMap.set(pkg, []);
        }
        
        dependencyMap.get(pkg)!.push({
          package: pkg,
          version,
          source: `${file.path} (file ${index + 1})`,
        });
      });
    });

    const merged: Record<string, string> = {};
    const conflicts: Array<{
      package: string;
      versions: string[];
      selected: string;
    }> = [];

    // Resolve version conflicts
    dependencyMap.forEach((infos, pkg) => {
      const uniqueVersions = [...new Set(infos.map((i) => i.version))];
      
      if (uniqueVersions.length === 1) {
        // No conflict
        merged[pkg] = uniqueVersions[0];
      } else {
        // Conflict detected - select latest version
        const latest = this.selectLatestVersion(uniqueVersions);
        merged[pkg] = latest;
        
        conflicts.push({
          package: pkg,
          versions: uniqueVersions,
          selected: latest,
        });
        
        logM.warn(`   ⚠️  Version conflict for ${pkg}:`);
        uniqueVersions.forEach((v) => {
          if (v === latest) {
            logM.warn(`      ✅ ${v} (selected)`);
          } else {
            logM.warn(`      ❌ ${v}`);
          }
        });
      }
    });

    return { dependencies: merged, conflicts };
  }

  /**
   * Parse dependency string in format "package:version"
   * @param dep - Dependency string
   * @returns Parsed package and version or null
   */
  private static parseDependency(dep: string): { package: string; version: string } | null {
    if (typeof dep !== "string" || !dep.includes(":")) {
      return null;
    }
    
    const colonIndex = dep.indexOf(":");
    const pkg = dep.substring(0, colonIndex).trim();
    const version = dep.substring(colonIndex + 1).trim();
    
    if (!pkg || !version) {
      return null;
    }
    
    return { package: pkg, version };
  }

  /**
   * Select the latest version from multiple versions
   * Supports semver with ^ and ~ prefixes
   * @param versions - Array of version strings
   * @returns Latest version string
   */
  private static selectLatestVersion(versions: string[]): string {
    if (versions.length === 0) return "latest";
    if (versions.length === 1) return versions[0];

    // Sort versions by semver comparison
    const sorted = [...versions].sort((a, b) => {
      return this.compareVersions(b, a); // Descending order
    });

    return sorted[0];
  }

  /**
   * Compare two semver versions
   * Returns:
   *  - Positive if v1 > v2
   *  - Negative if v1 < v2
   *  - 0 if equal
   * @param v1 - First version string
   * @param v2 - Second version string
   * @returns Comparison result
   */
  private static compareVersions(v1: string, v2: string): number {
    // Strip prefixes (^, ~, =, etc.)
    const clean1 = v1.replace(/^[\^~=]/, "");
    const clean2 = v2.replace(/^[\^~=]/, "");

    // Handle "latest"
    if (clean1 === "latest") return 1;
    if (clean2 === "latest") return -1;

    // Split by dots and compare numerically
    const parts1 = clean1.split(".").map((p) => parseInt(p, 10) || 0);
    const parts2 = clean2.split(".").map((p) => parseInt(p, 10) || 0);

    const maxLength = Math.max(parts1.length, parts2.length);

    for (let i = 0; i < maxLength; i++) {
      const num1 = parts1[i] || 0;
      const num2 = parts2[i] || 0;

      if (num1 > num2) return 1;
      if (num1 < num2) return -1;
    }

    return 0;
  }

  /**
   * Extract and validate route registration metadata from files
   * @param files - Array of generated code files
   * @returns Array of validated route registration info
   */
  private static extractAndValidateRoutes(files: GeneratedCodeFile[]): RouteRegisterInfo[] {
    const routes = files
      .filter((f) => f.type === "route" && f.routeRegister)
      .flatMap((f) => f.routeRegister || [])
      .filter((route) => {
        // Skip empty/invalid route objects (fallback values from AI)
        if (!route || !route.route || !route.importName || !route.importPath) {
          if (route && Object.keys(route).length > 0) {
            logM.warn(`   ⚠️  Skipping invalid route entry:`, route);
          }
          return false;
        }
        return true;
      });

    if (routes.length === 0) {
      return routes;
    }

    // Validate routes
    const validation = this.validateRoutes(routes);
    if (!validation.valid) {
      logM.warn(`   ⚠️  Route validation warnings:`);
      validation.errors.forEach(err => logM.warn(`      - ${err}`));
    }

    // Check for duplicate routes
    const routePaths = routes.map(r => r.route);
    const duplicates = routePaths.filter((path, index) => routePaths.indexOf(path) !== index);
    if (duplicates.length > 0) {
      logM.warn(`   ⚠️  Duplicate route paths detected:`);
      [...new Set(duplicates)].forEach(path => logM.warn(`      - ${path}`));
    }

    return routes;
  }

  /**
   * Validate route registration info
   * @param routes - Array of route registration info
   * @returns Validation result
   */
  private static validateRoutes(routes: RouteRegisterInfo[]): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    routes.forEach((route, index) => {
      if (!route.route) {
        errors.push(`Route ${index}: Missing 'route' field`);
      } else if (!route.route.startsWith("/")) {
        errors.push(`Route ${index}: Route must start with '/' (got: ${route.route})`);
      }

      if (!route.importName) {
        errors.push(`Route ${index}: Missing 'importName' field`);
      }

      if (!route.importPath) {
        errors.push(`Route ${index}: Missing 'importPath' field`);
      } else if (!route.importPath.startsWith("./") && !route.importPath.startsWith("../")) {
        errors.push(`Route ${index}: Import path must be relative (got: ${route.importPath})`);
      }
    });

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Extract, merge, and validate Swagger documentation from files
   * @param files - Array of generated code files
   * @returns Merged and validated swagger documentation with paths and components
   */
  private static extractAndValidateSwagger(files: GeneratedCodeFile[]): {
    paths: Record<string, any>;
    components: Record<string, any>;
  } {
    const mergedPaths: Record<string, any> = {};
    const mergedComponents: Record<string, any> = {};

    files
      .filter((f) => f.type === "route" && f.swaggerDoc)
      .forEach((f, fileIndex) => {
        let doc: any = f.swaggerDoc;
        if (!doc) return;

        // Parse swaggerDoc if it's a JSON string
        if (typeof doc === 'string') {
          if (doc.trim() === '') {
            logM.warn(`   ⚠️  File ${fileIndex + 1} (${f.path}): Empty swagger documentation string (skipped)`);
            return;
          }
          try {
            doc = JSON.parse(doc);
          } catch (e) {
            logM.warn(`   ⚠️  File ${fileIndex + 1} (${f.path}): Failed to parse swaggerDoc JSON string`);
            return;
          }
        }

        // Check if swagger doc is empty (fallback from AI)
        const isEmptyDoc = typeof doc === 'object' && Object.keys(doc).length === 0;
        const hasEmptyPaths = 'paths' in doc && 
                             typeof doc.paths === 'object' && 
                             Object.keys(doc.paths || {}).length === 0;
        
        if (isEmptyDoc || hasEmptyPaths) {
          logM.warn(`   ⚠️  File ${fileIndex + 1} (${f.path}): Empty swagger documentation (using fallback)`);
          return;
        }

        // New format with paths/components
        if (doc.paths) {
          // Merge paths
          Object.entries(doc.paths).forEach(([path, pathDoc]) => {
            if (mergedPaths[path]) {
              // Path already exists - merge methods
              logM.warn(`   ⚠️  Swagger path '${path}' exists in multiple files, merging methods...`);
              if (typeof pathDoc === 'object' && pathDoc !== null) {
                mergedPaths[path] = {
                  ...mergedPaths[path],
                  ...(pathDoc as Record<string, any>),
                };
              }
            } else {
              mergedPaths[path] = pathDoc;
            }
          });
          
          // Merge components
          if (doc.components) {
            Object.entries(doc.components).forEach(([key, value]) => {
              if (!mergedComponents[key]) {
                mergedComponents[key] = {};
              }
              
              // For schemas, check for conflicts
              if (key === 'schemas' && typeof value === 'object' && value !== null) {
                Object.entries(value).forEach(([schemaName, schemaDoc]) => {
                  if (mergedComponents[key][schemaName]) {
                    logM.warn(`   ⚠️  Schema '${schemaName}' defined multiple times, using first definition`);
                  } else {
                    mergedComponents[key][schemaName] = schemaDoc;
                  }
                });
              } else {
                Object.assign(mergedComponents[key], value as any);
              }
            });
          }
          return;
        }

        // Back-compat: plain paths map (legacy format)
        logM.warn(`   ⚠️  File ${fileIndex + 1} uses legacy swagger format (paths only), consider updating to include components`);
        Object.assign(mergedPaths, doc);
      });

    // Validate swagger paths
    if (Object.keys(mergedPaths).length > 0) {
      const validation = this.validateSwaggerPaths(mergedPaths);
      if (!validation.valid) {
        logM.warn(`   ⚠️  Swagger documentation validation warnings:`);
        validation.errors.forEach(err => logM.warn(`      - ${err}`));
      }
    }

    return { paths: mergedPaths, components: mergedComponents };
  }

  /**
   * Validate Swagger paths structure
   * @param paths - Swagger paths object
   * @returns Validation result
   */
  private static validateSwaggerPaths(paths: Record<string, any>): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];
    const validMethods = ['get', 'post', 'put', 'delete', 'patch', 'options', 'head'];

    Object.entries(paths).forEach(([path, pathDoc]) => {
      // Validate path format
      if (!path.startsWith('/')) {
        errors.push(`Path must start with '/' (got: ${path})`);
      }

      // Validate path document
      if (typeof pathDoc !== 'object' || pathDoc === null) {
        errors.push(`Invalid path documentation for ${path}`);
        return;
      }

      // Validate HTTP methods
      Object.keys(pathDoc).forEach((method) => {
        if (!validMethods.includes(method.toLowerCase())) {
          errors.push(`Invalid HTTP method '${method}' for path ${path}`);
        }

        // Validate method has required fields
        const methodDoc = pathDoc[method];
        if (typeof methodDoc === 'object' && methodDoc !== null) {
          if (!methodDoc.responses) {
            errors.push(`Missing 'responses' for ${method.toUpperCase()} ${path}`);
          }
          if (!methodDoc.tags || !Array.isArray(methodDoc.tags)) {
            errors.push(`Missing or invalid 'tags' for ${method.toUpperCase()} ${path}`);
          }
        }
      });
    });

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Format dependencies for package.json
   * @param dependencies - Dependency map
   * @returns Formatted object with proper version notation
   */
  static formatForPackageJson(dependencies: Record<string, string>): Record<string, string> {
    const formatted: Record<string, string> = {};

    Object.entries(dependencies).forEach(([pkg, version]) => {
      // Ensure version has proper prefix (^ for semantic versioning)
      if (!version.startsWith("^") && !version.startsWith("~") && version !== "latest") {
        formatted[pkg] = `^${version}`;
      } else {
        formatted[pkg] = version;
      }
    });

    return formatted;
  }

  /**
   * Validate extracted dependencies
   * @param dependencies - Dependency map
   * @returns Validation result
   */
  static validateDependencies(dependencies: Record<string, string>): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    Object.entries(dependencies).forEach(([pkg, version]) => {
      if (!pkg || typeof pkg !== "string") {
        errors.push(`Invalid package name: ${pkg}`);
      }

      if (!version || typeof version !== "string") {
        errors.push(`Invalid version for ${pkg}: ${version}`);
      }

      // Check for valid semver pattern
      const semverPattern = /^[\^~]?\d+\.\d+\.\d+(-[\w.]+)?(\+[\w.]+)?$|^latest$/;
      if (!semverPattern.test(version)) {
        errors.push(`Invalid version format for ${pkg}: ${version}`);
      }
    });

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

export default AIPostProcessor;

