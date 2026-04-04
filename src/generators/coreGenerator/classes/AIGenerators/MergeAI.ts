import { GeneratedCodeFile } from '@/interfaces/codeGeneratorInterfaces/AIPipelineInterface';
import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import AIGenerator from '@/generators/coreGenerator/classes/AIGenerators/AiGenerator';
import { ModelConfig } from '@/interfaces/codeGeneratorInterfaces/ModelConfig';
import { logM } from '@/managers/LogManager';

interface MergeRequest {
  path: string;
  files: (GeneratedCodeFile | CodeDataInterface)[];
}

interface MergeResult {
  path: string;
  mergedCode: string;
  type: string;
  dependencies: string[];
  imports: string[];
  exports: string[];
}

interface StandardizedMergeResult {
  fileName: string;
  filePath: string;
  code: string;
}

interface MergeAIConfig {
  mergeSystemPrompt: string;
  typeEnum: string[];
  languageName: string; // e.g., "TypeScript/Node.js" or "Python/FastAPI"
}

class MergeAI extends AIGenerator {
  private mergeResponseSchema: any;
  private config: MergeAIConfig;

  constructor(
    config: MergeAIConfig,
    apiKey?: string,
    modelConfig?: ModelConfig
  ) {
    super(config.mergeSystemPrompt, apiKey, modelConfig);
    this.config = config;
    
    // Define schema for MergeResult
    this.mergeResponseSchema = {
      type: "object",
      properties: {
        path: { type: "string" },
        mergedCode: { type: "string" },
        type: { 
          type: "string",
          enum: config.typeEnum
        },
        dependencies: { 
          type: "array",
          items: { type: "string" }
        },
        imports: { 
          type: "array",
          items: { type: "string" }
        },
        exports: { 
          type: "array",
          items: { type: "string" }
        }
      },
      required: ["path", "mergedCode", "type"]
    };
  }

  /**
   * Merge multiple files with the same path into a single file
   */
  async mergeFiles(mergeRequest: MergeRequest): Promise<MergeResult> {
    try {
      logM.log(`🔄 Merging ${mergeRequest.files.length} files for path: ${mergeRequest.path}`);
      
      // Convert all files to a consistent format for merging
      const fileContents = mergeRequest.files.map((file, index) => {
        if ('code' in file && 'fileName' in file) {
          // CodeDataInterface format
          return {
            source: 'CRUD',
            content: file.code,
            fileName: file.fileName
          };
        } else {
          // GeneratedCodeFile format
          return {
            source: 'AI',
            content: file.code,
            fileName: file.path.split('/').pop() || 'unknown'
          };
        }
      });

      const mergePrompt = this.generateMergePrompt(mergeRequest.path, fileContents);

      logM.log(`📤 Sending merge request to Gemini API via AIGenerator...`);

      const responseText = await this.generateJSONData(
        mergePrompt,
        this.mergeResponseSchema
      );

      logM.log(`📥 Received merge response from Gemini API`);
      
      let parsedResponse: MergeResult;
      try {
        parsedResponse = JSON.parse(responseText);
      } catch (parseError) {
        logM.error('❌ Failed to parse merge JSON response:', responseText);
        throw new Error(`Invalid JSON response: ${parseError}`);
      }

      logM.success(`✅ Successfully merged files for path: ${mergeRequest.path}`);
      return parsedResponse;

    } catch (error) {
      logM.error('Error merging files for path:', mergeRequest.path, error);
      throw new Error(`Failed to merge files for path ${mergeRequest.path}: ${error}`);
    }
  }

  /**
   * Process multiple merge requests in batches and return standardized results
   */
  async processMergeRequests(
    mergeRequests: MergeRequest[],
    rateLimitDelay: number = 2000
  ): Promise<Map<string, StandardizedMergeResult>> {
    const results = new Map<string, StandardizedMergeResult>();
    
    logM.log(`🚀 Starting batch merge processing for ${mergeRequests.length} file groups`);
    
    for (let i = 0; i < mergeRequests.length; i++) {
      const request = mergeRequests[i];
      
      try {
        logM.log(`\n📋 Processing merge request ${i + 1}/${mergeRequests.length}: ${request.path}`);
        
        const mergedResult = await this.mergeFiles(request);
        
        // Convert to standardized format
        const standardizedResult: StandardizedMergeResult = {
          fileName: request.path.split('/').pop() || 'unknown',
          filePath: request.path.split('/').slice(0, -1).join('/'),
          code: mergedResult.mergedCode
        };
        
        results.set(request.path, standardizedResult);
        
        logM.success(`✅ Merge request ${request.path} completed successfully`);
        
        // Add delay between requests to respect rate limits
        if (i < mergeRequests.length - 1) {
          logM.log(`⏳ Waiting ${rateLimitDelay}ms before next merge request...`);
          await this.delay(rateLimitDelay);
        }
        
      } catch (error) {
        logM.error(`❌ Merge request ${request.path} failed:`, error);
        // For failed merges, use the first file as fallback
        const fallbackFile = request.files[0];
        if (fallbackFile) {
          const fallbackResult: StandardizedMergeResult = {
            fileName: request.path.split('/').pop() || 'unknown',
            filePath: request.path.split('/').slice(0, -1).join('/'),
            code: 'code' in fallbackFile ? fallbackFile.code : ''
          };
          results.set(request.path, fallbackResult);
        }
      }
    }
    
    const successfulMerges = results.size;
    logM.log(`\n📊 Batch merge processing completed: ${successfulMerges}/${mergeRequests.length} merges successful`);
    
    return results;
  }

  /**
   * Generate the merge prompt for AI - language-specific
   */
  private generateMergePrompt(path: string, fileContents: Array<{source: string, content: string, fileName: string}>): string {
    const fileDescriptions = fileContents.map((file, index) => 
      `File ${index + 1} (Source: ${file.source}):\n${file.content}\n`
    ).join('\n---\n');

    const typeEnumStr = this.config.typeEnum.join('|');
    const languageName = this.config.languageName;

    return `${this.config.mergeSystemPrompt}

File Path: ${path}

Files to merge:
${fileDescriptions}

Instructions:
1. Analyze all the provided files and understand their functionality
2. Merge them into a single, cohesive file that combines all functionality
3. Remove duplicate imports, exports, and dependencies
4. Ensure the merged code follows ${languageName} best practices
5. Maintain all functionality from the original files
6. If there are conflicting implementations, choose the more comprehensive one or combine them intelligently
7. Ensure proper error handling and type safety
8. Use appropriate ${languageName} patterns (classes, functions, interfaces/decorators)
9. Maintain framework conventions if applicable
10. Ensure proper dependency injection patterns

Return the merged result as a JSON object with the following structure:
{
  "path": "${path.split('/').slice(0, -1).join('/')}",
  "mergedCode": "the merged code",
  "type": "${typeEnumStr}",
  "dependencies": ["array", "of", "dependencies"],
  "imports": ["array", "of", "import", "statements"],
  "exports": ["array", "of", "exports"]
}

Make sure the merged code is production-ready and follows ${languageName} best practices.`;
  }

  /**
   * Utility: Delay function
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Test the connection to Gemini API
   */
  async testConnection(): Promise<boolean> {
    try {
      logM.log('🧪 Testing MergeAI Gemini API connection...');
      
      const testSchema = {
        type: "object",
        properties: {
          status: { type: "string" }
        },
        required: ["status"]
      };

      const responseText = await this.generateJSONData(
        'Return a simple JSON object with a "status" field set to "ok"',
        testSchema
      );

      if (responseText) {
        const parsed = JSON.parse(responseText);
        if (parsed.status === 'ok') {
          logM.success('✅ MergeAI Gemini API connection successful');
          return true;
        }
      }
      
      logM.log('⚠️  MergeAI Gemini API connection test failed');
      return false;
    } catch (error) {
      logM.error('❌ MergeAI Gemini API connection test failed:', error);
      return false;
    }
  }
}

export default MergeAI;
export type { MergeAIConfig };

