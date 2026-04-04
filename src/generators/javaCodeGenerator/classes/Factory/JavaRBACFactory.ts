import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import CodeFactory from './CodeFactory';
import { rbacConfigTemplate } from '@/generators/javaCodeGenerator/templates/rbacConfigTemplate';
import { authRoleEntityTemplate, authRoleRepositoryTemplate } from '@/generators/javaCodeGenerator/templates/rbacTemplates/roleEntityTemplate';
import { rbacFilterTemplate } from '@/generators/javaCodeGenerator/templates/rbacTemplates/rbacFilterTemplate';
import { rbacKeyFilterTemplate } from '@/generators/javaCodeGenerator/templates/rbacTemplates/rbacKeyFilterTemplate';
import { getJavaSourcePath, getDefaultJavaConfig } from '@/generators/javaCodeGenerator/utils/javaTypeMapper';

/**
 * Factory for generating RBAC (Role-Based Access Control) code for Java/Spring Boot.
 * Generates rbac.json, Role entity, RBAC filters, and migration instructions.
 */
class JavaRBACFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    // If RBAC is not enabled, return empty array
    if (!this.metaData?.rbac?.enabled) {
      return [];
    }

    const javaConfig = this.metaData.javaConfig || getDefaultJavaConfig();
    const srcPath = getJavaSourcePath(javaConfig.basePackage);
    const authPath = `${srcPath}/auth`;
    const securityPath = `${srcPath}/security`;
    const codeDataArr: CodeDataInterface[] = [];

    // 1. rbac.json config — placed under src/main/resources/data/
    codeDataArr.push({
      fileName: 'rbac.json',
      filePath: 'src/main/resources/data',
      code: rbacConfigTemplate,
    });

    // 2. AuthRoleEntity.java
    codeDataArr.push({
      fileName: 'AuthRoleEntity.java',
      filePath: authPath,
      code: authRoleEntityTemplate(javaConfig.basePackage),
    });

    // 3. AuthRoleRepository.java
    codeDataArr.push({
      fileName: 'AuthRoleRepository.java',
      filePath: authPath,
      code: authRoleRepositoryTemplate(javaConfig.basePackage),
    });

    // 4. RbacAccessFilter.java
    codeDataArr.push({
      fileName: 'RbacAccessFilter.java',
      filePath: securityPath,
      code: rbacFilterTemplate(javaConfig.basePackage),
    });

    // 5. RbacKeyFilter.java
    codeDataArr.push({
      fileName: 'RbacKeyFilter.java',
      filePath: securityPath,
      code: rbacKeyFilterTemplate(javaConfig.basePackage),
    });

    // 6. Migration instructions
    codeDataArr.push({
      fileName: 'rbac_migration_instructions.md',
      filePath: `${srcPath}/auth`,
      code: this.generateMigrationInstructions(),
    });

    return codeDataArr;
  }

  private generateMigrationInstructions(): string {
    return `# RBAC Migration Instructions (Spring Boot / JPA)

## Step 1: Role Entity
The AuthRoleEntity.java has been generated automatically. Hibernate will create the table via \`ddl-auto: update\`.

## Step 2: Add roleId to User Entity
In your AuthUserEntity.java (or custom User entity), add:

\`\`\`java
@ManyToOne(fetch = FetchType.EAGER)
@JoinColumn(name = "role_id")
private AuthRoleEntity role;
\`\`\`

## Step 3: Seed Initial Roles
Use a \`CommandLineRunner\` or \`ApplicationRunner\` bean:

\`\`\`java
@Bean
CommandLineRunner seedRoles(AuthRoleRepository roleRepository) {
    return args -> {
        if (roleRepository.count() == 0) {
            roleRepository.save(AuthRoleEntity.builder().type("admin").description("Administrator role").build());
            roleRepository.save(AuthRoleEntity.builder().type("user").description("Standard user role").build());
            roleRepository.save(AuthRoleEntity.builder().type("guest").description("Guest user role").build());
        }
    };
}
\`\`\`

## Step 4: RBAC Filters
The RbacAccessFilter and RbacKeyFilter are auto-registered as Spring components.
They read permissions from \`src/main/resources/data/rbac.json\`.
`;
  }
}

export default JavaRBACFactory;
