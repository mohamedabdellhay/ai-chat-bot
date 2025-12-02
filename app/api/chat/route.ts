import OpenAI from "openai";
import { NextRequest } from "next/server";
import jwt from "jsonwebtoken";
import { searchSimilarDocuments } from "@/lib/mongodb";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const JWT_SECRET = process.env.JWT_SECRET || "mysecretkey";

export async function POST(req: NextRequest) {
  try {
    // Verify authentication
    const token = req.cookies.get("token")?.value;

    if (!token) {
      return new Response(
        JSON.stringify({ error: "Authentication required. Please log in." }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    try {
      jwt.verify(token, JWT_SECRET);
    } catch (error) {
      return new Response(
        JSON.stringify({
          error: "Invalid or expired token. Please log in again.",
        }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    const { messages } = await req.json();

    // التحقق من وجود الرسائل
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: "Messages array is required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Get the latest user message for RAG retrieval
    const userMsg = messages[messages.length - 1]?.parts?.[0]?.text;

    if (!userMsg) {
      return new Response(JSON.stringify({ error: "Empty user message" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Try to get RAG context (optional - falls back to normal chat if unavailable)
    let context = "";
    try {
      // Create embedding for the user's query
      const embeddingResponse = await client.embeddings.create({
        model: "text-embedding-3-small",
        input: userMsg,
      });

      const queryEmbedding = embeddingResponse.data[0].embedding;

      // Search for similar documents in MongoDB
      const similarDocs = await searchSimilarDocuments(queryEmbedding, 3);

      if (similarDocs.length > 0) {
        context = similarDocs.map((doc: any) => doc.content).join("\n\n");
      }
    } catch (error) {
      console.log("RAG context unavailable, using normal chat mode:", error);
      // Continue without RAG context
    }

    // تحويل الرسائل للـ OpenAI format
    const chatMessages = messages.map((m: any) => ({
      role: m.role,
      content: m.parts.map((p: any) => p.text).join(""),
    }));

    // 3. طلب الرد من OpenAI with RAG context (if available)
    const systemMessage = context
      ? {
          role: "system" as const,
          content: `You are a RAG assistant. Use the following context to answer questions:\n\n${context}`,
        }
      : undefined;

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: systemMessage ? [systemMessage, ...chatMessages] : chatMessages,
    });

    const assistantMessage = response.choices[0].message;

    // رجع كل الرسائل + الرد
    return new Response(
      JSON.stringify([
        ...messages,
        {
          id: crypto.randomUUID(), // استخدم UUID بدل ID من OpenAI
          role: assistantMessage.role,
          parts: [{ type: "text", text: assistantMessage.content }],
        },
      ]),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    console.error("OpenAI API Error:", error);

    return new Response(
      JSON.stringify({
        error: "Failed to process chat request",
        details: error.message,
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
