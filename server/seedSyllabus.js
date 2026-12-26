import "dotenv/config";
import mongoose from "mongoose";
import { SyllabusResource } from "./src/models.js";
import { buildFullSyllabusCatalog } from "./src/syllabusCatalog.js";

const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/schoolsphere";
await mongoose.connect(uri);
console.log("Connected to MongoDB database:", mongoose.connection.name);

const catalog = buildFullSyllabusCatalog();

// Verify every syllabus sums strictly to 100%
for (const entry of catalog) {
  const total = entry.units.reduce((s, u) => s + Number(u.weightage || 0), 0);
  if (total !== 100) {
    throw new Error(`Weightage error for ${entry.courseCode}: ${total}% !== 100%`);
  }
}

await SyllabusResource.deleteMany({});
await SyllabusResource.insertMany(catalog);

const counts = {};
for (const item of catalog) {
  counts[item.className] = (counts[item.className] || 0) + 1;
}
console.log(`Seeded ${catalog.length} structured syllabi across JKG–Class 12:`);
console.table(counts);

await mongoose.disconnect();
process.exit(0);
