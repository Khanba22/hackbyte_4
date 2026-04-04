import { NextRequest, NextResponse } from "next/server";
import { generateZipCode } from "../../../../codeGenerator/index"
export async function POST(request: NextRequest) {
  const { models, metaData } = await request.json();
  const zipFile = await generateZipCode(models, metaData);
  return new NextResponse(zipFile, {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': 'attachment; filename="output.zip"',
    },
  });
}