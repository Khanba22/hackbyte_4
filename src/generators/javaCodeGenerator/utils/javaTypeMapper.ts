import { ModelPropertyType } from '@/interfaces/entities/entity_blueprints/ModelPropertyInterface';

/**
 * Maps ModelPropertyType to Java types for JPA entity generation.
 */
export function mapToJavaType(type: ModelPropertyType, isArray?: boolean): string {
  let javaType: string;

  switch (type) {
    case ModelPropertyType.String:
      javaType = 'String';
      break;
    case ModelPropertyType.Integer:
      javaType = 'Long';
      break;
    case ModelPropertyType.Float:
      javaType = 'Double';
      break;
    case ModelPropertyType.Boolean:
      javaType = 'Boolean';
      break;
    case ModelPropertyType.Date:
      javaType = 'LocalDateTime';
      break;
    case ModelPropertyType.File:
      javaType = 'String'; // Store file URL/path as String
      break;
    case ModelPropertyType.Reference:
      javaType = 'Long'; // Foreign key reference
      break;
    default:
      javaType = 'String';
  }

  if (isArray) {
    return `List<${javaType}>`;
  }

  return javaType;
}

/**
 * Returns the Java import statements required for a given property type.
 */
export function getJavaImportsForType(type: ModelPropertyType, isArray?: boolean): string[] {
  const imports: string[] = [];

  if (isArray) {
    imports.push('java.util.List');
  }

  switch (type) {
    case ModelPropertyType.Date:
      imports.push('java.time.LocalDateTime');
      break;
    default:
      break;
  }

  return imports;
}

/**
 * Converts a model name to camelCase (for variable names).
 */
export function toCamelCase(name: string): string {
  return name.charAt(0).toLowerCase() + name.slice(1);
}

/**
 * Converts a model name to PascalCase (for class names).
 */
export function toPascalCase(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * Converts a name to snake_case (for database table/column names).
 */
export function toSnakeCase(name: string): string {
  return name
    .replace(/([A-Z])/g, '_$1')
    .toLowerCase()
    .replace(/^_/, '');
}

/**
 * Gets the Java source path for a given base package.
 * e.g., "com.example.app" -> "src/main/java/com/example/app"
 */
export function getJavaSourcePath(basePackage: string): string {
  const packagePath = basePackage.replace(/\./g, '/');
  return `src/main/java/${packagePath}`;
}

/**
 * Returns default Java config values.
 */
export function getDefaultJavaConfig() {
  return {
    javaVersion: '21' as const,
    buildTool: 'maven' as const,
    groupId: 'com.example',
    artifactId: 'app',
    basePackage: 'com.example.app',
    springDependencies: ['spring-web', 'spring-data-jpa', 'lombok', 'validation'],
  };
}
