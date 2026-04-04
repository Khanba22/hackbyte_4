import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { pythonMainTemplate } from "@/generators/pythonCodeGenerator/templates/indexTemplates/pythonMainTemplate";
import { pythonRequirementsTemplate } from "@/generators/pythonCodeGenerator/templates/indexTemplates/pythonRequirementsTemplate";
import { pythonEnvTemplate } from "@/generators/pythonCodeGenerator/templates/indexTemplates/envTemplate";
import { pythonDockerfileTemplate } from "@/generators/pythonCodeGenerator/templates/indexTemplates/dockerfileTemplate";
import { pythonReadmeTemplate } from "@/generators/pythonCodeGenerator/templates/indexTemplates/readmeTemplate";
import { pythonErrorHandlerTemplate } from "../../templates/utilsTemplates/errorHandlerTemplate";
import { loggerConfigTemplate } from "../../templates/utilsTemplates/loggerConfigTemplate";
import { logM } from '@/managers/LogManager';

class PythonIndexCodeFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    logM.log(`\n🔧 [PythonIndexCodeFactory] Generating root files...`);
    const files = [
      {
        fileName: "requirements.txt",
        code: this.generateRequirementsTxt(),
        filePath: "", // Root directory - use empty string instead of "/"
      },
      {
        fileName: "main.py",
        code: this.generateMainPy(),
        filePath: "", // Root directory - use empty string instead of "/"
      },
      {
        fileName: ".env",
        code: this.generateEnvFile(),
        filePath: "", // Root directory - use empty string instead of "/"
      },
      {
        fileName: "Dockerfile",
        code: this.generateDockerfile(),
        filePath: "", // Root directory - use empty string instead of "/"
      },
      {
        fileName: ".dockerignore",
        code: this.generateDockerignore(),
        filePath: "", // Root directory - use empty string instead of "/"
      },
      {
        fileName: "README.md",
        code: this.generateReadme(),
        filePath: "", // Root directory - use empty string instead of "/"
      },
      {
        fileName: "api_error_handler.py",
        code: pythonErrorHandlerTemplate,
        filePath: "src/utils",
      },
      {
        fileName: "logger_config.py",
        code: loggerConfigTemplate,
        filePath: "src/utils",
      },
    ];
    
    // Debug: Log generated files
    logM.log(`   ✅ Generated ${files.length} files from PythonIndexCodeFactory:`);
    files.forEach((file) => {
      const pathDisplay = file.filePath === '' ? '(root)' : file.filePath;
      logM.log(`      - ${pathDisplay}/${file.fileName}`);
    });
    
    return files;
  }

  /**
   * Generates the requirements.txt file content.
   */
  private generateRequirementsTxt(): string {
    return pythonRequirementsTemplate(this.metaData);
  }

  /**
   * Generates the main.py file content.
   */
  private generateMainPy(): string {
    return pythonMainTemplate(this.models, this.metaData);
  }

  /**
   * Generates the .env file content.
   */
  private generateEnvFile(): string {
    return pythonEnvTemplate(this.metaData);
  }

  /**
   * Generates the Dockerfile content.
   */
  private generateDockerfile(): string {
    return pythonDockerfileTemplate(this.metaData);
  }

  /**
   * Generates README.md content.
   */
  private generateReadme(): string {
    return pythonReadmeTemplate();
  }

  /**
   * Generates the .dockerignore file content.
   */
  private generateDockerignore(): string {
    return `# Python
__pycache__
*.py[cod]
*$py.class
*.so
.Python
*.egg-info
dist
build
*.egg

# Virtual environments
venv
env
ENV
.venv

# Environment variables
.env
.env.local
.env.*.local

# IDE
.vscode
.idea
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Logs
logs
*.log

# Testing
.pytest_cache
.coverage
htmlcov
.tox

# Temporary files
tmp
temp
*.tmp

# Database
*.db
*.sqlite
*.sqlite3

# Docker
Dockerfile*
docker-compose*.yml
.dockerignore

# Git
.git
.gitignore
README.md

# Documentation
docs/_build
`;
  }
}

export default PythonIndexCodeFactory;
