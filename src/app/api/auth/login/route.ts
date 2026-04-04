import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import { User } from '@/models';
import { verifyPassword, setAuthCookie, signToken } from '@/lib/auth';
import { loginSchema } from '@/lib/validation';
import { UserInterface } from '@/interfaces/entities/schema_blueprints/UserInterface';

export const POST = async (req: NextRequest) => {
  try {
    await connectToDatabase();
    const json = await req.json();
    const { email, password } = loginSchema.parse(json);

    const user = await User.findOne<UserInterface>({ email });
    if (!user) return NextResponse.json({ error: 'Invalid Username' }, { status: 401 });

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return NextResponse.json({ error: 'Invalid Password' }, { status: 401 });

    const token = signToken({ sub: String(user._id), role: user.role as 'user' | 'admin' });
    await setAuthCookie(token);
    return NextResponse.json({ id: String(user._id), email: user.email, name: user.name, role: user.role });
  } catch (err: unknown) {
    const e = err as Error & { issues?: { message?: string }[] };
    const message = e?.issues?.[0]?.message || e?.message || 'Invalid input';
    return NextResponse.json({ error: message }, { status: 400 });
  }
};


