import { NextRequest, NextResponse } from 'next/server';
import { DatabaseClassifier } from '@/generators/SqlAndNoSql/DatabaseClassifier';
import { SQLExtractor } from '@/generators/SqlAndNoSql/SQLExtractorInterface';
import { NoSQLExtractor } from '@/generators/SqlAndNoSql/NoSQLExtractorInterface';
import { SchemaAdapter, MetadataBuilder } from '@/generators/SqlAndNoSql/SchemaAdapter';
import { generateConstellationSchema } from "@/utils/flow/constellationSchemaAlgo";
import { getConstellationPositions } from "@/utils/flow/getConstellationPositions";
import { ModelInterface } from "@/interfaces";

// Force Node.js runtime (not Edge) to support database drivers
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { connectionString, sampleSize, selectedDatabase } = body;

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

    // Step 2: Extract schema based on database type
    let rawSchema;
    const options = {
      ...(sampleSize ? { sampleSize: parseInt(sampleSize) } : {}),
      ...(selectedDatabase ? { selectedDatabase } : {})
    };

    try {
      if (classification.category === 'SQL') {
        rawSchema = await SQLExtractor.extract(
          connectionString,
          classification.type,
          options
        );
      } else if (classification.category === 'NoSQL') {
        rawSchema = await NoSQLExtractor.extract(
          connectionString,
          classification.type,
          options
        );
      } else {
        return NextResponse.json(
          { error: 'Unsupported database category' },
          { status: 400 }
        );
      }
    } catch (extractError: any) {
      return NextResponse.json(
        {
          error: 'Failed to extract schema',
          details: extractError.message,
          stack: process.env.NODE_ENV === 'development' ? extractError.stack : undefined,
          classification
        },
        { status: 500 }
      );
    }

    // Step 3: Adapt schema to frontend format (returns models array)
    const adaptedSchema = SchemaAdapter.adapt(rawSchema, classification.type);

    // Step 3.5: Apply Constellation Algorithm for positioning
    const constellationSchema = generateConstellationSchema(adaptedSchema as ModelInterface[]);
    const positions = getConstellationPositions(constellationSchema);
    
    // Add positions to models
    const positionedSchema = adaptedSchema.map((model: any) => ({
      ...model,
      position: positions[model.name] || { x: 0, y: 0 }
    }));

    // Step 4: Build metadata separately
    const metadata = MetadataBuilder.buildMetadata(rawSchema, classification.type);

    // Step 5: Return comprehensive result
    // adaptedSchema is now just the models array matching TemplateModels.ts format
    return NextResponse.json({
      success: true,
      classification,
      rawSchema,
      adaptedSchema: positionedSchema, // This is now an array of models
      metadata: {
        ...metadata,
        extractedAt: new Date().toISOString(),
        connectionString: connectionString.replace(/:[^:@]+@/, ':****@'), // Hide password
        sampleSize: options.sampleSize || 'default'
      }
    });

  } catch (error: any) {
    console.error('Database extraction error:', error);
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

