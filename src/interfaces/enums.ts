/**
 * Shared Enums for the application
 */

export enum InteractiveMiddlewareType {
    AUTHENTICATION = "authentication",
    AUTHORIZATION = "authorization",
    VALIDATION = "validation",
    RATE_LIMITING = "rate_limiting",
    LOGGING = "logging",
    CUSTOM = "custom"
}

export enum AccessModifier {
    PUBLIC = "public",
    PRIVATE = "private",
    PROTECTED = "protected",
}

export enum DataMemberType {
    STRING = "string",
    NUMBER = "number",
    BOOLEAN = "boolean",
    OBJECT = "object",
    ARRAY = "array",
    DATE = "Date",
    PROMISE = "Promise",
    FUNCTION = "Function",
}
