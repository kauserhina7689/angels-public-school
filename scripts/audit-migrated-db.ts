import mongoose from "mongoose";

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb+srv://friendscircle7861:JCWdQrUFi4vPpxVH@cluster0.tgqht9x.mongodb.net/APS?retryWrites=true&w=majority&appName=Cluster0";

async function auditDatabase() {
  console.log("Connecting to target database:", MONGO_URI.replace(/:([^:@]+)@/, ":****@"));
  const conn = await mongoose.createConnection(MONGO_URI).asPromise();
  console.log("Connected successfully!\n");

  const db = conn.db;
  if (!db) throw new Error("No database handle");

  const collections = await db.listCollections().toArray();
  const summary: any = {};

  for (const col of collections) {
    const name = col.name;
    const c = db.collection(name);
    const count = await c.countDocuments();
    const sample = await c.find({}).limit(2).toArray();
    const indexes = await c.indexes();

    const allKeys = new Set<string>();
    sample.forEach((doc) => Object.keys(doc).forEach((k) => allKeys.add(k)));

    summary[name] = {
      count,
      fields: Array.from(allKeys),
      sampleDoc: sample[0]
        ? Object.fromEntries(
            Object.entries(sample[0]).map(([k, v]) => [
              k,
              k.toLowerCase().includes("password") ? "[HASH]" : v,
            ])
          )
        : null,
      indexes: indexes.map((i) => i.name),
    };
  }

  console.log("=== COLLECTION SUMMARY ===");
  for (const [name, info] of Object.entries(summary) as any) {
    console.log(`\n📁 Collection: ${name} (${info.count} documents)`);
    console.log(`   Fields: ${info.fields.join(", ")}`);
    console.log(`   Indexes: ${info.indexes.join(", ")}`);
    if (info.sampleDoc) {
      console.log(`   Sample:`, JSON.stringify(info.sampleDoc, null, 2));
    }
  }

  await conn.close();
}

auditDatabase().catch((e) => {
  console.error("Audit error:", e);
  process.exit(1);
});
