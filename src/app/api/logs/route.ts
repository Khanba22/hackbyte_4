import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { logM } from '@/managers/LogManager';

/**
 * Check if we're in development environment
 * Only checks ENVIRONMENT variable, not NODE_ENV (which Next.js sets automatically)
 */
function isDevEnvironment(): boolean {
  return process.env.ENVIRONMENT === 'DEV';
}

/**
 * API endpoint to receive logs from client-side (DEV ONLY)
 * POST /api/logs
 * 
 * This is optional - only used if LogManager.setServerLogging(true) is called
 * Logs are only written in DEV environment
 */
export async function POST(request: NextRequest) {
  // Only allow log writing in DEV environment
  if (!isDevEnvironment()) {
    return NextResponse.json({ success: true, message: 'Log writing disabled in production' });
  }

  try {
    const body = await request.json();
    const { level, message, args, caller, timestamp, userAgent } = body;

    // Format log entry
    const logEntry = {
      timestamp,
      level,
      message,
      args,
      caller,
      userAgent,
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    };

    // Write to client logs file (only in DEV)
    const logsDir = path.join(process.cwd(), 'logs', 'client');
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }

    const today = new Date().toISOString().split('T')[0];
    const logFile = path.join(logsDir, `client-${today}.log`);
    
    fs.appendFileSync(
      logFile,
      JSON.stringify(logEntry) + '\n',
      'utf8'
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    logM.error('Error processing client log:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process log' },
      { status: 500 }
    );
  }
}

