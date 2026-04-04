import mongoose, { Schema, InferSchemaType } from 'mongoose';
import { ProjectInterface } from '@/interfaces/entities/schema_blueprints/ProjectInterface';
import { ModelSchema, TaskSchema } from '.';
import { DEFAULT_META_DATA_CONFIG } from '@/generators/coreGenerator/config/DEFAULT_META_DATA_CONFIG';

/**
 * Project Schema - Main project entity containing models, metadata, tasks, and generated artifacts
 */
export const ProjectSchema = new Schema<ProjectInterface>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    description: {
      type: String,
      trim: true
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    members: [{
      type: Schema.Types.ObjectId,
      ref: 'User'
    }],
    models: {
      type: [ModelSchema],
      default: []
    },
    metadata: {
      type: Schema.Types.Mixed,
      required: true,
      default: () => DEFAULT_META_DATA_CONFIG,
    },
    tasks: {
      type: [TaskSchema],
      default: []
    },
    code: {
      type: String,
      default: "",
      trim: true
    },
    srs: {
      type: String,
      default: "",
      trim: true
    },
    backendState: {
      type: Schema.Types.Mixed,
      default: null
    },
    uiState: {
      type: Schema.Types.Mixed,
      default: null
    },
    codefilesId: [{
      type: Schema.Types.ObjectId,
      ref: 'CodeData',
      default: []
    }],
  },
  {
    timestamps: true,
    collection: 'projects'
  }
);



// Virtual for getting models count
ProjectSchema.virtual('modelsCount').get(function () {
  return this.models?.length || 0;
});

// Virtual for getting tasks count
ProjectSchema.virtual('tasksCount').get(function () {
  return this.tasks?.length || 0;
});

export type ProjectDocument = InferSchemaType<typeof ProjectSchema> & {
  _id: mongoose.Types.ObjectId;
  modelsCount: number;
  tasksCount: number;
};

export const Project =
  mongoose.models.Project ??
  mongoose.model<ProjectInterface>('Project', ProjectSchema);
