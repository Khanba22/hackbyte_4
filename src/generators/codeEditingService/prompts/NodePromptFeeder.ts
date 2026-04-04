/**
 * NodePromptFeeder - Node.js/TypeScript specific prompt generation
 * Implements language-specific conventions for TypeScript backend development
 */

import { EntityCategory } from '@/interfaces/codeeditingservice/EntityInterfaces';
import { Runtime } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';
import { 
  PromptFeeder, 
  FolderConventions, 
  NamingConventions, 
  ImportPatterns,
  FileNamingPatterns
} from './PromptFeeder';

/**
 * NodePromptFeeder - TypeScript/Node.js specific implementation
 */
export class NodePromptFeeder extends PromptFeeder {
  constructor() {
    super(Runtime.NODEJS);
  }

  /**
   * Get folder structure conventions for Node.js/TypeScript
   */
  getFolderConventions(): FolderConventions {
    return {
      services: 'src/services',
      controllers: 'src/controllers',
      middlewares: 'src/middlewares',
      routes: 'src/routes',
      models: 'src/models',
      utils: 'src/utils',
      config: 'src/config',
      interfaces: 'src/interfaces',
      schemas: 'src/schemas',
    };
  }

  /**
   * Get naming conventions for Node.js/TypeScript
   */
  getNamingConventions(): NamingConventions {
    return {
      fileCase: 'camelCase',
      classCase: 'PascalCase',
      functionCase: 'camelCase',
      variableCase: 'camelCase',
      constantCase: 'UPPER_SNAKE_CASE',
      fileExtension: '.ts',
    };
  }

  /**
   * Get import patterns for Node.js/TypeScript
   */
  getImportPatterns(): ImportPatterns {
    return {
      example: `import { ServiceName } from '@/services/serviceName';
import { Request, Response, NextFunction } from 'express';
import { Model } from '@/models/Model';`,
      pathAlias: '@/',
      preferRelative: false,
      template: "import { {{imports}} } from '{{path}}';",
    };
  }

  /**
   * Get file naming patterns for Node.js/TypeScript
   * Pattern: {name} = camelCase, {Name} = PascalCase
   */
  getFileNamingPatterns(): FileNamingPatterns {
    return {
      route: '{name}.routes.ts',
      service: '{Name}Service.service.ts',
      controller: '{name}.controller.ts',
      middleware: '{name}.middleware.ts',
      function: '{name}.ts',
      schema: '{name}.interface.ts',
    };
  }

  /**
   * Get code pattern examples for TypeScript entities
   */
  getCodePatternExamples(entityType: EntityCategory): string {
    switch (entityType) {
      case 'service':
        return `\`\`\`typescript
// Service Pattern - TypeScript
import { PrismaClient } from '@prisma/client';
import { logM } from '@/managers/LogManager';

export class UserService {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient();
  }

  async findById(id: string): Promise<User | null> {
    try {
      return await this.prisma.user.findUnique({
        where: { id }
      });
    } catch (error) {
      logM.error('Error finding user:', error);
      throw error;
    }
  }

  async create(data: CreateUserDto): Promise<User> {
    try {
      return await this.prisma.user.create({
        data
      });
    } catch (error) {
      logM.error('Error creating user:', error);
      throw error;
    }
  }
}

export default new UserService();
\`\`\``;

      case 'middleware':
        return `\`\`\`typescript
// Middleware Pattern - TypeScript
import { Request, Response, NextFunction } from 'express';
import { logM } from '@/managers/LogManager';

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      res.status(401).json({ error: 'No token provided' });
      return;
    }

    // Verify token logic here
    const decoded = verifyToken(token);
    req.user = decoded;
    
    next();
  } catch (error) {
    logM.error('Auth middleware error:', error);
    res.status(401).json({ error: 'Invalid token' });
  }
};

export default authMiddleware;
\`\`\``;

      case 'endpoint':
        return `\`\`\`typescript
// Endpoint/Controller Pattern - TypeScript
import { Request, Response } from 'express';
import userService from '@/services/userService';
import { logM } from '@/managers/LogManager';

export const getUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const user = await userService.findById(id);
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    res.status(200).json({ data: user });
  } catch (error) {
    logM.error('Error in getUser:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const userData = req.body;
    const user = await userService.create(userData);
    res.status(201).json({ data: user });
  } catch (error) {
    logM.error('Error in createUser:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
\`\`\``;

      case 'function':
        return `\`\`\`typescript
// Function Pattern - TypeScript
import { logM } from '@/managers/LogManager';

/**
 * Validates email format
 * @param email - Email string to validate
 * @returns boolean indicating if email is valid
 */
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Async function example with error handling
 */
export const processData = async (data: InputData): Promise<ProcessedData> => {
  try {
    // Processing logic here
    const result = await someAsyncOperation(data);
    return result;
  } catch (error) {
    logM.error('Error processing data:', error);
    throw new Error('Failed to process data');
  }
};
\`\`\``;

      default:
        return `\`\`\`typescript
// Generic TypeScript Pattern
export const exampleFunction = async (param: string): Promise<Result> => {
  try {
    // Implementation here
    return result;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};
\`\`\``;
    }
  }

  /**
   * Get the file path for an entity based on TypeScript conventions
   */
  getEntityFilePath(entityType: EntityCategory, entityName: string): string {
    const folders = this.getFolderConventions();
    const fileName = this.formatName(entityName, 'file');
    
    switch (entityType) {
      case 'service':
        return `${folders.services}/${fileName}.ts`;
      case 'middleware':
        return `${folders.middlewares}/${fileName}.ts`;
      case 'endpoint':
        return `${folders.controllers}/${fileName}.ts`;
      case 'function':
        return `${folders.utils}/${fileName}.ts`;
      default:
        return `src/${fileName}.ts`;
    }
  }

  /**
   * Format a name according to TypeScript conventions
   */
  formatName(name: string, type: 'class' | 'function' | 'file' | 'variable'): string {
    // Remove special characters and split into words
    const words = name
      .replace(/[^a-zA-Z0-9]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 0);

    switch (type) {
      case 'class':
        // PascalCase
        return words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
      
      case 'function':
      case 'variable':
      case 'file':
        // camelCase
        return words.map((w, i) => {
          if (i === 0) return w.toLowerCase();
          return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
        }).join('');
      
      default:
        return name;
    }
  }
}

export default NodePromptFeeder;

