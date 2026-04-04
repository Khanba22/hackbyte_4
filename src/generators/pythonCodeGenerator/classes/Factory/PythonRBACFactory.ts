import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import CodeFactory from "./CodeFactory";
import { rbacConfigTemplate } from "@/generators/pythonCodeGenerator/templates/rbacConfigTemplate";

class PythonRBACFactory extends CodeFactory {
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

    // Generate SQLAlchemy model for Role
    codeDataArr.push({
      fileName: "rbac_models_addition.py",
      filePath: "src/models",
      code: this.generateRoleSQLAlchemyModel(),
    });

    // Generate migration instructions
    codeDataArr.push({
      fileName: "rbac_migration_instructions.md",
      filePath: "src/models",
      code: this.generateMigrationInstructions(),
    });

    return codeDataArr;
  }

  /**
   * Generates SQLAlchemy model for Role
   */
  private generateRoleSQLAlchemyModel(): string {
    return `# RBAC Role Model
# Add this model to your models/__init__.py or create a new role.py file

from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from ..lib.db import Base

class Role(Base):
    __tablename__ = "roles"
    
    id = Column(Integer, primary_key=True, index=True)
    type = Column(String, unique=True, nullable=False, index=True)
    description = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationship
    users = relationship("User", back_populates="role")

# Add this to your User model:
# role_id = Column(Integer, ForeignKey("roles.id"), nullable=True)
# role = relationship("Role", back_populates="users")
`;
  }

  /**
   * Generates migration instructions
   */
  private generateMigrationInstructions(): string {
    return `# RBAC Migration Instructions

## Step 1: Add Role Model

Add the Role model to your SQLAlchemy models. See \`rbac_models_addition.py\` for the model definition.

## Step 2: Add role_id to User Model

In your User model, add:

\`\`\`python
role_id = Column(Integer, ForeignKey("roles.id"), nullable=True)
role = relationship("Role", back_populates="users")
\`\`\`

## Step 3: Run Migration

After updating the models, create and run a migration:

\`\`\`bash
alembic revision --autogenerate -m "add_rbac_role_model"
alembic upgrade head
\`\`\`

## Step 4: Seed Initial Roles

Create initial roles based on your RBAC configuration in \`rbac.json\`.

Example seed script:
\`\`\`python
from src.models import Role

roles = [
    Role(type='admin', description='Administrator role'),
    Role(type='user', description='Standard user role'),
    Role(type='guest', description='Guest user role'),
]

db.add_all(roles)
db.commit()
\`\`\`
`;
  }
}

export default PythonRBACFactory;
