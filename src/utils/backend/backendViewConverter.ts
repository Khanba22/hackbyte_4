import { ModelInterface } from "@/interfaces/entities/entity_blueprints/ModelInterface";
import { ModelPropertyInterface, ModelPropertyType } from "@/interfaces/entities/entity_blueprints/ModelPropertyInterface";
import { MetaDataInterface, DatabaseType } from "@/interfaces"; // Assuming DatabaseType and MetaDataInterface are exported from index
import {
  BackendFunction,
  BackendModel,
  BackendViewData,
} from "@/data/backendViewData";

// --- Helper Types for Conversion ---

interface DefaultFunctionTemplate {
  method: string;
  name: string;
  description: string;
  steps: string[];
}

// --- Schema String Generation (Todo #7) ---

/**
 * Converts a ModelPropertyInterface object into a descriptive string format for the schema view.
 * Mimics the format seen in static data: "Type (modifiers)"
 */
const propertyToSchemaString = (prop: ModelPropertyInterface): string => {
  let schemaString: string = prop.type; // prop.type is ModelPropertyType (enum)

  const modifiers: string[] = [];

  if (prop.required) {
    modifiers.push("required");
  }

  if (prop.type === ModelPropertyType.String) {
    if (prop.maxLength) {
      modifiers.push(`max ${prop.maxLength}`);
    }
    if (prop.minLength) {
      modifiers.push(`min ${prop.minLength}`);
    }
    if (prop.unique) {
      modifiers.push("unique");
    }
  }
  
  if (prop.enum && prop.enum.length > 0) {
    modifiers.push(`enum: ${prop.enum.map(String).join(", ")}`);
  }
  
  if (prop.reference) {
    modifiers.push(`Reference (${prop.reference})`);
  }

  if (prop.isArray) {
    schemaString += "[]";
  }

  if (modifiers.length > 0) {
    schemaString += ` (${modifiers.join(", ")})`;
  }

  if (prop.default !== undefined) {
    schemaString += ` = ${String(prop.default)}`;
  }

  return schemaString;
};

// --- Default Function Generation (Todo #8) ---

const generateDefaultFunctions = (modelName: string): BackendFunction[] => {
  const pascalName = modelName.charAt(0).toUpperCase() + modelName.slice(1);
  const idPrefix = modelName.toLowerCase();

  // Simple CRUD functions based on convention
  return [
    {
      id: `${idPrefix}-post`,
      method: "POST",
      name: `Create ${pascalName}`,
      description: `Creates a new ${modelName} record with validation`,
      steps: [
        "Validate request body against schema",
        "Perform necessary data transformations",
        "Create record in database",
        "Return created data",
      ],
    },
    {
      id: `${idPrefix}-get-all`,
      method: "GET",
      name: `Get All ${pascalName}s`,
      description: `Retrieves all ${modelName} records with optional filtering and pagination`,
      steps: [
        "Apply authentication middleware",
        "Parse query parameters",
        "Query database with filters",
        "Return paginated results",
      ],
    },
    {
      id: `${idPrefix}-get-id`,
      method: "GET",
      name: `Get ${pascalName} by ID`,
      description: `Retrieves a specific ${modelName} by its ID`,
      steps: [
        "Validate ID parameter",
        "Query database for record",
        "Return record data or 404",
      ],
    },
    {
      id: `${idPrefix}-put`,
      method: "PUT",
      name: `Update ${pascalName} (Full)`,
      description: `Fully updates a ${modelName} record`,
      steps: [
        "Validate record ID exists",
        "Validate request body against schema",
        "Update all fields in database",
        "Return updated record data",
      ],
    },
    {
      id: `${idPrefix}-patch`,
      method: "PATCH",
      name: `Partial Update ${pascalName}`,
      description: `Partially updates ${modelName} fields`,
      steps: [
        "Validate record ID exists",
        "Update specified fields",
        "Return updated record data",
      ],
    },
    {
      id: `${idPrefix}-delete`,
      method: "DELETE",
      name: `Delete ${pascalName}`,
      description: `Deletes a ${modelName} record`,
      steps: [
        "Validate record ID exists",
        "Remove record from database",
        "Return success status",
      ],
    },
  ];
};



// --- Main Converter (Todo #6) ---

export const BackendViewConverter = {
  convertModelsToBackendData: (
    models: ModelInterface[],
    metaData: MetaDataInterface
  ): BackendViewData => {
    const backendModels: BackendModel[] = [];
    const allFunctions: BackendFunction[] = [];

    // 1. Process Models and their Functions
    models.forEach((model) => {
      // 1a. Generate Schema String Map (Todo #7)
      const schemaMap: Record<string, string> = {};
      model.properties.forEach((prop) => {
        schemaMap[prop.name] = propertyToSchemaString(prop);
      });

      // 1b. Generate Default Functions (Todo #8) with modelsRequired
      const modelId = model.name.toLowerCase();
      const functions = generateDefaultFunctions(model.name).map(func => ({
        ...func,
        modelsRequired: [modelId],
      }));

      backendModels.push({
        id: modelId,
        name: model.name,
        schema: schemaMap,
      });

      // Add functions to separate array
      allFunctions.push(...functions);
    });

    return {
      models: backendModels,
      functions: allFunctions,
    };
  },
};