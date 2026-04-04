import { NextResponse } from 'next/server';
import { clearAuthCookie } from '@/lib/auth';

export const POST = async () => {
  await clearAuthCookie();
  return NextResponse.json({ ok: true });
};


