import { MetaDataInterface } from "../interfaces/MetaDataInterface";
// Test metadata (MetaDataInterface)
export const testMetaData: MetaDataInterface = {
  authentication: true,
  authenticationMethods: {
    emailPassword: true,
    googleAuth: true,
  },
  fileStorage: true,
  databaseType: "mongodb",
  storageType: "AWS S3",
  rateLimiterEnabled: true,
  rateLimiterConfig: {
    windowMs: 60000,
    maxRequests: 100,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  },
  corsEnabled: true,
  corsConfig: {
    allowedMethods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    allowedOrigins: ["*"],
    allowCredentials: false,
  },
  websocketEnabled: true,
  websocketConfig: {
    path: "/ws",
    corsConfig: {
      allowedMethods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      allowedOrigins: ["*"],
      allowCredentials: false,
    },
  },
};
