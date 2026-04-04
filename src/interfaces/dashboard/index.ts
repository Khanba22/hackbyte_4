import { ModelInterface, MetaDataInterface, TaskInterface } from '@/interfaces';
import { ReactNode } from 'react';

export interface Project {
  _id: string;
  name: string;
  description?: string;
  ownerId: string;
  members: string[];
  models: ModelInterface[];
  metadata: MetaDataInterface;
  tasks: TaskInterface[];
  code?: string;
  srs?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuickAction {
  id: string;
  icon: ReactNode;
  label: string;
  tooltip?: string;
  onClick: () => void;
}

export interface SidebarFolder {
  id: string;
  icon: string;
  label: string;
  shortcut: string;
  badge?: string;
  variant?: 'default' | 'upgrade';
}

export interface FormField {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'textarea';
  placeholder?: string;
  required?: boolean;
  rows?: number;
}