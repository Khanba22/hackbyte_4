import { Schema } from 'mongoose';
import { ModelPropertyInterface, ModelPropertyType } from '@/interfaces/entities/entity_blueprints/ModelPropertyInterface';

/**
 * ModelPropertyInterface Schema - Represents a field in a model with its validation rules
 */
export const ModelPropertySchema = new Schema<ModelPropertyInterface>(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      enum: Object.values(ModelPropertyType),
      required: true
    },
    required: {
      type: Boolean,
      default: false
    },
    isArray: {
      type: Boolean,
      default: false
    },
    reference: {
      type: String,
      trim: true
    },
    unique: {
      type: Boolean,
      default: false
    },
    enum: {
      type: [Schema.Types.Mixed],
      required: false,
      default: undefined
    },
    schema: {
      type: [Object],
      default: undefined
    },
    default: {
      type: Schema.Types.Mixed
    },
    index: {
      type: Boolean,
      default: false
    },
    min: {
      type: Number
    },
    max: {
      type: Number
    },
    match: {
      type: String
    },
    minLength: {
      type: Number
    },
    maxLength: {
      type: Number
    },
    minItems: {
      type: Number
    },
    maxItems: {
      type: Number
    },
    access: {
      type: [String],
      default: undefined
    },
  },
  {
    _id: false,
    timestamps: false
  }
);

