import mongoose, { Schema, InferSchemaType, Model } from 'mongoose';
import { UserInterface } from '@/interfaces/entities/schema_blueprints/UserInterface';

/**
 * User Schema - Authentication and user management
 */
export const UserSchema = new Schema<UserInterface>(
  {
    email: { 
      type: String, 
      required: true, 
      unique: true, 
      index: true,
      lowercase: true,
      trim: true
    },
    name: { 
      type: String, 
      required: true,
      trim: true
    },
    passwordHash: { 
      type: String, 
      required: true 
    },
    role: { 
      type: String, 
      enum: ['user', 'admin'], 
      default: 'user', 
      index: true 
    },
  },
  { 
    timestamps: true,
    collection: 'users'
  }
);

// Add indexes for common queries
// UserSchema.index({ email: 1 });
// UserSchema.index({ role: 1 });
// UserSchema.index({ createdAt: -1 });

export type UserDocument = InferSchemaType<typeof UserSchema> & { 
  _id: mongoose.Types.ObjectId;
};

export const User =
  mongoose.models.User ??
  mongoose.model<UserInterface>('User', UserSchema);

