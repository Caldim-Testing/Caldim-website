export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import fallbackProductsData from "@/data/products.json";

function getProducts() {
  try {
    const productsFilePath = path.join(process.cwd(), "data", "products.json");
    if (fs.existsSync(productsFilePath)) {
      return JSON.parse(fs.readFileSync(productsFilePath, "utf8"));
    }
  } catch (err) {
    console.error("[Video API] Failed to read dynamic products.json:", err);
  }
  return fallbackProductsData;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  const { productId } = await params;

  const products = getProducts();
  const product = products.find((p: any) => p.id === productId);

  if (!product || !product.videoUrl) {
    return new NextResponse("Video not found", { status: 404 });
  }

  // If it's a third-party external URL (e.g. YouTube, Vimeo), redirect to it;
  // for caldimproducts.com URLs, inspect local/VPS public files first before redirecting.
  const isCaldimOrigin = /^https?:\/\/(www\.)?caldimproducts\.com\//i.test(product.videoUrl);
  if (product.videoUrl.startsWith("http") && !isCaldimOrigin) {
    return NextResponse.redirect(product.videoUrl);
  }

  let normalizedUrl = product.videoUrl.replace(
    /^https?:\/\/(www\.)?caldimproducts\.com\/?/i,
    ""
  );
  try {
    normalizedUrl = decodeURIComponent(normalizedUrl);
  } catch {
    // Keep un-decoded string if URI sequence is malformed
  }

  // Normalize: Strip any leading absolute VPS prefixes
  const cleanRelative = normalizedUrl
    .replace(/^\/var\/www\/Expo-Page\/public\/?/, "")
    .replace(/^\/public\/?/, "")
    .replace(/^\/+/, "");

  // Base directories to inspect
  const baseDirs = [
    path.join(/*turbopackIgnore: true*/ process.cwd(), "public"),
    "/var/www/Expo-Page/public",
  ];

  let resolvedPath: string | null = null;

  // 1. Direct match check
  for (const base of baseDirs) {
    const directPath = path.join(/*turbopackIgnore: true*/ base, cleanRelative);
    if (fs.existsSync(directPath)) {
      resolvedPath = directPath;
      break;
    }
    const decodedPath = path.join(/*turbopackIgnore: true*/ base, decodeURIComponent(cleanRelative));
    if (fs.existsSync(decodedPath)) {
      resolvedPath = decodedPath;
      break;
    }
  }

  // 2. Case-insensitive & fuzzy match fallback (handles Linux case sensitivity,
  // pluralization, spacing, and spelling variants like MANAGMENT/MANAGEMENT)
  if (!resolvedPath) {
    const normalizeStem = (filename: string) =>
      filename
        .toLowerCase()
        .replace(/\.[^.]+$/, "")
        .replace(/managment/g, "management")
        .replace(/[\s_-]+/g, "")
        .replace(/s$/, "");

    const rawBasename = path.basename(cleanRelative).toLowerCase();
    const targetStem = normalizeStem(rawBasename);
    const idStem = normalizeStem(productId);
    const subFolder = path.dirname(cleanRelative); // e.g. "Product Videos"

    for (const base of baseDirs) {
      const folderPath = path.join(/*turbopackIgnore: true*/ base, subFolder);
      if (fs.existsSync(folderPath)) {
        try {
          const files = fs.readdirSync(folderPath);
          const mediaFiles = files.filter((f) => {
            const lower = f.toLowerCase();
            return (
              !lower.endsWith(".filepart") &&
              !lower.endsWith(".part") &&
              !lower.endsWith(".tmp") &&
              /\.(mp4|webm|mov)$/i.test(lower)
            );
          });
          const matched = mediaFiles.find((f) => {
            const fLower = f.toLowerCase();
            const fStem = normalizeStem(fLower);
            return (
              fLower === rawBasename ||
              fStem === targetStem ||
              (targetStem.length >= 6 &&
                (fStem.startsWith(targetStem) || targetStem.startsWith(fStem))) ||
              (idStem.length >= 6 && fStem.startsWith(idStem))
            );
          });
          if (matched) {
            resolvedPath = path.join(/*turbopackIgnore: true*/ folderPath, matched);
            break;
          }
        } catch {
          // Ignore unreadable directory
        }
      }
    }
  }

  if (!resolvedPath || !fs.existsSync(resolvedPath)) {
    // If local file is not found, fallback to configured remote URL or authoritative CDN host
    if (product.videoUrl.startsWith("http")) {
      return NextResponse.redirect(product.videoUrl, 307);
    }
    const filename = path.basename(cleanRelative);
    const remoteUrl = `https://caldimproducts.com/Product%20Videos/${encodeURIComponent(filename)}`;
    return NextResponse.redirect(remoteUrl, 307);
  }

  try {
    const stat = fs.statSync(resolvedPath);
    const fileSize = stat.size;
    const range = req.headers.get("range");

    if (range) {
      // Handle HTTP 206 Partial Content range requests for video seeking/scrubbing
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      const chunksize = end - start + 1;
      const file = fs.createReadStream(resolvedPath, { start, end });
      const head = {
        "Content-Range": `bytes ${start}-${end}/${fileSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": chunksize.toString(),
        "Content-Type": "video/mp4",
      };

      return new NextResponse(file as any, {
        status: 206,
        headers: head,
      });
    } else {
      // Return full video
      const head = {
        "Content-Length": fileSize.toString(),
        "Content-Type": "video/mp4",
      };
      const file = fs.createReadStream(resolvedPath);
      return new NextResponse(file as any, {
        status: 200,
        headers: head,
      });
    }
  } catch (error) {
    console.error("[Video API] Streaming error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
