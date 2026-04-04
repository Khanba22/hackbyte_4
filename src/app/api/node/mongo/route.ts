import { NextRequest } from "next/server";
import { MongoDBCodeGenerator } from "../../../../../functions/code-generator/runtime/node/database/mongo/classes/MongoDBCodeGenerator";
// import { exampleUsage } from "../../../../../functions/code-generator/runtime/node/database/prisma/prisma";


export const POST = async (request: NextRequest) => {
  try {
    const mdbGen = new MongoDBCodeGenerator();
    const body = await request.json();
    const models = body.models;
    const projectName = body.projectName;
    const metadata = body.metaData || {};

    if (!models || !Array.isArray(models) || models.length === 0) {
      return new Response("Invalid models", {
        status: 400,
      });
    }

    // console.log(JSON.stringify(models, null, 2));

    // console.log(exampleUsage(models));
    
    if (!projectName || typeof projectName !== "string") {
      return new Response("Invalid project name", {
        status: 400,
      });
    }

    // Generate the zip file - now properly returns a Promise<Buffer>
    const zipBuffer = await mdbGen.generateSourceCode(models, projectName,metadata);
    
    // Return the zip file as a downloadable response
    return new Response(zipBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${projectName}-mongodb-models.zip"`,
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("Error generating MongoDB code:", error);
    return new Response(`Error generating code: ${error instanceof Error ? error.message : "Unknown error"}`, {
      status: 500,
    });
  }
};

// Configure the API route to handle large payloads
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb',
    },
    responseLimit: '20mb',
  },
};