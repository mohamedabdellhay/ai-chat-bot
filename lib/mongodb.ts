import { MongoClient } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017";
const DB_NAME = "chatbot";
const COLLECTION_NAME = "documents";

let client: MongoClient | null = null;

export async function getMongoClient() {
  if (!client) {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
  }
  return client;
}

export async function getDocumentsCollection() {
  const client = await getMongoClient();
  const db = client.db(DB_NAME);
  return db.collection(COLLECTION_NAME);
}

// Store document chunks with embeddings
export async function storeDocuments(
  documents: Array<{
    content: string;
    embedding: number[];
    metadata: any;
  }>
) {
  const collection = await getDocumentsCollection();
  await collection.insertMany(documents);
}

// Search for similar documents using cosine similarity
export async function searchSimilarDocuments(
  queryEmbedding: number[],
  limit: number = 3
) {
  const collection = await getDocumentsCollection();

  // Get all documents and calculate similarity
  const allDocs = await collection.find({}).toArray();

  const docsWithSimilarity = allDocs.map((doc) => ({
    ...doc,
    similarity: cosineSimilarity(queryEmbedding, doc.embedding),
  }));

  // Sort by similarity and return top results
  return docsWithSimilarity
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}

// Calculate cosine similarity between two vectors
function cosineSimilarity(a: number[], b: number[]): number {
  const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
  const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
  const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
  return dotProduct / (magnitudeA * magnitudeB);
}

// Delete all documents for a specific file
export async function deleteDocumentsByFilename(filename: string) {
  const collection = await getDocumentsCollection();
  await collection.deleteMany({ "metadata.filename": filename });
}

// Get all unique filenames
export async function getAllDocuments() {
  const collection = await getDocumentsCollection();
  const docs = await collection
    .aggregate([
      {
        $group: {
          _id: "$metadata.filename",
          name: { $first: "$metadata.source" },
          uploadDate: { $first: "$metadata.uploadDate" },
        },
      },
    ])
    .toArray();

  return docs.map((doc) => ({
    id: doc._id,
    name: doc.name,
    uploadDate: doc.uploadDate,
  }));
}
