import mongoose from 'mongoose';

/**
 * CodeData Schema Interface - Database schema interface for storing code files with embeddings
 */
export interface CodeDataSchemaInterface {
  projectId: mongoose.Types.ObjectId;
  code: string;
  filepath: string;
  filename: string;
  embedding?: number[]; // Vectorized embeddings for semantic search
  createdAt?: Date;
  updatedAt?: Date;
}

