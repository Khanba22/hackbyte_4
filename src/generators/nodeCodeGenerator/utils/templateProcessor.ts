import fs from 'fs';
import path from 'path';

/**
 * Process template files by replacing placeholders with actual values
 * @param templateContent - The template content as a string
 * @param variables - Object with key-value pairs for replacement
 * @returns Processed template content
 */
export function processTemplate(templateContent: string, variables: Record<string, string | number>): string {
  let processed = templateContent;
  
  // Replace all ${KEY} placeholders with values
  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\$\\{${key}\\}`, 'g');
    processed = processed.replace(regex, String(value));
  });
  
  return processed;
}

/**
 * Read template file and process it with variables
 * @param templatePath - Path to the template file
 * @param variables - Object with key-value pairs for replacement
 * @returns Processed template content
 */
export function readAndProcessTemplate(templatePath: string, variables: Record<string, string | number>): string {
  try {
    // Get the absolute path relative to the project root
    const absolutePath = path.resolve(process.cwd(), templatePath);
    const templateContent = fs.readFileSync(absolutePath, 'utf-8');
    return processTemplate(templateContent, variables);
  } catch (error) {
    // If file doesn't exist, try reading from src directory
    try {
      const srcPath = path.resolve(process.cwd(), 'src', templatePath);
      const templateContent = fs.readFileSync(srcPath, 'utf-8');
      return processTemplate(templateContent, variables);
    } catch (srcError) {
      throw new Error(`Failed to read template file: ${templatePath}. Original error: ${error}`);
    }
  }
}

/**
 * Load template from the templates directory
 * @param templateFileName - Name of the template file
 * @param variables - Object with key-value pairs for replacement
 * @returns Processed template content
 */
export function loadTemplate(templateFileName: string, variables: Record<string, string | number>): string {
  // Template files are in src/generators/nodeCodeGenerator/templates/cloudTemplates/
  const templatePath = `src/generators/nodeCodeGenerator/templates/cloudTemplates/${templateFileName}`;
  return readAndProcessTemplate(templatePath, variables);
}

