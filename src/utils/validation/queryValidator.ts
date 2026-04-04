import {
  ExternalControllerQuery,
  ExternalControllerQueryType,
} from "@/interfaces/contextInterfaces/ExternalControllerContext";
import { QUERY_TYPES, PROPERTY_TYPES } from "@/constants/queryConstants";
import { ModelPropertyType } from "@/interfaces";

export interface ValidationResult {
  isValid: boolean;
  query?: ExternalControllerQuery;
  error?: string;
}

export const validateQueryType = (queryType: unknown): queryType is ExternalControllerQueryType => {
  return QUERY_TYPES.includes(queryType as any);
};

export const validatePropertyType = (propertyType: unknown): propertyType is ModelPropertyType => {
  return PROPERTY_TYPES.includes(propertyType as any);
};

export const validateQuery = (query: any, index: number): ValidationResult => {
  // Validate queryType
  if (!query.queryType) {
    return {
      isValid: false,
      error: `Query at index ${index} missing queryType`,
    };
  }

  if (!validateQueryType(query.queryType)) {
    return {
      isValid: false,
      error: `Query at index ${index} has invalid queryType: ${query.queryType}`,
    };
  }

  // Validate propertyType if present
  if (query.propertyType && !validatePropertyType(query.propertyType)) {
    return {
      isValid: false,
      error: `Query at index ${index} has invalid propertyType: ${query.propertyType}`,
    };
  }

  return {
    isValid: true,
    query: query as ExternalControllerQuery,
  };
};

export const validateQueriesArray = (queries: unknown): queries is ExternalControllerQuery[] => {
  return Array.isArray(queries) && queries.every(q => validateQueryType(q.queryType));
};