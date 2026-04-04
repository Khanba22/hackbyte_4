import { generatePrismaSchema, MongoDBModel, PrismaConfig } from './functions/code-generator/runtime/node/database/prisma/prisma.ts';

// Test function to demonstrate the new relation handling
function testRelationHandling(): string {
  const testModels: MongoDBModel[] = [
    {
      name: "User",
      properties: [
        {
          name: "name",
          type: "String",
          required: true
        },
        {
          name: "profile",
          type: "ObjectId",
          reference: "Profile",
          required: true,
          isArray: false
        },
        {
          name: "orders",
          type: "ObjectId",
          reference: "Order",
          required: false,
          isArray: true
        }
      ],
      options: {
        timestamps: true
      }
    },
    {
      name: "Profile",
      properties: [
        {
          name: "bio",
          type: "String",
          required: false
        }
      ],
      options: {
        timestamps: true
      }
    },
    {
      name: "Order",
      properties: [
        {
          name: "orderNumber",
          type: "String",
          required: true
        },
        {
          name: "user",
          type: "ObjectId",
          reference: "User",
          required: true,
          isArray: false
        }
      ],
      options: {
        timestamps: true
      }
    }
  ];

  const config: PrismaConfig = {
    database: 'postgresql',
    databaseUrl: 'env("DATABASE_URL")'
  };

  return generatePrismaSchema(testModels, config);
}

console.log("Generated Prisma Schema:");
console.log("=".repeat(50));
console.log(testRelationHandling()); 