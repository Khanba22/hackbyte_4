import mongoose, { Schema, InferSchemaType } from 'mongoose';
import { CodeDataSchemaInterface } from '@/interfaces/entities/schema_blueprints/CodeDataInterface';

/**
 * CodeData Schema - Stores code files with their vectorized embeddings for semantic search
 */
export const CodeDataSchema = new Schema<CodeDataSchemaInterface>(
  {
    projectId: { 
      type: Schema.Types.ObjectId, 
      ref: 'Project', 
      required: true, 
      index: true 
    },
    code: { 
      type: String, 
      required: true,
      trim: true
    },
    filepath: { 
      type: String, 
      required: false, // Use custom validator instead to allow empty strings
      trim: true,
      index: true,
      validate: {
        validator: function(v: string) {
          // Allow empty string for root files, but not undefined/null
          return v !== undefined && v !== null;
        },
        message: 'filepath must be a string (empty string allowed for root files)'
      }
    },
    filename: { 
      type: String, 
      required: true,
      trim: true,
      index: true
    },
    embedding: { 
      type: [Number], 
      default: []
    },
  },
  { 
    timestamps: true,
    collection: 'codedata'
  }
);

// Compound index for efficient queries by project and file path
CodeDataSchema.index({ projectId: 1, filepath: 1, filename: 1 });

export type CodeDataDocument = InferSchemaType<typeof CodeDataSchema> & { 
  _id: mongoose.Types.ObjectId;
};

export const CodeData =
  mongoose.models.CodeData ??
  mongoose.model<CodeDataSchemaInterface>('CodeData', CodeDataSchema);

