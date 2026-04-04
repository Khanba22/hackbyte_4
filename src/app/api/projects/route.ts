import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/db';
import { Project } from '@/models';
import { projectCreateSchema } from '@/lib/validation';
import { mergeWithDefaults } from '@/generators/coreGenerator/config/DEFAULT_META_DATA_CONFIG';
import { MetaDataInterface } from '@/interfaces';
import { ProjectInterface } from '@/interfaces/entities/schema_blueprints/ProjectInterface';

export const GET = async () => {
  const result = await requireAuth();
  if ('error' in result && result.error) return NextResponse.json({ error: result.error.message }, { status: result.error.status });
  await connectToDatabase();
  const projects = await Project.find<ProjectInterface>({ ownerId: result.user._id }).lean();
  return NextResponse.json(projects.map(p => ({
    ...p,
    _id: String(p._id),
    ownerId: String(p.ownerId),
    // Ensure all fields are returned and correctly typed
    models: p.models || [],
    metadata: p.metadata,
    tasks: p.tasks || [],
    code: p.code || "",
    srs: p.srs || "",
    backendState: p.backendState || null,
  })));
};

export const POST = async (req: NextRequest) => {
  const result = await requireAuth();
  if ('error' in result && result.error) return NextResponse.json({ error: result.error.message }, { status: result.error.status });
  await connectToDatabase();
  const json = await req.json();
  const parsed = projectCreateSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues.map(i => i.message).join(', ') }, { status: 400 });
  
  const created = await Project.create({
    ...parsed.data,
    name: parsed.data.name || "Untitled Project", // Default name if undefined
    ownerId: result.user._id,
    members: [result.user._id],
    models: parsed.data.models || [],
    metadata: mergeWithDefaults(parsed.data.metadata as Partial<MetaDataInterface>),
    tasks: parsed.data.tasks || [],
    code: parsed.data.code || "" as string,
    srs: parsed.data.srs || "" as string,
  });
  return NextResponse.json({ id: String(created._id) });
};


