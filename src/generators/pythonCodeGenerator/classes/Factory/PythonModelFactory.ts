import { CodeDataInterface } from "@/interfaces/codeGeneratorInterfaces/CodeDataInterface";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import CodeFactory from "./CodeFactory";
import {
  toSnakeCase,
} from "@/generators/pythonCodeGenerator/utils/normalise";
import {
  generateColumn,
  generateRelationship,
  generateBackRelationshipsForModel,
  generateImplicitForeignKeys,
} from "@/generators/pythonCodeGenerator/utils/sqlalchemyUtils";
import { ModelPropertyType } from "@/interfaces";

class PythonModelFactory extends CodeFactory {
  /**
   * Generates SQLAlchemy model files for each model, plus an __init__.py.
   */
  generateCode(): CodeDataInterface[] {
    const codeDataArr: CodeDataInterface[] = [];
    const modelNames: string[] = this.models.map(m => m.name);

    // 1. Generate the central __init__.py for the models package
    codeDataArr.push({
      fileName: "__init__.py",
      filePath: "src/models",
      code: this.generateModelsInit(modelNames),
    });

    // 2. Generate a Python model file for each model interface
    for (const model of this.models) {
      const snakeCaseName = toSnakeCase(model.name);
      codeDataArr.push({
        fileName: `${snakeCaseName}.py`,
        filePath: "src/models",
        code: this.generateSqlAlchemyModel(model, this.models),
      });
    }

    return codeDataArr;
  }

  /**
   * Generates the content for the __init__.py file in the models directory.
   * This file declares the SQLAlchemy Base and imports all model classes.
   */
  private generateModelsInit(modelNames: string[]): string {
    const imports = modelNames
      .map(name => {
        const snakeCaseName = toSnakeCase(name);
        // from .user import User
        return `from .${snakeCaseName} import ${name}`;
      })
      .join("\n");

    return `# This file makes the 'models' folder a Python package.
# It also defines the DeclarativeBase for all models to inherit from.

from sqlalchemy.orm import declarative_base

# All models will inherit from this Base class
Base = declarative_base()

# Import all models so that Base has them registered
# This is essential for Alembic migrations or creating all tables.
${imports}
`;
  }

  /**
   * Generates the full Python code for a single SQLAlchemy model class.
   */
  private generateSqlAlchemyModel(model: ModelInterface, allModels: ModelInterface[]): string {
    const modelName = model.name;
    const tableName = toSnakeCase(modelName);

    const { columns, foreignKeys, relationships, imports } = this.processProperties(model, allModels);

    const uniqueImports = [...new Set(imports)].join(", ");

    return `from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship

# Import the Base from the __init__.py file
from . import Base

class ${modelName}(Base):
    __tablename__ = "${tableName}"

    # --- Primary Key ---
    id = Column(Integer, primary_key=True, index=True)

    # --- ModelInterface Columns ---
${columns.map(c => `    ${c}`).join("\n")}

    # --- Foreign Keys ---
${foreignKeys.map(fk => `    ${fk}`).join("\n")}

    # --- Relationships ---
${relationships.map(r => `    ${r}`).join("\n")}
`;
  }

  /**
   * Processes all properties of a model to generate columns, FKs, and relationships.
   * This is the high-level orchestration that delegates to:
   *  - forward relation processing (local reference fields)
   *  - back relation processing  (relations implied by other models)
   */
  private processProperties(model: ModelInterface, allModels: ModelInterface[]) {
    const columns: string[] = [];
    const foreignKeys: string[] = [];
    const relationships: string[] = [];
    const imports: string[] = ["Column", "Integer", "ForeignKey", "relationship"];

    // 1. Handle local (forward) fields: columns, foreign keys, and direct relationships
    this.processForwardRelations(model, allModels, { columns, foreignKeys, relationships });

    // 2. Handle inverse (back) relations derived from other models
    this.processBackRelations(model, allModels, { columns, foreignKeys, relationships });

    return { columns, foreignKeys, relationships, imports };
  }

  /**
   * Processes forward relations: fields defined on the current model itself.
   * - Non-reference properties become regular Columns.
   * - Reference properties become a pair: ForeignKey column + relationship(...).
   */
  private processForwardRelations(
    model: ModelInterface,
    allModels: ModelInterface[],
    acc: { columns: string[]; foreignKeys: string[]; relationships: string[] }
  ): void {
    // Track relationship names to prevent duplicates
    const relationshipNames = new Set<string>();
    
    for (const prop of model.properties) {
      // Skip the primary key 'id' as we generate it manually
      if (prop.name.toLowerCase() === "id") continue;

      if (prop.type === ModelPropertyType.Reference) {
        const rel = generateRelationship(prop, model, allModels);
        if (rel.foreignKey) acc.foreignKeys.push(rel.foreignKey);
        if (rel.relationship) {
          // Extract relationship name (everything before " = relationship")
          const relNameMatch = rel.relationship.match(/^(\w+)\s*=/);
          const relName = relNameMatch ? relNameMatch[1] : null;
          
          // Only add if we haven't seen this relationship name before
          if (relName && !relationshipNames.has(relName)) {
            relationshipNames.add(relName);
            acc.relationships.push(rel.relationship);
          }
        }
      } else {
        const col = generateColumn(prop);
        if (col) acc.columns.push(col);
      }
    }
  }

  /**
   * Processes back relations: relationships inferred from other models that
   * reference the current model.
   *
   * For these back-relations we also include a foreign_keys argument of the form
   * "ModelInterface.Key" (e.g. "Trip.rider_id"), which is already produced by the
   * generateBackRelationshipsForModel helper.
   */
  /**
   * Processes back relations: relationships inferred from other models that
   * reference the current model.
   *
   * 1. Standard Back Relations: OtherModel.singularParam -> CurrentModel.
   *    We generate Only relationships (collections) on CurrentModel.
   *
   * 2. Implicit Foreign Keys (Inverse One-to-Many): OtherModel.arrayParam -> CurrentModel[].
   *    If CurrentModel doesn't explicitly link back, we MUST generate the FK and Relationship here.
   */
  private processBackRelations(
    model: ModelInterface,
    allModels: ModelInterface[],
    acc: { columns: string[]; foreignKeys: string[]; relationships: string[] }
  ): void {
    // 1. Standard Back Relations (Collections)
    // Track relationship names to prevent duplicates
    const relationshipNames = new Set<string>();
    // Extract names from existing relationships
    for (const rel of acc.relationships) {
      const relNameMatch = rel.match(/^(\w+)\s*=/);
      if (relNameMatch) {
        relationshipNames.add(relNameMatch[1]);
      }
    }
    
    const backRels: string[] = generateBackRelationshipsForModel(model, allModels);
    for (const br of backRels) {
      // Extract relationship name to check for duplicates
      const relNameMatch = br.match(/^(\w+)\s*=/);
      const relName = relNameMatch ? relNameMatch[1] : null;
      
      // Only add if we haven't seen this relationship name before
      if (relName && !relationshipNames.has(relName)) {
        relationshipNames.add(relName);
        acc.relationships.push(br);
      }
    }

    // 2. Implicit Foreign Keys
    // Import checking: We might need to handle imports if we add new FKs/Relations,
    // but the high-level processProperties already imports default SQLAlchemy types.
    const implicitData = generateImplicitForeignKeys(model, allModels);

    for (const fk of implicitData.foreignKeys) {
      if (!acc.foreignKeys.includes(fk)) acc.foreignKeys.push(fk);
    }

    for (const col of implicitData.columns) {
      // Technically FK columns are columns, but our factory separates them often.
      // However, the FK string usually defines the Column object fully.
      // Let's assume generateImplicitForeignKeys returns valid column definitions including ForeignKey.
      if (!acc.columns.includes(col)) acc.columns.push(col);
    }

    for (const rel of implicitData.relationships) {
      if (!acc.relationships.includes(rel)) acc.relationships.push(rel);
    }
  }
}

// Forward declaration if not imported yet (tool limitation correction)
// We need to ensure we import generateImplicitForeignKeys from utils/sqlalchemyUtils
// I will start a new block to update imports.


export default PythonModelFactory;
