/**
 * Prompts Module - Language-specific prompt generation
 */

export { PromptFeeder } from './PromptFeeder';
export type { 
  FolderConventions, 
  NamingConventions, 
  ImportPatterns, 
  ToolDefinition, 
  ToolResult 
} from './PromptFeeder';

export { NodePromptFeeder } from './NodePromptFeeder';
export { PythonPromptFeeder } from './PythonPromptFeeder';

// Factory function to get the appropriate prompt feeder
import { NodePromptFeeder } from './NodePromptFeeder';
import { PythonPromptFeeder } from './PythonPromptFeeder';
import { JavaPromptFeeder } from './JavaPromptFeeder';
import { PromptFeeder } from './PromptFeeder';
import { Runtime } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';

export function createPromptFeeder(runtime: Runtime): PromptFeeder {
  switch (runtime) {
    case Runtime.NODEJS:
      return new NodePromptFeeder();
    case Runtime.PYTHON:
      return new PythonPromptFeeder();
    case Runtime.JAVA:
      return new JavaPromptFeeder();
    default:
      throw new Error(`Unsupported runtime: ${runtime}`);
  }
}

