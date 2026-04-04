import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/db';
import { Project } from '@/models';
import { projectUpdateSchema } from '@/lib/validation';
import { logM } from '@/managers/LogManager';
import { ProjectInterface } from '@/interfaces/entities/schema_blueprints/ProjectInterface';

export const GET = async (req: NextRequest) => {
  logM.log('[API] GET /api/projects/[id] - Attempting to retrieve project.');
  const { user, error: authError } = await requireAuth();
  if (authError) {
    logM.error(`[API] GET /api/projects/[id] - Authentication error: ${authError.message}`);
    return NextResponse.json({ error: authError.message }, { status: authError.status });
  }
  const pathname = new URL(req.url).pathname;
  const id = pathname.split('/').filter(Boolean).pop() as string;
  logM.log(`[API] GET /api/projects/[id] - User: ${user._id}, Project ID: ${id}`);
  await connectToDatabase();
  const project = await Project.findOne<ProjectInterface>({ _id: id, ownerId: user._id }).lean();
  if (!project) {
    logM.warn(`[API] GET /api/projects/[id] - Project not found for ID: ${id}`);
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  logM.log(`[API] GET /api/projects/[id] - Successfully retrieved project: ${project.name}`);
  return NextResponse.json({
    ...project,
    _id: String(project._id),
    ownerId: String(project.ownerId),
    models: project.models || [],
    metadata: project.metadata,
    tasks: project.tasks || [],
    code: project.code || "",
    srs: project.srs || "",
    backendState: project.backendState || null,
    uiState: project.uiState || null,
  });
};
export const PATCH = async (req: NextRequest) => {
  logM.log('[API] PATCH /api/projects/[id] - Attempting to update project.');
  const { user, error: authError } = await requireAuth();
  if (authError) {
    logM.error(`[API] PATCH /api/projects/[id] - Authentication error: ${authError.message}`);
    return NextResponse.json({ error: authError.message }, { status: authError.status });
  }
  const pathname = new URL(req.url).pathname;
  const id = pathname.split('/').filter(Boolean).pop() as string;
  logM.log(`[API] PATCH /api/projects/[id] - User: ${user._id}, Project ID: ${id}`);
  await connectToDatabase();
  const parsed = await req.json();

  logM.log(parsed);

  // Build update object with only provided fields to avoid wiping data on partial updates
  const updateFields: Record<string, any> = {};
  if (parsed.name !== undefined) updateFields.name = parsed.name;
  if (parsed.description !== undefined) updateFields.description = parsed.description;
  if (parsed.models !== undefined) updateFields.models = parsed.models;
  if (parsed.metadata !== undefined) updateFields.metadata = parsed.metadata;
  if (parsed.tasks !== undefined) updateFields.tasks = parsed.tasks;
  if (parsed.code !== undefined) updateFields.code = parsed.code;
  if (parsed.srs !== undefined) updateFields.srs = parsed.srs;
  if (parsed.backendState !== undefined) updateFields.backendState = parsed.backendState;
  if (parsed.uiState !== undefined) updateFields.uiState = parsed.uiState;

  const updated = await Project.findOneAndUpdate(
    { _id: id, ownerId: user._id },
    { $set: updateFields },
    { new: true }
  );
  if (!updated) {
    logM.warn(`[API] PATCH /api/projects/[id] - Project not found for update, ID: ${id}`);
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  logM.log(`[API] PATCH /api/projects/[id] - Successfully updated project: ${updated.name}`);
  return NextResponse.json({ id: String(updated._id) });
};
export const DELETE = async (req: NextRequest) => {
  const { user, error: authError } = await requireAuth();
  if (authError) {
    logM.error(`[API] DELETE /api/projects/[id] - Authentication error: ${authError.message}`);
    return NextResponse.json({ error: authError.message }, { status: authError.status });
  }
  const pathname = new URL(req.url).pathname;
  const id = pathname.split('/').filter(Boolean).pop() as string;
  logM.log(`[API] DELETE /api/projects/[id] - User: ${user._id}, Project ID: ${id}`);
  await connectToDatabase();
  const deleted = await Project.findOneAndDelete({ _id: id, ownerId: user._id });
  if (!deleted) {
    logM.warn(`[API] DELETE /api/projects/[id] - Project not found for deletion, ID: ${id}`);
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  logM.log(`[API] DELETE /api/projects/[id] - Successfully deleted project: ${deleted.name}`);
  return NextResponse.json({ ok: true });
};


