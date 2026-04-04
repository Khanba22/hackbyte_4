/**
 * Centralized export for all Mongoose models
 * This allows clean imports: import { User, Project } from '@/models'
 */

export { User } from './schemas/User.schema';
export { Project } from './schemas/Project.schema';

// Export types
export type { UserDocument } from './schemas/User.schema';
export type { ProjectDocument } from './schemas/Project.schema';

// Export schemas for reuse
export * from './schemas';

