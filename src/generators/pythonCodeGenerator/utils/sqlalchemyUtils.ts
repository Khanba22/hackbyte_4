import { ModelPropertyInterface, ModelPropertyType } from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { toSnakeCase } from "./normalise";
import pluralize from "pluralize";

/**
 * Maps a property from the generic ModelInterface interface to an SQLAlchemy Column type.
 */
export const mapToSqlAlchemyType = (property: ModelPropertyInterface): string => {
  switch (property.type) {
    case ModelPropertyType.String:
      return `String(${property.maxLength || 255})`;
    case ModelPropertyType.Integer:
      return "Integer";
    case ModelPropertyType.Float:
      return "Float";
    case ModelPropertyType.Boolean:
      return "Boolean";
    case ModelPropertyType.Date:
      return "DateTime";
    case ModelPropertyType.File:
      return `String(512)`;
    default:
      return "String";
  }
};

/**
 * Generates the full Python code for an SQLAlchemy Column definition.
 */
export const generateColumn = (property: ModelPropertyInterface): string => {
  if (property.type === ModelPropertyType.Reference) {
    return "";
  }

  const sqlalchemyType = mapToSqlAlchemyType(property);
  const constraints: string[] = [];

  if (!property.required) {
    constraints.push("nullable=True");
  } else {
    constraints.push("nullable=False");
  }

  if (property.unique) {
    constraints.push("unique=True");
  }

  if (property.default !== undefined) {
    if (typeof property.default === "string") {
      constraints.push(`default="${property.default}"`);
    } else if (property.type == ModelPropertyType.Boolean) {
      constraints.push(`default=${property.default ? "True" : "False"}`);
    } else {
      constraints.push(`default=${property.default}`);
    }
  }

  // Use original property name (no snake_case conversion)
  return `${property.name} = Column(${sqlalchemyType}, ${constraints.join(", ")})`;
};

/**
 * ============================================================================
 * ALGORITHMIC RELATIONSHIP NAMING CONVENTION
 * ============================================================================
 * 
 * Core Principles:
 * - Column names remain unchanged (e.g., tenantId stays tenantId)
 * - Relationship names are algorithmically derivable from model structure
 * - Back-relations are unique and descriptive
 * - Handles multiple references to the same table
 * - Handles one model having back-relations in multiple models
 * 
 * NAMING RULES:
 * 
 * 1. FK Column (forward relationship): `{propertyName}`
 *    - Example: tenantId, managerId, tableId
 *    - Matches the property name exactly (no transformation)
 * 
 * 2. FK Column (implicit back relationship): `{propertyName}_{modelName}_fk`
 *    - Example: manager_employee_fk, representative_employee_fk
 *    - Used when creating implicit FK columns for back relations
 *    - Prevents duplicate key errors when multiple properties from same model reference same target
 * 
 * 3. Forward Relationship (ORM accessor): `{fieldNameWithoutId}_rel`
 *    - Pattern: Remove "Id" or "id" suffix, convert to camelCase, add `_rel`
 *    - Example: tenantId → tenant_rel, tableId → table_rel, menuItemId → menu_item_rel
 *    - Uses _rel suffix to avoid collision with FK column name
 * 
 * 4. Back Relationship (single reference): `{sourceModelPlural}_rel`
 *    - Example: Table.tenantId → Tenant.tables_rel, Staff.tenantId → Tenant.staff_rel
 *    - Uses pluralized source model name
 * 
 * 5. Back Relationship (multiple references): `{role}_{sourceModelPlural}_rel`
 *    - Example: Employee.managerId + Employee.hrId → User.manager_employees_rel, User.hr_employees_rel
 *    - Uses role extracted from field name + pluralized source model name
 * 
 * 6. Self-referential: `parent_{modelNameLower}_rel` and `children_{modelNamePlural}_rel`
 *    - Example: Comment.parentCommentId → Comment.parent_comment_rel and Comment.children_comments_rel
 * 
 * EDGE CASES HANDLED:
 * 
 * A) Multiple FKs from ONE model to SAME target (Employee.managerId + Employee.hrId → User):
 *    - User gets: manager_employees_rel, hr_employees_rel (role-based naming)
 * 
 * B) Self-referential (Comment.parentCommentId → Comment):
 *    - Uses parent_comment_rel and children_comments_rel with remote_side
 * 
 * C) Multiple models with SAME property name referencing same target:
 *    - Uses role-based naming when multiple references exist
 * ============================================================================
 */

/**
 * Simple pluralization function
 * Handles common English pluralization rules
 */


/**
 * Extracts role from field name by removing "Id" or "id" suffix
 * Example: "managerId" -> "manager", "tenantId" -> "tenant"
 */
const extractRoleFromFieldName = (fieldName: string): string => {
  const lower = fieldName.toLowerCase();
  if (lower.endsWith('id')) {
    return fieldName.slice(0, -2);
  }
  return fieldName;
};

/**
 * Generates forward relationship name from field name
 * Pattern: {fieldNameWithoutId}_rel
 * Example: tenantId → tenant_rel, tableId → table_rel
 */
const getForwardRelationshipName = (fieldName: string): string => {
  // Remove "Id" or "id" suffix
  let base = extractRoleFromFieldName(fieldName);
  
  // Use original format (no snake_case conversion)
  // Convert first letter to lowercase if needed
  if (base && base[0] && base[0] === base[0].toUpperCase()) {
    base = base[0].toLowerCase() + base.slice(1);
  }
  
  return `${base}_rel`;
};

/**
 * Collects all references to a target model across all models.
 * Used to detect naming collisions.
 */
const collectReferencesToModel = (
  targetModelName: string,
  allModels: ModelInterface[]
): Array<{ sourceModel: ModelInterface; prop: ModelPropertyInterface; propSnake: string }> => {
  const refs: Array<{ sourceModel: ModelInterface; prop: ModelPropertyInterface; propSnake: string }> = [];

  for (const model of allModels) {
    for (const prop of model.properties) {
      if (prop.type === ModelPropertyType.Reference &&
        prop.reference === targetModelName &&
        !prop.isArray) {
        refs.push({
          sourceModel: model,
          prop,
          propSnake: prop.name // Use original property name (no conversion)
        });
      }
    }
  }

  return refs;
};

/**
 * Generates the back-relationship attribute name.
 * Uses algorithmic naming: {role}_{sourceModelPlural}_rel for multiple refs,
 * or {sourceModelPlural}_rel for single ref.
 */
const getBackRelationshipName = (
  sourceModelName: string,
  fieldName: string,
  allRefsToTarget: Array<{ sourceModel: ModelInterface; prop: ModelPropertyInterface; propSnake: string }>
): string => {
  const sourceModelSnake = toSnakeCase(sourceModelName);
  const sourceModelPlural = pluralize(sourceModelSnake);
  
  // Check if multiple models reference the same target
  if (allRefsToTarget.length > 1) {
    // Multiple references exist - use role-based naming
    // Use original format (no snake_case conversion)
    let role = extractRoleFromFieldName(fieldName);
    // Convert first letter to lowercase if needed
    if (role && role[0] && role[0] === role[0].toUpperCase()) {
      role = role[0].toLowerCase() + role.slice(1);
    }
    return `${role}_${sourceModelPlural}_rel`;
  }
  
  // Single reference - use simple plural
  return `${sourceModelPlural}_rel`;
};

/**
 * Generates the relationship and foreign key for a reference property.
 * This handles forward relationships (where the FK is on the current model).
 */
export const generateRelationship = (
  property: ModelPropertyInterface,
  sourceModel: ModelInterface,
  allModels: ModelInterface[]
): { foreignKey: string; relationship: string } => {
  if (property.type !== ModelPropertyType.Reference || !property.reference) {
    return { foreignKey: "", relationship: "" };
  }

  const targetModelName = property.reference;
  const sourceModelSnake = toSnakeCase(sourceModel.name); // Keep for model name (may have spaces)
  const propertySnake = property.name; // Use original property name (no conversion)
  const fkColumnName = `${propertySnake}`;
  
  // Generate forward relationship name using new algorithm
  const forwardRelName = getForwardRelationshipName(property.name);

  // Collect all refs to the target to determine back relationship name
  const allRefsToTarget = collectReferencesToModel(targetModelName, allModels);

  // Determine back_populates name using new algorithm
  const backPopulatesName = getBackRelationshipName(sourceModel.name, property.name, allRefsToTarget);

  let foreignKey = "";
  let relationship = "";

  // Handle array relationship (One-to-Many from current model's perspective)
  if (property.isArray) {
    const relName = forwardRelName;

    const targetModel = allModels.find(m => m.name === targetModelName);
    const explicitRefExists = targetModel?.properties.some(
      p => p.type === ModelPropertyType.Reference && p.reference === sourceModel.name && !p.isArray
    );

    if (!explicitRefExists) {
      // Implicit case: back_populates points to the implicit relationship on child
      // FK column on target model follows property_model_fk format to avoid duplicates
      const sourceModelPlural = pluralize(sourceModelSnake);
      const implicitBackPops = `${sourceModelPlural}_rel`;
      const fkColName = `${propertySnake}_${sourceModelSnake}_fk`;
      relationship = `${relName} = relationship("${targetModelName}", back_populates="${implicitBackPops}", foreign_keys="[${targetModelName}.${fkColName}]")`;
    } else {
      // Explicit case: find the target's property and use its forward relationship name
      const targetRefProp = targetModel?.properties.find(
        p => p.type === ModelPropertyType.Reference && p.reference === sourceModel.name && !p.isArray
      );
      if (targetRefProp) {
        const targetPropSnake = targetRefProp.name; // Use original property name (no conversion)
        const fkColName = `${targetPropSnake}`;
        const targetForwardRelName = getForwardRelationshipName(targetRefProp.name);
        relationship = `${relName} = relationship("${targetModelName}", back_populates="${targetForwardRelName}", foreign_keys="[${targetModelName}.${fkColName}]")`;
      } else {
        relationship = `${relName} = relationship("${targetModelName}")`;
      }
    }

    return { foreignKey, relationship };
  }

  // Handle single reference (Many-to-One)
  const targetTable = toSnakeCase(targetModelName);
  const nullableFlag = property.required ? "False" : "True";
  const isSelfRef = targetModelName === sourceModel.name;

  foreignKey = `${fkColumnName} = Column(Integer, ForeignKey("${targetTable}.id"), nullable=${nullableFlag})`;
  
  // For self-referential relationships, check if there are multiple self-refs
  if (isSelfRef) {
    // Check if there are multiple self-referential properties
    const selfRefs = sourceModel.properties.filter(
      p => p.type === ModelPropertyType.Reference && p.reference === sourceModel.name && !p.isArray
    );
    
    if (selfRefs.length > 1) {
      // Multiple self-refs: use field-specific naming (e.g., blocker_rel, blocked_rel)
      const backRelName = getBackRelationshipName(sourceModel.name, property.name, allRefsToTarget);
      relationship = `${forwardRelName} = relationship("${targetModelName}", foreign_keys=[${fkColumnName}], back_populates="${backRelName}")`;
    } else {
      // Single self-ref: use parent/children naming pattern
      const modelNameLower = toSnakeCase(sourceModel.name);
      const modelNamePlural = pluralize(modelNameLower);
      const parentRelName = `parent_${modelNameLower}_rel`;
      const childrenRelName = `children_${modelNamePlural}_rel`;
      const tableName = toSnakeCase(sourceModel.name);
      
      relationship = `${parentRelName} = relationship("${targetModelName}", foreign_keys=[${fkColumnName}], back_populates="${childrenRelName}", remote_side=lambda: [Base.metadata.tables["${tableName}"].c["id"]])`;
    }
  } else {
    relationship = `${forwardRelName} = relationship("${targetModelName}", foreign_keys=[${fkColumnName}], back_populates="${backPopulatesName}")`;
  }

  return { foreignKey, relationship };
};

/**
 * Generates inverse/back-populated relationship definitions for a given model.
 * 
 * COLLISION HANDLING: When multiple models have properties with the same name
 * pointing to this model, we disambiguate by including the source model name.
 */
export const generateBackRelationshipsForModel = (
  currentModel: ModelInterface,
  allModels: ModelInterface[]
): string[] => {
  const currentModelName = currentModel.name;
  const backRelationships: string[] = [];
  const relationshipNames = new Set<string>(); // Track relationship names to prevent duplicates

  // Collect ALL references to this model to detect collisions
  const allRefsToThis = collectReferencesToModel(currentModelName, allModels);

  // Group by property name to find collisions
  const refsByPropName = new Map<string, typeof allRefsToThis>();
  for (const ref of allRefsToThis) {
    const existing = refsByPropName.get(ref.propSnake) || [];
    existing.push(ref);
    refsByPropName.set(ref.propSnake, existing);
  }

  // Generate back relationships for each reference
  for (const ref of allRefsToThis) {
    const otherModelName = ref.sourceModel.name;
    const otherTableSnake = toSnakeCase(otherModelName);
    const isSelfRef = otherModelName === currentModelName;
    const fieldName = ref.prop.name;

    // Get forward relationship name from source model
    const forwardRelName = getForwardRelationshipName(fieldName);

    // Generate back relationship name using new algorithm
    const attrName = getBackRelationshipName(otherModelName, fieldName, allRefsToThis);

    // For self-referential relationships, check if there are multiple self-refs
    if (isSelfRef) {
      // Check if there are multiple self-referential properties
      const selfRefs = currentModel.properties.filter(
        p => p.type === ModelPropertyType.Reference && p.reference === currentModelName && !p.isArray
      );
      
      if (selfRefs.length > 1) {
        // Multiple self-refs: use field-specific naming
        // The back relationship should match the forward relationship name
        const fkColumnName = fieldName; // Use original property name (no conversion)
        const parts: string[] = [
          `"${otherModelName}"`,
          `foreign_keys=lambda: [Base.metadata.tables["${otherTableSnake}"].c["${fkColumnName}"]]`,
          `back_populates="${forwardRelName}"`
        ];
        
        parts.push(`cascade="all, delete-orphan"`);
        
        const relationship = `${attrName} = relationship(${parts.join(", ")})`;
        // Only add if we haven't seen this relationship name before
        if (!relationshipNames.has(attrName)) {
          relationshipNames.add(attrName);
          backRelationships.push(relationship);
        }
      } else {
        // Single self-ref: use parent/children naming pattern
        const modelNameLower = toSnakeCase(currentModelName);
        const modelNamePlural = pluralize(modelNameLower);
        const parentRelName = `parent_${modelNameLower}_rel`;
        const childrenRelName = `children_${modelNamePlural}_rel`;
        
        // The children relationship is the ONETOMANY reverse side
        // It should NOT have foreign_keys or remote_side - SQLAlchemy will infer it's the reverse
        const parts: string[] = [
          `"${otherModelName}"`,
          `back_populates="${parentRelName}"`
        ];
        
        const relationship = `${childrenRelName} = relationship(${parts.join(", ")})`;
        // Only add if we haven't seen this relationship name before
        if (!relationshipNames.has(childrenRelName)) {
          relationshipNames.add(childrenRelName);
          backRelationships.push(relationship);
        }
      }
    } else {
      const fkColumnName = fieldName; // Use original property name (no conversion)

      const parts: string[] = [
        `"${otherModelName}"`,
        `foreign_keys=lambda: [Base.metadata.tables["${otherTableSnake}"].c["${fkColumnName}"]]`,
        `back_populates="${forwardRelName}"`
      ];

      parts.push(`cascade="all, delete-orphan"`);

      const relationship = `${attrName} = relationship(${parts.join(", ")})`;
      // Only add if we haven't seen this relationship name before
      if (!relationshipNames.has(attrName)) {
        relationshipNames.add(attrName);
        backRelationships.push(relationship);
      }
    }
  }

  return backRelationships;
};

/**
 * Generates implicit Foreign Keys and Relationships for models that are referenced 
 * by a One-to-Many array but do not have an explicit back-reference.
 */
export const generateImplicitForeignKeys = (
  currentModel: ModelInterface,
  allModels: ModelInterface[]
): { columns: string[]; foreignKeys: string[]; relationships: string[] } => {
  const columns: string[] = [];
  const foreignKeys: string[] = [];
  const relationships: string[] = [];

  const currentModelName = currentModel.name;

  for (const parentModel of allModels) {
    if (parentModel.name === currentModelName) continue;

    const arrayRefsToCurrent = parentModel.properties.filter(
      p => p.type === ModelPropertyType.Reference &&
        p.reference === currentModelName &&
        p.isArray
    );

    for (const parentProp of arrayRefsToCurrent) {
      const hasExplicitRef = currentModel.properties.some(
        p => p.type === ModelPropertyType.Reference && p.reference === parentModel.name
      );

      if (!hasExplicitRef) {
        const parentTable = toSnakeCase(parentModel.name);
        const parentSnake = toSnakeCase(parentModel.name);
        const propSnake = parentProp.name; // Use original property name (no conversion)

        const fkColName = `${propSnake}_${parentSnake}_fk`;
        columns.push(`${fkColName} = Column(Integer, ForeignKey("${parentTable}.id"), nullable=True)`);

        // Use new naming convention: parent model plural for relationship name
        const parentModelPlural = pluralize(parentSnake);
        const relName = `${parentModelPlural}_rel`;
        
        // Back_populates should point to the forward relationship on parent model
        const parentForwardRelName = getForwardRelationshipName(parentProp.name);
        relationships.push(`${relName} = relationship("${parentModel.name}", back_populates="${parentForwardRelName}", foreign_keys=[${fkColName}])`);
      }
    }
  }

  return { columns, foreignKeys, relationships };
};
