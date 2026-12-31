const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
const { generateSamplePdf } = require('./pdfGenerator');

const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const PAPERS_DIR = path.join(UPLOADS_DIR, 'papers');
const LOGOS_DIR = path.join(UPLOADS_DIR, 'logos');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(PAPERS_DIR, { recursive: true });
fs.mkdirSync(LOGOS_DIR, { recursive: true });

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  throw new Error('MONGODB_URI is not set in environment variables (.env)');
}

let client;
let dbInstance;

function getDb() {
  if (!dbInstance) {
    throw new Error('Database not connected. Call connectDatabase() first.');
  }
  return dbInstance;
}

function cleanDoc(doc) {
  if (!doc) return null;
  const { _id, ...rest } = doc;
  return rest;
}

function cleanDocs(docs) {
  return docs.map(cleanDoc);
}

async function getNextId(sequenceName) {
  const res = await getDb()
    .collection('counters')
    .findOneAndUpdate(
      { _id: sequenceName },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: 'after' }
    );
  return res.seq;
}

async function connectDatabase() {
  if (dbInstance) return dbInstance;
  client = new MongoClient(MONGODB_URI);
  await client.connect();
  dbInstance = client.db();

  // Create indexes matching previous SQLite constraints
  await Promise.all([
    dbInstance.collection('admins').createIndex({ username: 1 }, { unique: true }),
    dbInstance.collection('admins').createIndex({ id: 1 }, { unique: true }),
    dbInstance.collection('settings').createIndex({ id: 1 }, { unique: true }),
    dbInstance.collection('categories').createIndex({ name: 1 }, { unique: true }),
    dbInstance.collection('categories').createIndex({ id: 1 }, { unique: true }),
    dbInstance.collection('question_papers').createIndex({ id: 1 }, { unique: true }),
    dbInstance.collection('students').createIndex({ roll_no: 1 }, { unique: true }),
    dbInstance.collection('students').createIndex({ id: 1 }, { unique: true }),
    dbInstance.collection('attendance').createIndex({ id: 1 }, { unique: true })
  ]);

  console.log(`Connected to MongoDB database: ${dbInstance.databaseName}`);
  return dbInstance;
}

async function seedDatabase() {
  const db = await connectDatabase();
  const nowIso = () => new Date().toISOString();

  // 1. Seed default admin
  const adminCount = await db.collection('admins').countDocuments();
  if (adminCount === 0) {
    const hash = bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'admin2027', 10);
    await db.collection('admins').insertOne({
      id: await getNextId('admins'),
      username: process.env.ADMIN_USERNAME || 'admin',
      password_hash: hash,
      created_at: nowIso()
    });
  }

  // 2. Seed default settings
  const settingsRow = await db.collection('settings').findOne({ id: 1 });
  if (!settingsRow) {
    const now = new Date();
    const start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 8 * 24 * 60 * 60 * 1000);
    const toLocalIso = (d) => {
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };
    await db.collection('settings').insertOne({
      id: 1,
      mode: 'practice',
      session_time_limit: 30,
      window_duration_days: 7,
      default_final_max_chances: 1,
      access_start: toLocalIso(start),
      access_end: toLocalIso(end),
      competition_date: '',
      competition_time: '',
      logo_url: null,
      updated_at: nowIso()
    });
  }

  // 3. Seed default categories
  const catCount = await db.collection('categories').countDocuments();
  if (catCount === 0) {
    for (const name of ['Category A', 'Category B']) {
      await db.collection('categories').insertOne({
        id: await getNextId('categories'),
        name,
        created_at: nowIso()
      });
    }
  }

  // 4. Seed default question papers
  const paperCount = await db.collection('question_papers').countDocuments();
  if (paperCount === 0) {
    const seededPapers = [
      {
        title: 'Practice Set 1 — Nikhilam & Ekadhikena Purvena',
        mode: 'practice',
        category_name: 'Category A',
        file_name: 'Practice_Set_1_CatA.pdf',
        is_active: 1
      },
      {
        title: 'Practice Set 2 — Urdhva Tiryagbhyam',
        mode: 'practice',
        category_name: 'Category A',
        file_name: 'Practice_Set_2_CatA.pdf',
        is_active: 1
      },
      {
        title: 'FINAL Competition Paper 2027 — Category A',
        mode: 'final',
        category_name: 'Category A',
        file_name: 'Final_2027_CatA.pdf',
        is_active: 1
      },
      {
        title: 'Practice Set 1 — Rapid Squares & Addition',
        mode: 'practice',
        category_name: 'Category B',
        file_name: 'Practice_Set_1_CatB.pdf',
        is_active: 1
      }
    ];

    for (const p of seededPapers) {
      const diskPath = path.join(PAPERS_DIR, p.file_name);
      if (!fs.existsSync(diskPath)) {
        await generateSamplePdf(diskPath, {
          title: p.title,
          category: p.category_name,
          mode: p.mode,
          fileName: p.file_name
        });
      }
      await db.collection('question_papers').insertOne({
        id: await getNextId('question_papers'),
        title: p.title,
        mode: p.mode,
        category_name: p.category_name,
        file_name: p.file_name,
        file_path: `/uploads/papers/${p.file_name}`,
        is_active: p.is_active,
        created_at: nowIso()
      });
    }
  } else {
    const existingPapers = await db.collection('question_papers').find({}).toArray();
    for (const p of existingPapers) {
      const diskPath = path.join(__dirname, p.file_path.replace(/^\//, ''));
      if (!fs.existsSync(diskPath)) {
        await generateSamplePdf(diskPath, {
          title: p.title,
          category: p.category_name,
          mode: p.mode,
          fileName: p.file_name
        });
      }
    }
  }

  // 5. Seed default student
  const studentCount = await db.collection('students').countDocuments();
  if (studentCount === 0) {
    await db.collection('students').insertOne({
      id: await getNextId('students'),
      roll_no: 'VM2027-001',
      name: 'Aarav Sharma',
      contact_person: 'Rajesh Sharma',
      place: 'Chennai',
      category_name: 'Category A',
      final_chances_used: 0,
      final_max_chances: 1,
      custom_start: null,
      custom_end: null,
      created_at: nowIso()
    });
  }
}

module.exports = {
  connectDatabase,
  getDb,
  getNextId,
  cleanDoc,
  cleanDocs,
  seedDatabase,
  UPLOADS_DIR,
  PAPERS_DIR,
  LOGOS_DIR
};
