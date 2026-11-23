import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET() {
  const candidatePaths = [
    path.resolve(process.cwd(), "../storage/app/public/sketchup/releases/Technical_Office_Tools_v0.6.7.rbz.zip"),
    path.resolve(process.cwd(), "storage/app/public/sketchup/releases/Technical_Office_Tools_v0.6.7.rbz.zip"),
    "/mnt/Felo/Projects/Academy/storage/app/public/sketchup/releases/Technical_Office_Tools_v0.6.7.rbz.zip",
    "/home/figo/Desktop/Felo/Projects/Academy/storage/app/public/sketchup/releases/Technical_Office_Tools_v0.6.7.rbz.zip",
  ];

  let resolvedPath: string | null = null;
  for (const p of candidatePaths) {
    if (fs.existsSync(/*turbopackIgnore: true*/ p)) {
      resolvedPath = p;
      break;
    }
  }

  if (!resolvedPath) {
    return NextResponse.json(
      { error: "SketchUp extension package file not found in storage." },
      { status: 404 }
    );
  }

  const stat = fs.statSync(/*turbopackIgnore: true*/ resolvedPath);
  const fileStream = fs.createReadStream(/*turbopackIgnore: true*/ resolvedPath);

  const stream = new ReadableStream({
    start(controller) {
      fileStream.on("data", (chunk) => controller.enqueue(chunk));
      fileStream.on("end", () => controller.close());
      fileStream.on("error", (err) => controller.error(err));
    },
    cancel() {
      fileStream.destroy();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": stat.size.toString(),
      "Content-Disposition": 'attachment; filename="Technical_Office_Tools_v0.6.7.rbz.zip"',
      "Cache-Control": "no-cache, private",
    },
  });
}
