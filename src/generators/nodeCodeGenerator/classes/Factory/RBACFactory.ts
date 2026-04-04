import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { rbacConfigTemplate } from "@/generators/nodeCodeGenerator/templates/rbacConfigTemplate";

class RBACFactory extends CodeFactory {
  /**
   * Generates RBAC configuration and related files
   */
  generateCode(): CodeDataInterface[] {
    // If RBAC is not enabled, return empty array
    if (!this.metaData?.rbac?.enabled) {
      return [];
    }

    const codeDataArr: CodeDataInterface[] = [];

    // Generate RBAC configuration JSON file
    codeDataArr.push({
      fileName: "rbac.json",
      filePath: "src/data",
      code: rbacConfigTemplate,
    });

    // Generate Prisma schema additions for Role model
    codeDataArr.push({
      fileName: "rbac_schema_addition.prisma",
      filePath: "src/prisma",
      code: this.generateRolePrismaSchema(),
    });

    // Generate migration instructions
    codeDataArr.push({
      fileName: "rbac_migration_instructions.md",
      filePath: "src/prisma",
      code: this.generateMigrationInstructions(),
    });

    return codeDataArr;
  }

  /**
   * Generates Prisma schema for Role model
   */
  private generateRolePrismaSchema(): string {
    return `// RBAC Role Model
// Add this model to your schema.prisma file

model Role {
  id          Int      @id @default(autoincrement())
  type        String   @unique
  description String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  users       User[]
  
  @@map("roles")
}

// Add this field to your User model:
// roleId  Int?
// role    Role? @relation(fields: [roleId], references: [id])
`;
  }

  /**
   * Generates migration instructions
   */
  private generateMigrationInstructions(): string {
    return `# RBAC Migration Instructions

## Step 1: Add Role Model to Prisma Schema

Add the Role model to your \`schema.prisma\` file. See \`rbac_schema_addition.prisma\` for the model definition.

## Step 2: Add roleId to User Model

In your \`schema.prisma\` file, add the following to the User model:

\`\`\`prisma
roleId  Int?
role    Role? @relation(fields: [roleId], references: [id])
\`\`\`

## Step 3: Run Migration

After updating the schema, run:

\`\`\`bash
npx prisma migrate dev --name add_rbac_role_model
\`\`\`

## Step 4: Seed Initial Roles

Create initial roles based on your RBAC configuration in \`rbac.json\`.

Example seed script:
\`\`\`typescript
const roles = [
  { type: 'admin', description: 'Administrator role' },
  { type: 'user', description: 'Standard user role' },
  { type: 'guest', description: 'Guest user role' },
];

await db.role.createMany({ data: roles });
\`\`\`
`;
  }
}

export default RBACFactory;

