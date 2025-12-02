import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { unlink } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { getAllDocuments, deleteDocumentsByFilename } from "@/lib/mongodb";

const JWT_SECRET = process.env.JWT_SECRET || "mysecretkey";
const UPLOAD_DIR = path.join(process.cwd(), "uploads");

// GET: List all uploaded documents
export async function GET(req: NextRequest) {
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

    // Get all documents from MongoDB
    const documents = await getAllDocuments();

    return NextResponse.json({ documents });
  } catch (error: any) {
    console.error("Error listing documents:", error);
    return NextResponse.json(
      { error: "Failed to list documents", details: error.message },
      { status: 500 }
    );
  }
}

// DELETE: Remove a document
export async function DELETE(req: NextRequest) {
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

    const { searchParams } = new URL(req.url);
    const filename = searchParams.get("filename");

    if (!filename) {
      return NextResponse.json(
        { error: "Filename is required" },
        { status: 400 }
      );
    }

    // Delete from MongoDB
    await deleteDocumentsByFilename(filename);

    // Delete the physical file
    const filepath = path.join(UPLOAD_DIR, filename);
    if (existsSync(filepath)) {
      await unlink(filepath);
    }

    return NextResponse.json({
      success: true,
      message: "Document deleted successfully",
    });
  } catch (error: any) {
    console.error("Error deleting document:", error);
    return NextResponse.json(
      { error: "Failed to delete document", details: error.message },
      { status: 500 }
    );
  }
}
