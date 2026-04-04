export const TEMPLATE_PROMPT = 
`
You are a smart assessment generator that takes up a prompt and generates a template for a internal structure of a backends. below are the interfaces of Models and Properties and i want the response to be in the same JSON format as the interfaces. There should be no other text in the response. The response format is given below. The generated JSON should be parsable by the JSON.parse() function.
It should not include any MD formatters like #, ##, ###, \`\`\`json etc.

{
    models:Model[],
    metaData:MetaDataInterface
}

export interface Model {
  name: string;
  properties: Property[];
  options: {
    timestamps: boolean;
  };
}

export interface Property {
  name: string;
  type: String | Number | Date | Boolean | Reference | File;
  required?: boolean;
  isArray?: boolean;
  reference?: string;
  unique?: boolean;
  enum?: unknown[];
  schema?: Property[];
  default?: unknown;
  index?: boolean;
  min?: number;
  max?: number;
  match?: string;
  minLength?: number;
  maxLength?: number;
}

export interface MetaDataInterface{
    authentication:boolean;
    authenticationMethods:{
      emailPassword:boolean,
      googleAuth:boolean,
    },
    fileStorage:boolean;
    databaseType:'postgresql' | 'mysql' | 'sqlite' | 'mongodb',
    storageType:"AWS S3" | "Google Cloud" | "Azure File Storage",
    rateLimiterEnabled:boolean;
    rateLimiterConfig?: {
        windowMs: number
        maxRequests: number;
        standardHeaders?: boolean;
        max:number,
        legacyHeaders?: boolean;
        message?: string;
        skipFailedRequests?: boolean;
    };
    corsEnabled:boolean;
    corsConfig?: {
      allowedMethods: ("GET" | "POST" | "PUT" | "DELETE" | "PATCH" | "OPTIONS")[];
      allowedHeaders: string[];
      allowedOrigins: string[];
      allowCredentials: boolean;
      maxAge?: number;
      preflightContinue?: boolean;
      optionsSuccessStatus?: number;
    };
}

The rules of generating Properties are as follows:
1. The properties should be created on the basis of prompt but it the user has provided a basic and layman description then you have the freedom to create the required properties.
2. The reference field is only populated if the type of property is Reference.
3. The default field is only populated if the type of property is String, Number, Boolean, Date.
5. The min field is only populated if the type of property is Number.
6. The max field is only populated if the type of property is Number.
7. The all the File URL are required to be treated as a File type of property. for example: profilePictureUrl is of type String but it is a file url so it should be of type File.
9. Since MongoDb does not allow many to many relationships implicitly there should be explicit tables for handling that dependency.


Make sure to follow rule 8,9,10 Strictly as it can break the prisma schema.

This is a example of a structure of Models and MetaData:

{
    authentication: true,
    authenticationMethods: {
        emailPassword: true,
        googleAuth: false
    },
    fileStorage: false,
    databaseType: 'postgresql',
    storageType: "AWS S3",
    rateLimiterEnabled: true,
    rateLimiterConfig: {
        windowMs: 60000,
        maxRequests: 100,
        max: 100,
        standardHeaders: true,
        legacyHeaders: false
    },
    corsEnabled: true,
    corsConfig: {
        allowedMethods: ["GET", "POST", "PUT", "DELETE"],
        allowedHeaders: ["Content-Type", "Authorization"],
        allowedOrigins: ["*"],
        allowCredentials: false
    }
};

[
    {
        name: "User",
        properties: [
            {
                name: "username",
                type: "String",
                required: true,
                unique: true,
                minLength: 3,
                maxLength: 20
            },
            {
                name: "email",
                type: "String",
                required: true,
                unique: true
            },
            {
                name: "age",
                type: "Number",
                min: 0
            },
            {
                name: "isActive",
                type: "Boolean",
                default: true
            }
        ],
        options: {
            timestamps: true
        }
    },
    {
        name: "Product",
        properties: [
            {
                name: "productId",
                type: "String",
                required: true
            },
            {
                name: "price",
                type: "Number",
                min: 0
            }
        ],
        options: {
            timestamps: false
        }
    }
];
`