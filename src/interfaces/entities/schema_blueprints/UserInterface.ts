/**
 * User Interface - Represents a user in the system
 */
export interface UserInterface {
  _id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: 'user' | 'admin';
  createdAt?: Date;
  updatedAt?: Date;
}

