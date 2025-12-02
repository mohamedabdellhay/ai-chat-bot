import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { OpenAIEmbeddings } from "@langchain/openai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import mammoth from "mammoth";
import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { storeDocuments } from "@/lib/mongodb";
import OpenAI from "openai";

const JWT_SECRET = process.env.JWT_SECRET || "mysecretkey";
const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Ensure upload directory exists
async function ensureUploadDir() {
  if (!existsSync(UPLOAD_DIR)) {
    await mkdir(UPLOAD_DIR, { recursive: true });
  }
}

// Extract text from different file types
async function extractText(buffer: Buffer, filename: string): Promise<string> {
  const ext = path.extname(filename).toLowerCase();

  if (ext === ".pdf") {
    // Lazy load pdf-parse only when needed to avoid initialization errors
    try {
      const pdfParse = require("pdf-parse");
      const data = await pdfParse(buffer);
      return data.text;
    } catch (error: any) {
      console.error("PDF parsing error:", error);
      throw new Error(
        "Failed to parse PDF. Please try converting to TXT or DOCX format."
      );
    }
  } else if (ext === ".docx") {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  } else if (ext === ".txt") {
    return buffer.toString("utf-8");
  } else {
    throw new Error(`Unsupported file type: ${ext}`);
  }
}

export async function POST(req: NextRequest) {
  try {
    // Verify authentication
    const token = req.cookies.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { error: "Authentication required. Please log in." },
        { status: 401 }
      );
    }

    try {
      jwt.verify(token, JWT_SECRET);
    } catch (error) {
      return NextResponse.json(
        { error: "Invalid or expired token. Please log in again." },
        { status: 401 }
      );
    }

    // Get form data
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file size (10MB limit)
    const MAX_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: "File size exceeds 10MB limit" },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedExtensions = [".pdf", ".docx", ".txt"];
    const ext = path.extname(file.name).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Please upload PDF, DOCX, or TXT files.",
        },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Save file to uploads directory
    await ensureUploadDir();
    const filename = `${Date.now()}_${file.name}`;
    const filepath = path.join(UPLOAD_DIR, filename);
    await writeFile(filepath, buffer);

    // Extract text from file
    const text = await extractText(buffer, file.name);

    if (!text || text.trim().length === 0) {
      return NextResponse.json(
        { error: "Could not extract text from file" },
        { status: 400 }
      );
    }

    // Split text into chunks
    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    });

    const chunks = await textSplitter.splitText(text);

    // Create embeddings for each chunk using OpenAI
    const documentsWithEmbeddings = await Promise.all(
      chunks.map(async (chunk, index) => {
        const embeddingResponse = await openai.embeddings.create({
          model: "text-embedding-3-small",
          input: chunk,
        });

        return {
          content: chunk,
          embedding: embeddingResponse.data[0].embedding,
          metadata: {
            source: file.name,
            filename: filename,
            chunkIndex: index,
            uploadDate: new Date().toISOString(),
          },
        };
      })
    );

    // Store in MongoDB
    try {
      await storeDocuments(documentsWithEmbeddings);
    } catch (error: any) {
      console.error("Error storing in MongoDB:", error);
      return NextResponse.json(
        { error: "Failed to store document in database" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "File uploaded and processed successfully",
      filename: file.name,
      chunks: chunks.length,
    });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Failed to process file", details: error.message },
      { status: 500 }
    );
  }
}
