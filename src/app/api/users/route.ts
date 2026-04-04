import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/db';
import { User } from '@/models';
import { userUpdateSchema, registerSchema } from '@/lib/validation';
import { hashPassword } from '@/lib/auth';
import { UserInterface } from '@/interfaces/entities/schema_blueprints/UserInterface';

export const GET = async () => {
  const result = await requireAuth({ admin: true });
  if ('error' in result && result.error) return NextResponse.json({ error: result.error.message }, { status: result.error.status });  
  await connectToDatabase();
  const users = await User.find<UserInterface>({}, { passwordHash: 0 }).lean();
  return NextResponse.json(users.map(u => ({ ...u, _id: String(u._id) })));
};

export const POST = async (req: NextRequest) => {
  const result = await requireAuth({ admin: true });
  if ('error' in result && result.error) return NextResponse.json({ error: result.error.message }, { status: result.error.status });
  await connectToDatabase();
  const json = await req.json();
  const parsed = registerSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  const exists = await User.findOne<UserInterface>({ email: parsed.data.email });
  if (exists) return NextResponse.json({ error: 'Email already in use' }, { status: 409 });
  const passwordHash = await hashPassword(parsed.data.password);
  const created = await User.create<UserInterface>({ email: parsed.data.email, name: parsed.data.name, passwordHash });
  return NextResponse.json({ id: String(created._id), email: created.email, name: created.name, role: created.role });
};

export const DELETE = async (req: NextRequest) => {
  const result = await requireAuth({ admin: true });
  if ('error' in result && result.error) return NextResponse.json({ error: result.error.message }, { status: result.error.status });
  await connectToDatabase();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  await User.findByIdAndDelete<UserInterface>(id);
  return NextResponse.json({ ok: true });
};


