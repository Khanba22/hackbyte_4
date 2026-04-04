import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from './db';
import { User } from '@/models';
import { UserInterface } from '@/interfaces/entities/schema_blueprints/UserInterface';

const TOKEN_NAME = 'token';

export async function hashPassword(plain: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plain, salt);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export type JwtPayload = { sub: string; role: 'user' | 'admin' };

export function signToken(payload: JwtPayload): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('Missing JWT_SECRET');
  return jwt.sign(payload, secret, { expiresIn: '7d' });
}

export function verifyToken(token: string): JwtPayload | null {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('Missing JWT_SECRET');
  try {
    return jwt.verify(token, secret) as JwtPayload;
  } catch {
    return null;
  }
}

export async function getAuthUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_NAME)?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;
  await connectToDatabase();
  const user = await User.findById<UserInterface>(payload.sub).lean();
  if (!user) return null;
  return { _id: String(user._id), email: user.email, name: user.name, role: user.role as 'user' | 'admin' };
}

export async function setAuthCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set({
    name: TOKEN_NAME,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    secure: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAuthCookie() {
  const cookieStore = await cookies();
  cookieStore.set({ name: TOKEN_NAME, value: '', path: '/', maxAge: 0 });
}

export async function requireAuth(options?: { admin?: boolean }) {
  const user = await getAuthUser();
  if (!user) return { error: { status: 401, message: 'Unauthorized' } as const };
  if (options?.admin && user.role !== 'admin') {
    return { error: { status: 403, message: 'Forbidden' } as const };
  }
  return { user } as const;
}


