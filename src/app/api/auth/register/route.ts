import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { User } from '@/models';
import { hashPassword, setAuthCookie, signToken } from '@/lib/auth';
import { registerSchema } from '@/lib/validation';
import type { ZodError } from 'zod';
import { UserInterface } from '@/interfaces/entities/schema_blueprints/UserInterface';

export const POST = async (req: NextRequest) => {
  try {
    await connectToDatabase();
    const json = await req.json();
    const { email, name, password } = registerSchema.parse(json);

    const existing = await User.findOne<UserInterface>({ email });
    if (existing) {
      return NextResponse.json({ error: 'Email already in use' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create<UserInterface>({ email, name, passwordHash });

    const token = signToken({ sub: String(user._id), role: user.role as 'user' | 'admin' });
    await setAuthCookie(token);
    return NextResponse.json({ id: String(user._id), email: user.email, name: user.name, role: user.role });
  } catch (err: unknown) {
    const zErr = err as ZodError;
    if (zErr.issues) {
      return NextResponse.json({ error: zErr.issues.map(issue => issue.message).join(', ') }, { status: 400 });
    }
    const message = (err as Error)?.message || 'Invalid input';
    return NextResponse.json({ error: message }, { status: 400 });
  }
};


