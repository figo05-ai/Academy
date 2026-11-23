import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET() {
  const candidatePaths = [
    path.resolve(process.cwd(), "../storage/app/public/Maktabat/Maktabat_Office_Setup_3.2.1_Licensed.exe"),
    path.resolve(process.cwd(), "storage/app/public/Maktabat/Maktabat_Office_Setup_3.2.1_Licensed.exe"),
    "/mnt/Felo/Projects/Academy/storage/app/public/Maktabat/Maktabat_Office_Setup_3.2.1_Licensed.exe",
    "/home/figo/Desktop/Felo/Projects/Academy/storage/app/public/Maktabat/Maktabat_Office_Setup_3.2.1_Licensed.exe",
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
      { error: "AutoCAD tool installer file not found in storage." },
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
      "Content-Type": "application/vnd.microsoft.portable-executable",
      "Content-Length": stat.size.toString(),
      "Content-Disposition": 'attachment; filename="Maktabat_Office_Setup_3.2.1_Licensed.exe"',
      "Cache-Control": "no-cache, private",
    },
  });
}
