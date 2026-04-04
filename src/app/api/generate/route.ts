import { NextRequest, NextResponse } from "next/server";
import { Readable } from "stream";
import { ModelConfig } from "@/interfaces/codeGeneratorInterfaces/ModelConfig";
import { logM } from "@/managers/LogManager";
import CodeOrchestrator from "@/orchestrator/codeOrchestrator";

export const POST = async (request: NextRequest) => {
  try {
    const {
      projectId,
      modelConfig,
    } = await request.json();

    if (!projectId) {
      return NextResponse.json(
        { error: "projectId is required" },
        { status: 400 }
      );
    }

    logM.log(`[Generate API] Starting code generation for project: ${projectId}`);

    // Initialize orchestrator with project ID
    const orchestrator = new CodeOrchestrator(projectId);

    // Set model config if provided
    if (modelConfig) {
      orchestrator.setModelConfig(modelConfig as ModelConfig);
    }

    // Initialize orchestrator (loads project from database)
    await orchestrator.initialize();

    // Generate complete codebase (handles all stages: static code generation, AI pipeline if enabled, file writing to disk)
    await orchestrator.generateCompleteCodebase();

    // Generate ZIP code buffer from the generated files
    const zipStream = await orchestrator.getZipCodeFile();

    logM.success(`[Generate API] Code generation completed successfully for project: ${projectId}`);

    // Convert Node.js readable stream to Web ReadableStream for NextResponse
    const webStream = Readable.toWeb(zipStream as Readable) as ReadableStream;

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="generated-code.zip"',
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch (error) {
    logM.error("[Generate API] Error generating ZIP file:", error);
    return NextResponse.json(
      {
        error: "Failed to generate ZIP file",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
};
