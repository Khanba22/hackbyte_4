import { prismaStringReturn } from './functions/code-generator/runtime/node/database/prisma/prisma';
import { example } from './functions/code-generator/runtime/node/database/prisma/prisma_example';

// Test the relation handling
console.log('Testing Prisma Schema Generation with Relations...\n');

const generatedSchema = prismaStringReturn(example);
console.log(generatedSchema); 