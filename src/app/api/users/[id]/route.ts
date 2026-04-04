import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/db';
import { User } from '@/models';
import { userUpdateSchema } from '@/lib/validation';
import { UserInterface } from '@/interfaces/entities/schema_blueprints/UserInterface';

export const GET = async (req: NextRequest) => {
  const result = await requireAuth({ admin: true });
  if ('error' in result && result.error) return NextResponse.json({ error: result.error.message }, { status: result.error.status });
  await connectToDatabase();
  const pathname = new URL(req.url).pathname;
  const id = pathname.split('/').filter(Boolean).pop() as string;
  const user = await User.findById<UserInterface>(id, { passwordHash: 0 }).lean();
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ ...user, _id: String(user._id) });
};

export const PATCH = async (req: NextRequest) => {
  const result = await requireAuth({ admin: true });
  if ('error' in result && result.error) return NextResponse.json({ error: result.error.message }, { status: result.error.status });
  await connectToDatabase();
  const pathname = new URL(req.url).pathname;
  const id = pathname.split('/').filter(Boolean).pop() as string;
  const json = await req.json();
  const parsed = userUpdateSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  const updated = await User.findByIdAndUpdate(id, parsed.data, { new: true, projection: { passwordHash: 0 } });
  if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ ...updated.toObject(), _id: String(updated._id) });
};

export const DELETE = async (req: NextRequest) => {
  const result = await requireAuth({ admin: true });
  if ('error' in result && result.error) return NextResponse.json({ error: result.error.message }, { status: result.error.status });
  await connectToDatabase();
  const pathname = new URL(req.url).pathname;
  const id = pathname.split('/').filter(Boolean).pop() as string;
  await User.findByIdAndDelete(id);
  return NextResponse.json({ ok: true });
};


