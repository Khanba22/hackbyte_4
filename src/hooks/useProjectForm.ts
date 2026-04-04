import { useState, useCallback } from 'react';
import { ProjectDataInterface, ModelInterface, MetaDataInterface, TaskInterface } from '@/interfaces';
import { projectCreateSchema, projectUpdateSchema } from '@/lib/validation';
import { useFlow } from '@/context/FlowContext';
import { DEFAULT_META_DATA_CONFIG } from '@/generators/coreGenerator/config/DEFAULT_META_DATA_CONFIG';

export const initialProjectData: ProjectDataInterface = {
  models: [],
  metadata: DEFAULT_META_DATA_CONFIG,
  tasks: [],
  code: "",
  srs: "",
};

interface ProjectFormState {
  name: string;
  description?: string; // Make optional to match Project interface
  models: ModelInterface[];
  metadata: MetaDataInterface;
  tasks: TaskInterface[];
  code?: string; // Make optional
  srs?: string; // Make optional
}

interface UseProjectFormResult {
  formState: ProjectFormState;
  setFormState: React.Dispatch<React.SetStateAction<ProjectFormState>>;
  handleChange: (field: keyof ProjectFormState, value: any) => void;
  validate: () => string | null;
  resetForm: (initialData?: ProjectFormState) => void;
}

export const useProjectForm = (initialData?: Partial<ProjectFormState>): UseProjectFormResult => {
  const {modelNodes} = useFlow();
  const [formState, setFormState] = useState<ProjectFormState>({
    name: initialData?.name || '',
    description: initialData?.description || '',
    models: initialData?.models || [],
    metadata: initialData?.metadata || initialProjectData.metadata,
    tasks: initialData?.tasks || [],
    code: initialData?.code || '',
    srs: initialData?.srs || '',
  });

  const handleChange = useCallback((field: keyof ProjectFormState, value: any) => {
    setFormState(prev => ({
      ...prev,
      [field]: value,
    }));
  }, []);
 
  const validate = () => {
    const schema = formState.name ? projectUpdateSchema : projectCreateSchema;

    const result = schema.safeParse(formState);
    if (!result.success) {
      return result.error.issues.map(issue => issue.message).join(', ');
    }
    return null;
  };

  const resetForm = useCallback((newInitialData?: Partial<ProjectFormState>) => {
    setFormState({
      name: newInitialData?.name || '',
      description: newInitialData?.description || '',
      models: newInitialData?.models || [],
      metadata: newInitialData?.metadata || initialProjectData.metadata,
      tasks: newInitialData?.tasks || [],
      code: newInitialData?.code || '',
      srs: newInitialData?.srs || '',
    });
  }, []);

  return { formState, setFormState, handleChange, validate, resetForm };
};