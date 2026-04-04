import { Schema } from 'mongoose';
import { MetaDataInterface, DatabaseType, StorageType, CloudProvider, CorsConfig, RateLimiterConfig, WebSocketConfig, AuthenticationMethodsInterface, AutoScaleConfig, Runtime, RBACPermissions, RBACRole, RBACConfig } from '@/interfaces/entities/entity_blueprints/MetaDataInterface';

/**
 * CORS Configuration Schema
 */
export const CorsConfigSchema = new Schema<CorsConfig>(
  {
    allowedMethods: {
      type: [String],
      enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      default: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
    },
    allowedHeaders: {
      type: [String],
      default: ['Content-Type', 'Authorization']
    },
    allowedOrigins: {
      type: [String],
      default: ['*']
    },
    allowCredentials: {
      type: Boolean,
      default: true
    },
    maxAge: {
      type: Number
    },
    preflightContinue: {
      type: Boolean
    }
  },
  {
    _id: false,
    timestamps: false
  }
);

/**
 * Rate Limiter Configuration Schema
 */
export const RateLimiterConfigSchema = new Schema<RateLimiterConfig>(
  {
    windowMs: {
      type: Number,
      default: 15 * 60 * 1000 // 15 minutes
    },
    maxRequests: {
      type: Number,
      default: 100
    },
    max: {
      type: Number,
      default: 100
    },
    standardHeaders: {
      type: Boolean,
      default: true
    },
    legacyHeaders: {
      type: Boolean,
      default: false
    },
    message: {
      type: String,
      default: 'Too many requests from this IP, please try again later'
    },
    skipFailedRequests: {
      type: Boolean
    }
  },
  {
    _id: false,
    timestamps: false
  }
);

/**
 * WebSocket Configuration Schema
 */
export const WebSocketConfigSchema = new Schema<WebSocketConfig>(
  {
    path: {
      type: String,
      default: '/ws'
    },
    corsConfig: {
      type: CorsConfigSchema
    }
  },
  {
    _id: false,
    timestamps: false
  }
);

/**
 * Authentication Methods Schema
 */
export const AuthenticationMethodsSchema = new Schema<AuthenticationMethodsInterface>(
  {
    emailPassword: {
      type: Boolean,
      required: true,
      default: false
    },
    googleAuth: {
      type: Boolean,
      required: true,
      default: false
    }
  },
  {
    _id: false,
    timestamps: false
  }
);

/**
 * Auto Scale Configuration Schema
 */
export const AutoScaleConfigSchema = new Schema<AutoScaleConfig>(
  {
    enabled: {
      type: Boolean,
      default: false
    },
    cloudProvider: {
      type: String,
      enum: Object.values(CloudProvider),
      default: CloudProvider.AWS
    },
    minInstances: {
      type: Number,
      default: 1
    },
    maxInstances: {
      type: Number,
      default: 10
    },
    targetCPUUtilization: {
      type: Number,
      default: 70
    },
    targetMemoryUtilization: {
      type: Number,
      default: 80
    },
    cooldownPeriod: {
      type: Number,
      default: 300 // 5 minutes in seconds
    },
    scalingPolicy: {
      type: String,
      enum: ['horizontal', 'vertical', 'hybrid'],
      default: 'horizontal'
    },
    // AWS specific
    awsRegion: {
      type: String
    },
    awsAutoScalingGroupName: {
      type: String
    },
    awsLoadBalancerArn: {
      type: String
    },
    // GCP specific
    gcpProjectId: {
      type: String
    },
    gcpZone: {
      type: String
    },
    gcpServiceName: {
      type: String
    },
    // Azure specific
    azureResourceGroup: {
      type: String
    },
    azureLocation: {
      type: String
    },
    azureAppServiceName: {
      type: String
    }
  },
  {
    _id: false,
    timestamps: false
  }
);

/**
 * RBAC Permissions Schema - Per-HTTP-verb permissions for a role
 * Note: 'get' and 'delete' are reserved Mongoose pathnames but safe to use with suppression.
 */
export const RBACPermissionsSchema = new Schema<RBACPermissions>(
  {
    get: { type: Boolean, default: false },
    post: { type: Boolean, default: false },
    put: { type: Boolean, default: false },
    patch: { type: Boolean, default: false },
    delete: { type: Boolean, default: false },
  },
  { _id: false, timestamps: false, suppressReservedKeysWarning: true }
);

/**
 * RBAC Role Schema - A named role with HTTP-verb permissions
 * Note: 'type' field uses Mongoose's special syntax to avoid being interpreted as a type specifier.
 */
export const RBACRoleSchema = new Schema<RBACRole>(
  {
    type: { type: String, required: true },
    permission: { type: RBACPermissionsSchema, required: true, default: () => ({ get: false, post: false, put: false, patch: false, delete: false }) },
  },
  { _id: false, timestamps: false }
);

/**
 * RBAC Configuration Schema - Project-level role-based access control
 */
export const RBACConfigSchema = new Schema<RBACConfig>(
  {
    enabled: { type: Boolean, default: false },
    roles: { type: [RBACRoleSchema], default: [] },
    canModify: { type: Boolean, default: false },
  },
  { _id: false, timestamps: false }
);

/**
 * MetaData Schema - Project configuration and settings
 */
export const MetaDataSchema = new Schema<MetaDataInterface>(
  {
    runtime: {
      type: String,
      enum: Object.values(Runtime),
      default: Runtime.NODEJS
    },
    authentication: {
      type: Boolean,
      required: true,
      default: false,
      index: true
    },
    authenticationMethods: {
      type: AuthenticationMethodsSchema,
      required: true,
      default: () => ({
        emailPassword: false,
        googleAuth: false
      })
    },
    fileStorage: {
      type: Boolean,
      required: true,
      default: false
    },
    databaseType: {
      type: String,
      enum: Object.values(DatabaseType),
      required: true,
      default: DatabaseType.MONGODB,
      index: true
    },
    storageType: {
      type: String,
      enum: Object.values(StorageType),
      default: StorageType.AWS_S3
    },
    rateLimiterEnabled: {
      type: Boolean,
      required: true,
      default: false
    },
    rateLimiterConfig: {
      type: RateLimiterConfigSchema
    },
    corsEnabled: {
      type: Boolean,
      required: true,
      default: true
    },
    corsConfig: {
      type: CorsConfigSchema
    },
    websocketEnabled: {
      type: Boolean,
      required: true,
      default: false
    },
    websocketConfig: {
      type: WebSocketConfigSchema
    },
    autoScaleConfig: {
      type: AutoScaleConfigSchema
    },
    rbac: {
      type: RBACConfigSchema,
      default: () => ({
        enabled: false,
        roles: [],
        canModify: false
      })
    }
  },
  {
    _id: false,
    timestamps: false
  }
);
