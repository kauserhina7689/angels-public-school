import mongoose from "mongoose";

const SOURCE_URI =
  process.env.SOURCE_MONGO_URI ||
  "mongodb+srv://kauserhina7689:dbUserPassword@cluster0.klhbuqf.mongodb.net/APS?retryWrites=true&w=majority&appName=Cluster0";

const TARGET_URI =
  process.env.TARGET_MONGO_URI ||
  "mongodb+srv://Aasim:c5vO7sWF32Y1ymMF@cluster0.tgqht9x.mongodb.net/APS?retryWrites=true&w=majority";

async function cloneDatabase() {
  console.log("--------------------------------------------------");
  console.log("📦 Starting MongoDB Database Clone");
  console.log("--------------------------------------------------");
  console.log(" Source URI :", SOURCE_URI.replace(/:([^:@]+)@/, ":****@"));
  console.log(" Target URI :", TARGET_URI.replace(/:([^:@]+)@/, ":****@"));
  console.log("--------------------------------------------------");

  // Connect to Source
  console.log("⏳ Connecting to SOURCE database...");
  const sourceConn = await mongoose.createConnection(SOURCE_URI).asPromise();
  console.log("✅ Connected to SOURCE database.");

  // Connect to Target
  console.log("⏳ Connecting to TARGET database...");
  const targetConn = await mongoose.createConnection(TARGET_URI).asPromise();
  console.log("✅ Connected to TARGET database.");

  if (!sourceConn.db || !targetConn.db) {
    throw new Error("Failed to get database handle.");
  }

  // List all collections from source
  const collections = await sourceConn.db.listCollections().toArray();
  const collectionNames = collections
    .map((c) => c.name)
    .filter((name) => !name.startsWith("system."));

  console.log(`\n📋 Found ${collectionNames.length} collections to copy:`, collectionNames);

  for (const colName of collectionNames) {
    console.log(`\n🔄 Processing collection: [${colName}]`);
    const sourceCol = sourceConn.db.collection(colName);
    const targetCol = targetConn.db.collection(colName);

    const docCount = await sourceCol.countDocuments();
    console.log(`   Found ${docCount} documents in source.`);

    if (docCount === 0) {
      console.log(`   Skipping empty collection.`);
      continue;
    }

    // Fetch documents
    console.log(`   Fetching documents...`);
    const docs = await sourceCol.find({}).toArray();

    // Clear target collection first
    console.log(`   Clearing existing documents in target [${colName}]...`);
    await targetCol.deleteMany({});

    // Insert into target
    console.log(`   Inserting ${docs.length} documents into target...`);
    const result = await targetCol.insertMany(docs, { ordered: false });
    console.log(`   ✅ Inserted ${result.insertedCount} documents.`);

    // Copy Indexes (excluding default _id index)
    try {
      const indexes = await sourceCol.indexes();
      for (const idx of indexes) {
        if (idx.name === "_id_") continue;
        const { key, name, unique, sparse, expireAfterSeconds } = idx;
        console.log(`   Creating index: ${name}`);
        await targetCol.createIndex(key, {
          name,
          unique: !!unique,
          sparse: !!sparse,
          expireAfterSeconds,
        });
      }
    } catch (idxErr: any) {
      console.warn(`   ⚠️ Warning copying indexes for ${colName}:`, idxErr?.message);
    }
  }

  console.log("\n==================================================");
  console.log("🎉 Database Clone Completed Successfully!");
  console.log("==================================================");

  await sourceConn.close();
  await targetConn.close();
  process.exit(0);
}

cloneDatabase().catch((err) => {
  console.error("\n❌ Error cloning database:", err);
  process.exit(1);
});
