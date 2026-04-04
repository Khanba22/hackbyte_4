// @/interfaces/ETLInterfaces.ts
import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { ModelPropertyType } from "@/interfaces";

export interface ETLInterfaceModel{
    model: ModelInterface;
    interface: string;
    dependencies: string[];
    dependenciesCount: number;
}

export interface ETLModel {
  model: ModelInterface;
  modelName: string;
  importModels: string[];
  importModelsCount: number;
  primaryKey: ETLField | null;
  foreignKeys: ETLForeignKey[];
  regularFields: ETLField[];
  relationFields: ETLRelation[];
  hasTimestamps: boolean;
  indexes: string[];
  enums: ETLEnum[];
}

export interface ETLField {
  originalName: string;
  fieldName: string;
  type: ModelPropertyType;
  prismaType: string;
  attributes: string[];
  required: boolean;
  isArray: boolean;
  default?: unknown;
  enum?: unknown[];
}

export interface ETLForeignKey {
  fieldName: string;
  prismaType: string;
  required: boolean;
  attributes: string[];
  relatedModel: string;
  relatedField: string;
  relationName?: string;
  isManuallyDefined: boolean;
}

export interface ETLRelation {
  fieldName: string;
  relatedModel: string;
  relationType: "ONE_TO_ONE" | "ONE_TO_MANY" | "MANY_TO_ONE" | "MANY_TO_MANY";
  isArray: boolean;
  required: boolean;
  isSelfReference: boolean;
  foreignKeyField?: string;
  relationName?: string;
  cascadeDelete: boolean;
  cascadeUpdate: boolean;
  needsJoinTable: boolean;
}

export interface ETLEnum {
  name: string;
  values: string[];
}

export interface ETLJoinTable {
  tableName: string;
  model1: string;
  model2: string;
  fk1Name: string;
  fk2Name: string;
  fk1Type: string;
  fk2Type: string;
}

export interface ETLBackRelation {
  fieldName: string;
  relatedModel: string;
  isArray: boolean;
  relationName?: string;
}
