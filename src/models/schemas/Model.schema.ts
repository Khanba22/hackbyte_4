import { Schema } from 'mongoose';
import { ModelInterface } from '@/interfaces/entities/entity_blueprints/ModelInterface';
import { ModelPropertySchema } from './';

/**
 * ModelInterface Schema - Represents a data model/entity in the project
 */
export const ModelSchema = new Schema<ModelInterface>(
  {
    name: { 
      type: String, 
      required: true,
      trim: true,
      index: true
    },
    properties: {
      type: [ModelPropertySchema],
      default: []
    },
    options: {
      timestamps: { 
        type: Boolean, 
        default: true 
      }
    },
    // UI-only flag to remember expanded/collapsed state in workspace
    isExpanded: {
      type: Boolean,
      default: true
    },
    position: {
      x: { 
        type: Number,
        default: 0 
      },
      y: { 
        type: Number,
        default: 0 
      }
    }
  },
  { 
    _id: false,
    timestamps: false 
  }
);

