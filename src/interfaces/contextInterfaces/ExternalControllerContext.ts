import { ModelPropertyType } from "../entities/entity_blueprints/ModelPropertyInterface";
import { ModelInterface } from "../entities/entity_blueprints/ModelInterface";
import { ModelPropertyInterface } from "../entities/entity_blueprints/ModelPropertyInterface";

// ==================== ENUMS ====================
export enum ExternalControllerQueryType {
    AddModel = "AddModel",
    RemoveModel = "RemoveModel",
    AddProperty = "AddProperty",
    RemoveProperty = "RemoveProperty",
    EditProperty = "EditProperty",
    UpdateProperty = "UpdateProperty",
    GetModel = "GetModel",
    GetProperty = "GetProperty",
    ListModels = "ListModels",
    ListProperties = "ListProperties",
    BulkAddModels = "BulkAddModels",
}

export enum PropertyFieldType {
    Name = "name",
    Type = "type",
    Required = "required",
    IsArray = "isArray",
    Reference = "reference",
    Unique = "unique",
    Enum = "enum",
    Default = "default",
    Index = "index",
    Min = "min",
    Max = "max",
    Match = "match",
    MinLength = "minLength",
    MaxLength = "maxLength",
}

export enum QueryResultStatus {
    Success = "Success",
    Error = "Error",
    NotFound = "NotFound",
    ValidationError = "ValidationError",
}

// ==================== INTERFACES ====================
export interface ExternalControllerContext {
    executeQuery: (query: ExternalControllerQuery) => Promise<QueryResult>;
    executeBatchQueries: (queries: ExternalControllerQuery[]) => Promise<QueryResult[]>;
}

export interface ExternalControllerQuery {
    queryType: ExternalControllerQueryType;
    modelName?: string;
    propertyName?: string;
    propertyType?: ModelPropertyType;
    reference?: string;
    field?: PropertyFieldType;
    value?: string | boolean | number | unknown[] | ModelPropertyInterface[] | ModelPropertyInterface;
    models?: ModelInterface[];
    position?: { x: number; y: number };
    options?: {
        createEdge?: boolean;
        validateReference?: boolean;
        allowDuplicate?: boolean;
        stopOnError?: boolean;
    };
}

export interface QueryResult {
    status: QueryResultStatus;
    message: string;
    data?: ModelInterface | ModelPropertyInterface | ModelInterface[] | ModelPropertyInterface[] | string | string[] | boolean | number;
    error?: string;
    queryId?: string;
}

export interface ModelQueryResult extends QueryResult {
    data?: ModelInterface;
}

export interface PropertyQueryResult extends QueryResult {
    data?: ModelPropertyInterface;
}

export interface ModelsQueryResult extends QueryResult {
    data?: ModelInterface[];
}

export interface PropertiesQueryResult extends QueryResult {
    data?: ModelPropertyInterface[];
}

// ==================== QUERY BUILDERS ====================
export interface QueryBuilder {
    addModel(modelName: string, position?: { x: number; y: number }): ExternalControllerQuery;
    removeModel(modelName: string): ExternalControllerQuery;
    addModelProperty(modelName: string, propertyName: string, propertyType: ModelPropertyType, reference?: string, options?: ExternalControllerQuery['options']): ExternalControllerQuery;
    removeModelProperty(modelName: string, propertyName: string): ExternalControllerQuery;
    editProperty(modelName: string, propertyName: string, field: PropertyFieldType, value: ExternalControllerQuery['value']): ExternalControllerQuery;
    updateProperty(modelName: string, propertyName: string, property: ModelPropertyInterface): ExternalControllerQuery;
    getModel(modelName: string): ExternalControllerQuery;
    getProperty(modelName: string, propertyName: string): ExternalControllerQuery;
    listModels(): ExternalControllerQuery;
    listProperties(modelName: string): ExternalControllerQuery;
    bulkAddModels(models: ModelInterface[]): ExternalControllerQuery;
}