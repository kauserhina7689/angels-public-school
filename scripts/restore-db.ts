import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const DROP = args.includes("--drop");
const dirArg = args.find((a) => !a.startsWith("--"));

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("❌ MONGO_URI environment variable is required.");
  process.exit(1);
}

const EJSON = mongoose.mongo.BSON.EJSON;
const maskedUri = MONGO_URI.replace(/:([^:@]+)@/, ":****@");

interface ManifestCollection {
  name: string;
  documents: number;
  dataFile: string;
  dataBytes: number;
  indexesFile: string;
  indexCount: number;
}

interface BackupManifest {
  database: string;
  createdAt: string;
  format: string;
  collectionCount: number;
  totalDocuments: number;
  totalDataBytes: number;
  collections: ManifestCollection[];
}

function resolveBackupDir(input?: string): string {
  if (input) {
    return path.resolve(process.cwd(), input);
  }
  const backupsRoot = path.resolve(process.cwd(), "backups");
  if (!fs.existsSync(backupsRoot)) {
    throw new Error(`No backups directory found at ${backupsRoot}. Pass a backup folder path explicitly.`);
  }
  const entries = fs
    .readdirSync(backupsRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(backupsRoot, d.name, "manifest.json")))
    .map((d) => d.name)
    .sort()
    .reverse();

  if (entries.length === 0) {
    throw new Error(`No valid backup folders (with manifest.json) found in ${backupsRoot}.`);
  }
  return path.join(backupsRoot, entries[0]);
}

async function main() {
  const backupDir = resolveBackupDir(dirArg);
  const manifestPath = path.join(backupDir, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`manifest.json not found in ${backupDir}`);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as BackupManifest;

  console.log("===============================================================");
  console.log(`♻️  MONGODB RESTORE (${APPLY ? "APPLY MODE" : "DRY-RUN"})`);
  console.log("===============================================================");
  console.log("Target DB:     ", maskedUri);
  console.log("Backup folder: ", backupDir);
  console.log("Backup created:", manifest.createdAt, `(source db: ${manifest.database})`);
  console.log("Drop existing: ", DROP ? "YES (collections will be dropped before insert)" : "NO (upsert by _id)");
  console.log("---------------------------------------------------------------");

  const conn = await mongoose.createConnection(MONGO_URI!).asPromise();
  const db = conn.db;
  if (!db) throw new Error("No database handle returned");

  let totalDocsRestored = 0;
  let totalIndexesRestored = 0;

  for (const colMeta of manifest.collections) {
    const dataPath = path.join(backupDir, colMeta.dataFile);
    const indexesPath = path.join(backupDir, colMeta.indexesFile);

    if (!fs.existsSync(dataPath)) {
      console.warn(`  [skip] ${colMeta.name} — missing ${colMeta.dataFile}`);
      continue;
    }

    const raw = fs.readFileSync(dataPath, "utf8");
    const docs = EJSON.parse(raw, { relaxed: false }) as Record<string, unknown>[];
    const indexes = fs.existsSync(indexesPath)
      ? (JSON.parse(fs.readFileSync(indexesPath, "utf8")) as Array<{
          key: Record<string, 1 | -1 | "text" | "2dsphere">;
          name?: string;
          [k: string]: unknown;
        }>)
      : [];

    if (!APPLY) {
      console.log(
        `  [dry-run] ${colMeta.name.padEnd(28)} ${String(docs.length).padStart(6)} docs  (${indexes.length} indexes)`
      );
      totalDocsRestored += docs.length;
      totalIndexesRestored += indexes.filter((i) => i.name !== "_id_").length;
      continue;
    }

    const col = db.collection(colMeta.name);

    if (DROP) {
      await col.drop().catch(() => {
        // Collection may not exist yet
      });
      if (docs.length > 0) {
        await col.insertMany(docs, { ordered: false });
      }
    } else if (docs.length > 0) {
      const ops: mongoose.AnyBulkWriteOperation[] = docs.map((doc) => ({
        replaceOne: {
          filter: { _id: doc._id } as mongoose.mongo.Filter<mongoose.mongo.Document>,
          replacement: doc,
          upsert: true,
        },
      }));
      await col.bulkWrite(ops, { ordered: false });
    }

    // Restore non-_id indexes
    let restoredIdx = 0;
    for (const idx of indexes) {
      if (idx.name === "_id_") continue;
      const { key, v: _v, ...options } = idx;
      void _v;
      try {
        await col.createIndex(key, options);
        restoredIdx += 1;
      } catch (err) {
        console.warn(`    [warn] index "${idx.name}" on ${colMeta.name}: ${(err as Error).message}`);
      }
    }

    totalDocsRestored += docs.length;
    totalIndexesRestored += restoredIdx;
    console.log(
      `  ✓ ${colMeta.name.padEnd(28)} ${String(docs.length).padStart(6)} docs  (${restoredIdx} custom indexes)`
    );
  }

  console.log("\n===============================================================");
  if (APPLY) {
    console.log(`✅ Restore complete: ${totalDocsRestored} docs, ${totalIndexesRestored} custom indexes.`);
  } else {
    console.log(`ℹ️  Dry-run complete: would restore ${totalDocsRestored} docs, ${totalIndexesRestored} custom indexes.`);
    console.log("   Re-run with --apply (and optionally --drop for a clean replace) to write.");
  }
  console.log("===============================================================");

  await conn.close();
}

main().catch((err) => {
  console.error("❌ Restore failed:", err);
  process.exit(1);
});
