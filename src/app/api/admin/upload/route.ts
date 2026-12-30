import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, hasPermission, requireAdmin } from "@/lib/auth";
import { validateUploadedImageBuffer } from "@/lib/security";

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    if (
      !hasPermission(admin, "products.write") &&
      !hasPermission(admin, "banners.write") &&
      !hasPermission(admin, "categories.write")
    ) {
      return NextResponse.json(
        { error: "Missing upload permission" },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const check = validateUploadedImageBuffer(buffer, file.type);
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const mimeByExt: Record<string, string> = {
      jpg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
    };

    const media = await prisma.uploadedMedia.create({
      data: {
        filename: file.name || `upload.${check.ext}`,
        mimeType: mimeByExt[check.ext] || "image/jpeg",
        sizeBytes: buffer.length,
        data: buffer,
      },
      select: { id: true },
    });

    return NextResponse.json(
      { url: `/api/media/${media.id}`, id: media.id },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: "Image upload failed. Please try a smaller JPEG, PNG, or WebP file." },
      { status: 500 }
    );
  }
}
