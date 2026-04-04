import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';

export const GET = async () => {
  const result = await requireAuth();
  if ('error' in result && result.error) {
    return NextResponse.json({ error: result.error.message }, { status: result.error.status });
  }
  return NextResponse.json(result.user);
};


