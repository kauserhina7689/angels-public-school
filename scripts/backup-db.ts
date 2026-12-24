import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("❌ MONGO_URI environment variable is required.");
  process.exit(1);
}

const EJSON = mongoose.mongo.BSON.EJSON;
const maskedUri = MONGO_URI.replace(/:([^:@]+)@/, ":****@");

function formatTimestamp(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(
    d.getHours()
  )}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}

async function main() {
  console.log("===============================================================");
  console.log("💾 LOCAL MONGODB BACKUP (Lossless EJSON + Indexes)");
  console.log("===============================================================");
  console.log("Database:", maskedUri);

  const conn = await mongoose.createConnection(MONGO_URI!).asPromise();
  const db = conn.db;
  if (!db) throw new Error("No database handle returned");

  const dbName = db.databaseName || "db";
  const now = new Date();
  const backupDir = path.resolve(process.cwd(), "backups", `${dbName}-${formatTimestamp(now)}`);
  fs.mkdirSync(backupDir, { recursive: true });

  const allCollections = await db.listCollections().toArray();
  const collections = allCollections
    .map((c) => c.name)
    .filter((name) => !name.startsWith("system."))
    .sort();

  const summary: {
    name: string;
    documents: number;
    dataFile: string;
    dataBytes: number;
    indexesFile: string;
    indexCount: number;
  }[] = [];

  let totalDocs = 0;
  let totalBytes = 0;

  for (const name of collections) {
    const col = db.collection(name);
    const [docs, indexes] = await Promise.all([col.find({}).toArray(), col.indexes()]);

    const dataFile = `${name}.ejson`;
    const indexesFile = `${name}.indexes.json`;

    const dataContent = EJSON.stringify(docs, { relaxed: false });
    fs.writeFileSync(path.join(backupDir, dataFile), dataContent, "utf8");
    fs.writeFileSync(path.join(backupDir, indexesFile), JSON.stringify(indexes, null, 2), "utf8");

    const dataBytes = Buffer.byteLength(dataContent, "utf8");
    totalDocs += docs.length;
    totalBytes += dataBytes;

    summary.push({
      name,
      documents: docs.length,
      dataFile,
      dataBytes,
      indexesFile,
      indexCount: indexes.length,
    });

    console.log(
      `  ✓ ${name.padEnd(28)} ${String(docs.length).padStart(6)} docs  (${(dataBytes / 1024).toFixed(1)} KB, ${indexes.length} indexes)`
    );
  }

  const manifest = {
    database: dbName,
    createdAt: now.toISOString(),
    format: "ejson-relaxed-false",
    collectionCount: summary.length,
    totalDocuments: totalDocs,
    totalDataBytes: totalBytes,
    collections: summary,
  };

  fs.writeFileSync(path.join(backupDir, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");

  console.log("\n===============================================================");
  console.log(`✅ Backup saved to: ${backupDir}`);
  console.log(`   Collections: ${summary.length} | Documents: ${totalDocs} | Size: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log("===============================================================");

  await conn.close();
}

main().catch((err) => {
  console.error("❌ Backup failed:", err);
  process.exit(1);
});
