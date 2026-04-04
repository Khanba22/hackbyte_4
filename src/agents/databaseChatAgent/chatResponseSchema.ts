/**
 * Chat Response Schema
 * JSON schema for database chat agent responses
 * Moved from src/constants/chatResponseSchema.ts
 */

export const chatResponseSchema = {
  type: "object",
  properties: {
    reply: {
      type: "string",
      description: "A friendly response to the user explaining what actions will be taken",
    },
    mode: {
      type: "string",
      enum: ["chat", "builder"],
      description: "The mode of operation: 'chat' for simple conversational replies, 'builder' when generating queries to modify the system",
    },
    queries: {
      type: "array",
      description: "Array of queries to execute on the model system",
      items: {
        type: "object",
        properties: {
          queryType: {
            type: "string",
            enum: [
              "AddModel",
              "RemoveModel",
              "AddProperty",
              "RemoveProperty",
              "EditProperty",
              "UpdateProperty",
              "GetModel",
              "GetProperty",
              "ListModels",
              "ListProperties",
              "BulkAddModels",
            ],
            description: "The type of query to execute",
          },
          modelName: {
            type: "string",
            description: "Name of the model to operate on",
          },
          propertyName: {
            type: "string",
            description: "Name of the property (for property operations)",
          },
          propertyType: {
            type: "string",
            enum: ["String", "Number", "Boolean", "Date", "File", "Reference"],
            description: "Type of the property",
          },
          reference: {
            type: "string",
            description: "Reference model name (for Reference type properties)",
          },
          field: {
            type: "string",
            enum: [
              "name",
              "type",
              "required",
              "isArray",
              "reference",
              "unique",
              "enum",
              "default",
              "index",
              "min",
              "max",
              "match",
              "minLength",
              "maxLength",
            ],
            description: "Field to edit (for EditProperty queries)",
          },
          value: {
            description: "Value to set (can be string, boolean, number, array, or property object)",
          },
          models: {
            type: "array",
            description: "Array of models to add in bulk",
            items: {
              type: "object",
              properties: {
                name: {
                  type: "string",
                },
                properties: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      type: {
                        type: "string",
                        enum: ["String", "Number", "Boolean", "Date", "File", "Reference"],
                      },
                      required: { type: "boolean" },
                      isArray: { type: "boolean" },
                      reference: { type: "string" },
                      unique: { type: "boolean" },
                      enum: {
                        type: "array",
                        items: { type: ["string", "number", "boolean"] },
                      },
                      default: {},
                      index: { type: "boolean" },
                      min: { type: "number" },
                      max: { type: "number" },
                      match: { type: "string" },
                      minLength: { type: "number" },
                      maxLength: { type: "number" },
                    },
                    required: ["name", "type"],
                  },
                },
                position: {
                  type: "object",
                  properties: {
                    x: { type: "number" },
                    y: { type: "number" },
                  },
                },
              },
              required: ["name", "properties"],
            },
          },
          position: {
            type: "object",
            properties: {
              x: { type: "number" },
              y: { type: "number" },
            },
            description: "Position for the model on the canvas",
          },
          options: {
            type: "object",
            properties: {
              createEdge: {
                type: "boolean",
                description: "Whether to create an edge for reference properties",
              },
              validateReference: {
                type: "boolean",
                description: "Whether to validate that reference models exist",
              },
              allowDuplicate: {
                type: "boolean",
                description: "Whether to allow duplicate model/property names",
              },
              stopOnError: {
                type: "boolean",
                description: "Whether to stop batch execution on first error",
              },
            },
          },
        },
        required: ["queryType"],
      },
    },
  },
  required: ["reply", "queries", "mode"],
} as const;

