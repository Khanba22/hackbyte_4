import { Schema } from 'mongoose';
import { TaskInterface } from '@/interfaces/entities/schema_blueprints/TaskInterface';

/**
 * Task Schema - Represents a business task or feature requirement
 */
export const TaskSchema = new Schema<TaskInterface>(
  {
    taskInterfaceID: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    businessFunction: {
      type: String,
      required: true,
      trim: true
    },
    technicalSpecification: {
      type: String,
      required: true
    },
    domainExpertiseRequired: {
      type: String,
      required: true,
      trim: true
    },
    businessImpact: {
      type: String,
      required: true,
      trim: true
    },
    implementationComplexity: {
      type: String,
      required: true,
      trim: true
    },
    modelsInvolved: {
      type: [String],
      required: true,
      default: []
    },
    externalIntegrations: {
      type: [String],
      required: true,
      default: []
    },
    performanceRequirements: {
      type: [String],
      required: true,
      default: []
    },
    complianceConsiderations: {
      type: [String],
      required: true,
      default: []
    }
  },
  { 
    _id: false,
    timestamps: false 
  }
);

