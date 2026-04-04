"use client"
import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Protected from '@/components/Protected';
import { ModelInterface, MetaDataInterface, TaskInterface } from '@/interfaces';
import Workspace from '@/components/workspace/Workspace';
import { useModal } from '@/context/ModalContext';
import { useNodes } from "@/context/NodeContext"
import { useFlow } from '@/context/FlowContext';

import { SystemState } from '@/interfaces/stateManagement/StateManagerInterfaces';

interface Project {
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
  backendState?: SystemState | null;
  createdAt: string;
  updatedAt: string;
}

const WorkspacePage = ({ params }: { params: Promise<{ id: string }> }) => {
  const { id: projectId } = React.use(params);
  const { user } = useAuth();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState('');
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [srs, setSrs] = useState<string>('');
  const { loadProjectState } = useFlow();
  const { getModelsFromNodes } = useNodes();
  const modal = useModal();
  const [isEyeView, setIsEyeView] = useState(false);

  const fetchProjectDetails = useCallback(async () => {
    console.log(`[Frontend] Fetching project details for ID: ${projectId}`);
    setPageLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}`);
      if (res.ok) {
        const data = await res.json() as Project;
        console.log(`[Frontend] Successfully fetched project: ${data.name}`, data);
        setProject(data);
        // Load models/metadata/tasks into Flow state
        loadProjectState({
          models: data.models,
          metadata: data.metadata,
          tasks: data.tasks,
        } as any);
        // Manage only simple fields locally
        setName(data.name);
        setDescription(data.description || '');
        setCode(data.code || '');
        setSrs(data.srs || '');

      } else {
        const errorData = await res.json();
        console.error(`[Frontend] Failed to fetch project details: ${errorData.error}`);
        setError(errorData.error || 'Failed to fetch project details');
      }
    } catch (err) {
      console.error(`[Frontend] Error fetching project details: ${err}`);
      setError('Failed to fetch project details');
      console.error(err);
    } finally {
      setPageLoading(false);
      console.log(`[Frontend] Finished fetching project details for ID: ${projectId}`);
    }
  }, [projectId, loadProjectState]);

  useEffect(() => {
    if (user && projectId) {
      fetchProjectDetails();
    }
  }, [user, projectId]);

  const handleSaveProject = async (models: ModelInterface[], metadata: MetaDataInterface, tasks: TaskInterface[]) => {
    console.log(`[Frontend] Attempting to save project for ID: ${projectId}`);
    setError('');

    const projectToSave = {
      name: name,
      description: description,
      models: getModelsFromNodes(),
      metadata: metadata,
      tasks: tasks,
      code: code,
      srs: srs,
    };

    console.log(`[Frontend] Data to save: ${JSON.stringify(projectToSave, null, 2)}`);


    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(projectToSave),
      });

      if (res.ok) {
        console.log(`[Frontend] Successfully saved project for ID: ${projectId}`);
        fetchProjectDetails(); // Re-fetch to ensure UI is updated with saved data
      } else {
        const errData = await res.json();
        console.error(`[Frontend] Failed to save project: ${errData.error}`);
        setError(errData.error || 'Failed to update project');
      }
    } catch (err) {
      console.error(`[Frontend] Error saving project: ${err}`);
      setError('Failed to update project');
      console.error(err);
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm('Are you sure you want to delete this project?')) {
      return;
    }
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        router.push('/dashboard');
      } else {
        const errData = await res.json();
        setError(errData.error || 'Failed to delete project');
      }
    } catch (err) {
      setError('Failed to delete project');
      console.error(err);
    }
  };

  const handleVersionControl = () => {
    modal.showInfo('Version Control', 'Version control feature is coming soon!');
  }

  const toggleEyeView = () => {
    setIsEyeView(!isEyeView);
  }

  if (pageLoading || !user) {
    return <div className="flex items-center justify-center min-h-screen">Loading project...</div>;
  }

  if (error) {
    return <div className="flex items-center justify-center min-h-screen text-red-600">Error: {error}</div>;
  }

  if (!project) {
    return <div className="flex items-center justify-center min-h-screen">Project not found.</div>;
  }

  return (
    <Protected>
      <Workspace
        onSave={handleSaveProject}
        onDelete={handleDeleteProject}
        onVersionControl={handleVersionControl}
        EyeView={isEyeView}
        toggleEyeView={toggleEyeView}
        projectName={name}
        projectDescription={description}
        projectId={projectId}
        onNameChange={(name) => setName(name)}
        onDescriptionChange={(desc) => setDescription(desc)}
      />
    </Protected>
  );
};

export default WorkspacePage;
