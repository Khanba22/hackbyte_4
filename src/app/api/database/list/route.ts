import { NextRequest, NextResponse } from 'next/server';
import { DatabaseClassifier } from '@/generators/SqlAndNoSql/DatabaseClassifier';
import { SQLExtractor } from '@/generators/SqlAndNoSql/SQLExtractorInterface';
import { NoSQLExtractor } from '@/generators/SqlAndNoSql/NoSQLExtractorInterface';

// Force Node.js runtime (not Edge) to support database drivers
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Lists available databases/branches from a connection string
 * This endpoint is called before extraction to allow user selection
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { connectionString } = body;

    if (!connectionString) {
      return NextResponse.json(
        { error: 'Connection string is required' },
        { status: 400 }
      );
    }

    // Step 1: Classify the database
    const classification = DatabaseClassifier.classify(connectionString);
    
    if (!classification.isValid) {
      return NextResponse.json(
        { 
          error: classification.error || 'Invalid connection string',
          classification 
        },
        { status: 400 }
      );
    }

    // Step 2: List databases/branches based on database type
    let databases;

    try {
      if (classification.category === 'SQL') {
        databases = await SQLExtractor.listDatabases(
          connectionString,
          classification.type
        );
      } else if (classification.category === 'NoSQL') {
        databases = await NoSQLExtractor.listDatabases(
          connectionString,
          classification.type
        );
      } else {
        return NextResponse.json(
          { error: 'Unsupported database category' },
          { status: 400 }
        );
      }
    } catch (listError: any) {
      return NextResponse.json(
        {
          error: 'Failed to list databases',
          details: listError.message,
          stack: process.env.NODE_ENV === 'development' ? listError.stack : undefined,
          classification
        },
        { status: 500 }
      );
    }

    // Step 3: Return the list
    return NextResponse.json({
      success: true,
      classification,
      databases,
      requiresSelection: databases.length > 1
    });

  } catch (error: any) {
    console.error('Database listing error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}
