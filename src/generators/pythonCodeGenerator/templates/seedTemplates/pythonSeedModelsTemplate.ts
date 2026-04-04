/**
 * Python Seed Models Template
 * Generates SQLAlchemy model definitions for the seeding system
 */

import { toSnakeCase, toPascalCase } from '../../utils/normalise';

export interface PythonSeedModelsTemplateOptions {
  models: Array<{
    name: string;
    tableName: string;
    properties: Array<{
      name: string;
      type: string;
      required: boolean;
      isArray?: boolean;
      reference?: string;
      enumValues?: unknown[];
      defaultValue?: unknown;
      min?: number;
      max?: number;
      minLength?: number;
      maxLength?: number;
      unique?: boolean;
      generator?: string;
    }>;
    dependencies: Array<{
      property: string;
      model: string;
      required: boolean;
      isArray: boolean;
    }>;
  }>;
  enumDefinitions: Array<{
    name: string;
    values: string[];
  }>;
}

export function pythonSeedModelsTemplate(options: PythonSeedModelsTemplateOptions): string {
  const { models, enumDefinitions } = options;

  // Generate enum classes
  const enumClasses = enumDefinitions.map(enumDef => {
    const values = enumDef.values.map(v => `    ${v.toUpperCase().replace(/[^A-Z0-9_]/g, '_')} = "${v}"`).join('\n');
    return `class ${enumDef.name}(enum.Enum):
${values}`;
  }).join('\n\n');

  // Build a map of which models reference which other models (for back_populates)
  const backPopulatesMap = buildBackPopulatesMap(models);

  // Generate model classes
  const modelClasses = models.map(model => {
    // Generate primary key first
    const pkColumn = `id = Column(Integer, primary_key=True, index=True)`;
    
    // Generate other columns (excluding id)
    const otherColumns = model.properties
      .filter(prop => prop.name !== 'id')
      .map(prop => generateColumnDefinition(prop, model.name, models))
      .join('\n    ');

    const columns = pkColumn + (otherColumns ? '\n    ' + otherColumns : '');

    // Generate relationships with proper back_populates (using string foreign_keys)
    const relationships = model.dependencies.map(dep => {
      const relName = toSnakeCase(dep.property.replace(/_id$/i, '').replace(/Id$/i, ''));
      const backPopulateName = getBackPopulateName(model.name, dep.property, dep.model);
      const fkColumn = toSnakeCase(dep.property);
      return `${relName}_relation = relationship("${dep.model}", foreign_keys="${model.name}.${fkColumn}", back_populates="${backPopulateName}")`;
    }).join('\n    ');

    // Generate reverse relationships (for models that are referenced by this model)
    const reverseRelationships = generateReverseRelationships(model, models, backPopulatesMap);

    const allRelationships = [relationships, reverseRelationships].filter(r => r).join('\n    ');

    return `class ${model.name}(Base):
    """${model.name} model for database seeding"""
    __tablename__ = '${model.tableName}'
    
    ${columns}${allRelationships ? '\n    \n    # Relationships\n    ' + allRelationships : ''}`;
  }).join('\n\n\n');

  return `"""
SQLAlchemy Models for Database Seeding
======================================
Auto-generated model definitions for the seeding system
"""

import enum
from datetime import datetime
from typing import Optional, List
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, 
    ForeignKey, Enum, Text, JSON
)
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship

Base = declarative_base()


# =============================================================
# Enum Definitions
# =============================================================

${enumClasses || '# No enums defined'}


# =============================================================
# Model Definitions
# =============================================================

${modelClasses}


# =============================================================
# Model Registry
# =============================================================

MODEL_MAP = {
${models.map(m => `    '${m.name}': ${m.name},`).join('\n')}
}

def get_model_class(model_name: str):
    """Get SQLAlchemy model class by name"""
    return MODEL_MAP.get(model_name)

def get_all_models():
    """Get list of all model classes"""
    return list(MODEL_MAP.values())
`;
}

/**
 * Build a map of back_populates relationships
 */
function buildBackPopulatesMap(
  models: PythonSeedModelsTemplateOptions['models']
): Map<string, Array<{ fromModel: string; property: string; toModel: string }>> {
  const map = new Map<string, Array<{ fromModel: string; property: string; toModel: string }>>();

  for (const model of models) {
    for (const dep of model.dependencies) {
      const key = dep.model;
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key)!.push({
        fromModel: model.name,
        property: dep.property,
        toModel: dep.model,
      });
    }
  }

  return map;
}

/**
 * Get the back_populates name for a relationship
 */
function getBackPopulateName(fromModel: string, property: string, toModel: string): string {
  const propSnake = toSnakeCase(property.replace(/_id$/i, '').replace(/Id$/i, ''));
  return `${toSnakeCase(fromModel)}_${propSnake}_relation`;
}

/**
 * Generate reverse relationships for a model (relationships pointing TO this model)
 */
function generateReverseRelationships(
  model: PythonSeedModelsTemplateOptions['models'][0],
  allModels: PythonSeedModelsTemplateOptions['models'],
  backPopulatesMap: Map<string, Array<{ fromModel: string; property: string; toModel: string }>>
): string {
  const refs = backPopulatesMap.get(model.name) || [];
  
  return refs.map(ref => {
    const backPopulateName = getBackPopulateName(ref.fromModel, ref.property, ref.toModel);
    const propSnake = toSnakeCase(ref.property.replace(/_id$/i, '').replace(/Id$/i, ''));
    const relName = `${toSnakeCase(ref.fromModel)}_${propSnake}_relation`;
    const fkColumn = toSnakeCase(ref.property);
    return `${relName} = relationship("${ref.fromModel}", foreign_keys="${ref.fromModel}.${fkColumn}", back_populates="${propSnake}_relation", cascade="all, delete-orphan")`;
  }).join('\n    ');
}

/**
 * Generate SQLAlchemy column definition
 */
function generateColumnDefinition(
  prop: PythonSeedModelsTemplateOptions['models'][0]['properties'][0],
  modelName: string,
  allModels: PythonSeedModelsTemplateOptions['models']
): string {
  // Use original property name (no conversion)
  const name = prop.name;
  let columnType: string;
  let columnArgs: string[] = [];
  
  // Handle primary key (should not reach here as we filter out 'id')
  if (prop.name === 'id') {
    return `id = Column(Integer, primary_key=True, index=True)`;
  }

  switch (prop.type) {
    case 'String':
      if (prop.enumValues && prop.enumValues.length > 0) {
        const enumName = `${modelName}${toPascalCase(prop.name)}Enum`;
        columnType = `Enum(${enumName})`;
      } else if (prop.maxLength && prop.maxLength > 500) {
        columnType = 'Text';
      } else {
        columnType = `String(${prop.maxLength || 255})`;
      }
      break;

    case 'Number':
      if (prop.min !== undefined || prop.max !== undefined) {
        // Check if it looks like a decimal number
        columnType = 'Float';
      } else {
        columnType = 'Integer';
      }
      break;

    case 'Boolean':
      columnType = 'Boolean';
      break;

    case 'Date':
      columnType = 'DateTime';
      break;

    case 'File':
      columnType = 'String(500)';
      break;

    case 'Reference':
      if (prop.reference) {
        const refModel = allModels.find(m => m.name === prop.reference);
        const refTable = refModel ? refModel.tableName : toSnakeCase(prop.reference!);
        // Foreign keys should be Integer to match Integer primary keys
        columnType = 'Integer';
        columnArgs.push(`ForeignKey('${refTable}.id', ondelete='CASCADE')`);
      } else {
        columnType = 'Integer';
      }
      break;

    default:
      columnType = 'String(255)';
  }

  // Add nullable
  if (!prop.required) {
    columnArgs.push('nullable=True');
  } else {
    columnArgs.push('nullable=False');
  }

  // Add unique constraint (but NOT for foreign keys - they are typically many-to-one)
  // Foreign keys with unique=True would create one-to-one relationships which is rare
  if (prop.unique && prop.type !== 'Reference') {
    columnArgs.push('unique=True');
  }

  // Add index for foreign keys
  if (prop.type === 'Reference') {
    columnArgs.push('index=True');
  }

  // Add default value
  if (prop.defaultValue !== undefined) {
    if (typeof prop.defaultValue === 'string') {
      columnArgs.push(`default="${prop.defaultValue}"`);
    } else if (typeof prop.defaultValue === 'boolean') {
      columnArgs.push(`default=${prop.defaultValue ? 'True' : 'False'}`);
    } else {
      columnArgs.push(`default=${prop.defaultValue}`);
    }
  }

  const argsStr = columnArgs.length > 0 ? `, ${columnArgs.join(', ')}` : '';
  return `${name} = Column(${columnType}${argsStr})`;
}

