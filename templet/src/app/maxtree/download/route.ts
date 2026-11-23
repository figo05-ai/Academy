import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET() {
  const candidatePaths = [
    path.resolve(process.cwd(), "../storage/app/public/maxtree/releases/Maxtree_Setup_3.3.1_x64.exe"),
    path.resolve(process.cwd(), "storage/app/public/maxtree/releases/Maxtree_Setup_3.3.1_x64.exe"),
    "/mnt/Felo/Projects/Academy/storage/app/public/maxtree/releases/Maxtree_Setup_3.3.1_x64.exe",
    "/home/figo/Desktop/Felo/Projects/Academy/storage/app/public/maxtree/releases/Maxtree_Setup_3.3.1_x64.exe",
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
      { error: "3ds Max tool installer file not found in storage." },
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
      "Content-Disposition": 'attachment; filename="Maxtree_Setup_3.3.1_x64.exe"',
      "Cache-Control": "no-cache, private",
    },
  });
}
