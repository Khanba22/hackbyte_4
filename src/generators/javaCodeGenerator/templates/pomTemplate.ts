import { MetaDataInterface, JavaConfig, DatabaseType } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';
import { StorageType } from '@/interfaces';
import { getDefaultJavaConfig } from '@/generators/javaCodeGenerator/utils/javaTypeMapper';

/**
 * Generates a dynamic pom.xml for Spring Boot projects.
 */
export function pomTemplate(metadata: MetaDataInterface): string {
  const javaConfig = metadata.javaConfig || getDefaultJavaConfig();
  const deps = javaConfig.springDependencies || [];

  const springBootVersion = '3.4.1';
  const javaVersion = javaConfig.javaVersion || '21';

  // Build dependency blocks
  const dependencyBlocks = buildDependencyBlocks(deps, metadata);

  return `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>${springBootVersion}</version>
        <relativePath/>
    </parent>

    <groupId>${javaConfig.groupId}</groupId>
    <artifactId>${javaConfig.artifactId}</artifactId>
    <version>0.0.1-SNAPSHOT</version>
    <name>${javaConfig.artifactId}</name>
    <description>Generated Spring Boot application</description>

    <properties>
        <java.version>${javaVersion}</java.version>
    </properties>

    <dependencies>
${dependencyBlocks}

        <!-- Test -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
${deps.includes('lombok') ? `                <configuration>
                    <excludes>
                        <exclude>
                            <groupId>org.projectlombok</groupId>
                            <artifactId>lombok</artifactId>
                        </exclude>
                    </excludes>
                </configuration>` : ''}
            </plugin>
        </plugins>
    </build>

</project>
`;
}

function buildDependencyBlocks(deps: string[], metadata: MetaDataInterface): string {
  const blocks: string[] = [];

  if (deps.includes('spring-web')) {
    blocks.push(`        <!-- Spring Web -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>`);
  }

  if (deps.includes('spring-data-jpa')) {
    blocks.push(`        <!-- Spring Data JPA -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>`);

    // Always include H2 for fallback/development use
    blocks.push(`        <!-- H2 Database (fallback/dev) -->
        <dependency>
            <groupId>com.h2database</groupId>
            <artifactId>h2</artifactId>
            <scope>runtime</scope>
        </dependency>`);

    // Add primary database driver if metadata defines a known SQL database type
    if (metadata.databaseType) {
      const dbDriver = getDatabaseDriverDependency(metadata.databaseType);
      if (dbDriver) {
        blocks.push(dbDriver);
      }
    }
  }

  if (deps.includes('validation')) {
    blocks.push(`        <!-- Validation -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-validation</artifactId>
        </dependency>`);
  }

  if (deps.includes('lombok')) {
    blocks.push(`        <!-- Lombok -->
        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <optional>true</optional>
        </dependency>`);
  }

  // Always include SpringDoc OpenAPI (Swagger) as requested
  blocks.push(`        <!-- SpringDoc OpenAPI (Swagger) -->
        <dependency>
            <groupId>org.springdoc</groupId>
            <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
            <version>2.7.0</version>
        </dependency>`);

  if (deps.includes('security') || metadata.authentication) {
    blocks.push(`        <!-- Spring Security -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-security</artifactId>
        </dependency>

        <!-- JWT Support (jjwt) -->
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-api</artifactId>
            <version>0.11.5</version>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-impl</artifactId>
            <version>0.11.5</version>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-jackson</artifactId>
            <version>0.11.5</version>
            <scope>runtime</scope>
        </dependency>`);
  }

  if (metadata.authentication && metadata.authenticationMethods?.googleAuth) {
    blocks.push(`        <!-- Google OAuth API Client -->
        <dependency>
            <groupId>com.google.api-client</groupId>
            <artifactId>google-api-client</artifactId>
            <version>2.2.0</version>
        </dependency>`);
  }

  if (metadata.fileStorage) {
    if (metadata.storageType === StorageType.AWS_S3) {
      blocks.push(`        <!-- AWS SDK for S3 -->
        <dependency>
            <groupId>software.amazon.awssdk</groupId>
            <artifactId>s3</artifactId>
            <version>2.20.109</version>
        </dependency>`);
    } else if (metadata.storageType === StorageType.GOOGLE_CLOUD) {
      blocks.push(`        <!-- Google Cloud Storage -->
        <dependency>
            <groupId>com.google.cloud</groupId>
            <artifactId>google-cloud-storage</artifactId>
            <version>2.26.1</version>
        </dependency>`);
    } else if (metadata.storageType === StorageType.AZURE_FILE_STORAGE) {
      blocks.push(`        <!-- Azure Blob Storage -->
        <dependency>
            <groupId>com.azure</groupId>
            <artifactId>azure-storage-blob</artifactId>
            <version>12.24.0</version>
        </dependency>`);
    }
  }

  return blocks.join('\n\n');
}

function getDatabaseDriverDependency(dbType: DatabaseType): string | null {
  switch (dbType) {
    case DatabaseType.POSTGRESQL:
      return `        <!-- PostgreSQL Driver -->
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>`;
    case DatabaseType.MYSQL:
      return `        <!-- MySQL Driver -->
        <dependency>
            <groupId>com.mysql</groupId>
            <artifactId>mysql-connector-j</artifactId>
            <scope>runtime</scope>
        </dependency>`;
    case DatabaseType.SQLITE:
      return `        <!-- SQLite Driver -->
        <dependency>
            <groupId>org.xerial</groupId>
            <artifactId>sqlite-jdbc</artifactId>
            <scope>runtime</scope>
        </dependency>`;
    default:
      return null;
  }
}
