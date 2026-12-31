const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const XLSX = require('xlsx');
const {
  getDb,
  getNextId,
  cleanDoc,
  cleanDocs,
  seedDatabase,
  UPLOADS_DIR,
  PAPERS_DIR,
  LOGOS_DIR
} = require('./db');
const { generateSamplePdf } = require('./pdfGenerator');

const app = express();
const PORT = process.env.PORT || 4010;
const JWT_SECRET = process.env.JWT_SECRET || 'vedic-math-competition-2027-secret-key';

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Multer storage configs
const pdfStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, PAPERS_DIR),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}_${safeName}`);
  }
});
const uploadPdf = multer({
  storage: pdfStorage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});

const logoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, LOGOS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    cb(null, `custom_logo_${Date.now()}${ext}`);
  }
});
const uploadLogo = multer({
  storage: logoStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(png|jpe?g|webp|svg\+xml)$/i.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPG, WEBP, or SVG images are allowed'));
    }
  }
});

const uploadExcel = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

// Auth middleware
function requireAdmin(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.admin = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

// Helper: parse datetime-local strings in IST (+05:30) so UTC servers match India time
const COMPETITION_TZ_OFFSET = process.env.COMPETITION_TIMEZONE_OFFSET || '+05:30';
const COMPETITION_TZ = process.env.COMPETITION_TIMEZONE || 'Asia/Kolkata';

function parseCompetitionDate(dateStr) {
  if (!dateStr) return null;
  const trimmed = String(dateStr).trim();
  if (!trimmed) return null;
  // If string already has timezone info (Z or +/-HH:MM), parse directly
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
    const d = new Date(trimmed);
    return isNaN(d.getTime()) ? null : d;
  }
  // Normalize "YYYY-MM-DDTHH:mm" -> "YYYY-MM-DDTHH:mm:00+05:30"
  const withSeconds = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)
    ? `${trimmed}:00`
    : trimmed;
  const d = new Date(`${withSeconds}${COMPETITION_TZ_OFFSET}`);
  return isNaN(d.getTime()) ? null : d;
}

function formatCompetitionDate(date) {
  return date.toLocaleString('en-IN', {
    timeZone: COMPETITION_TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

// Helper: check access window
function checkAccessWindow(settings, student) {
  const now = new Date();
  const startStr = (student && student.custom_start) || settings.access_start;
  const endStr = (student && student.custom_end) || settings.access_end;

  const start = parseCompetitionDate(startStr);
  const end = parseCompetitionDate(endStr);

  if (start && now < start) {
    return {
      allowed: false,
      reason: `Competition access opens on ${formatCompetitionDate(start)} IST.`
    };
  }
  if (end && now > end) {
    return {
      allowed: false,
      reason: `Competition access window closed on ${formatCompetitionDate(end)} IST.`
    };
  }
  return { allowed: true };
}

// ============================================================
// PUBLIC ENDPOINTS
// ============================================================
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'vedic-math-competition-2027', database: 'mongodb' });
});

app.get(
  '/api/public/config',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const settings = await db.collection('settings').findOne({ id: 1 });
    res.json({
      competitionTitle: 'Vedic mathematics National level online competition 2027',
      mode: settings.mode,
      sessionTimeLimit: settings.session_time_limit,
      windowDurationDays: settings.window_duration_days,
      defaultFinalMaxChances: settings.default_final_max_chances,
      accessStart: settings.access_start,
      accessEnd: settings.access_end,
      competitionDate: settings.competition_date || '',
      competitionTime: settings.competition_time || '',
      logoUrl: settings.logo_url
    });
  })
);

// ============================================================
// ADMIN AUTH
// ============================================================
app.post(
  '/api/admin/login',
  asyncHandler(async (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    const db = getDb();
    const admin = await db.collection('admins').findOne({ username: username.trim() });
    if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
      return res.status(401).json({ error: 'Invalid admin username or password' });
    }
    const token = jwt.sign({ id: admin.id, username: admin.username, role: 'admin' }, JWT_SECRET, {
      expiresIn: '24h'
    });
    res.json({ token, admin: { id: admin.id, username: admin.username } });
  })
);

app.get('/api/admin/me', requireAdmin, (req, res) => {
  res.json({ admin: req.admin });
});

// ============================================================
// ADMIN SETTINGS & LOGO
// ============================================================
app.get(
  '/api/admin/settings',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const settings = await db.collection('settings').findOne({ id: 1 });
    res.json(cleanDoc(settings));
  })
);

app.put(
  '/api/admin/settings',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const {
      mode,
      session_time_limit,
      window_duration_days,
      default_final_max_chances,
      access_start,
      access_end,
      competition_date,
      competition_time
    } = req.body || {};

    const validMode = mode === 'final' ? 'final' : 'practice';
    const timeLimit = Math.max(1, Math.min(300, Number(session_time_limit) || 30));
    const windowDays = Math.max(1, Math.min(365, Number(window_duration_days) || 7));
    const rawDefaultChances = Number(default_final_max_chances);
    const defaultChances =
      rawDefaultChances === -1 ? -1 : Math.max(1, Math.min(5, rawDefaultChances || 1));

    const db = getDb();
    await db.collection('settings').updateOne(
      { id: 1 },
      {
        $set: {
          mode: validMode,
          session_time_limit: timeLimit,
          window_duration_days: windowDays,
          default_final_max_chances: defaultChances,
          access_start: access_start || '',
          access_end: access_end || '',
          competition_date: competition_date || '',
          competition_time: competition_time || '',
          updated_at: new Date().toISOString()
        }
      }
    );

    const updated = await db.collection('settings').findOne({ id: 1 });
    res.json(cleanDoc(updated));
  })
);

app.post(
  '/api/admin/logo',
  requireAdmin,
  uploadLogo.single('logo'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a PNG or JPG image' });
    }
    const logoUrl = `/uploads/logos/${req.file.filename}`;
    const db = getDb();
    await db.collection('settings').updateOne(
      { id: 1 },
      { $set: { logo_url: logoUrl, updated_at: new Date().toISOString() } }
    );
    res.json({ logo_url: logoUrl });
  })
);

app.delete(
  '/api/admin/logo',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const db = getDb();
    await db.collection('settings').updateOne(
      { id: 1 },
      { $set: { logo_url: null, updated_at: new Date().toISOString() } }
    );
    res.json({ logo_url: null });
  })
);

// ============================================================
// ADMIN CATEGORIES
// ============================================================
function formatCategoryName(rawName, categoryType) {
  const base = String(rawName || '')
    .trim()
    .replace(/\s*\((old|new)\)\s*$/i, '')
    .trim();
  if (!base) return '';
  if (categoryType === 'old') return `${base} (Old)`;
  if (categoryType === 'new') return `${base} (New)`;
  return base;
}

app.get(
  '/api/admin/categories',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const categories = await db.collection('categories').find({}).sort({ id: 1 }).toArray();
    const enriched = await Promise.all(
      categories.map(async (c) => {
        const [student_count, paper_count] = await Promise.all([
          db.collection('students').countDocuments({ category_name: c.name }),
          db.collection('question_papers').countDocuments({ category_name: c.name })
        ]);
        const inferredType =
          c.category_type ||
          (/\((old)\)$/i.test(c.name) ? 'old' : /\((new)\)$/i.test(c.name) ? 'new' : null);
        return {
          id: c.id,
          name: c.name,
          category_type: inferredType,
          created_at: c.created_at,
          student_count,
          paper_count
        };
      })
    );
    res.json(enriched);
  })
);

app.post(
  '/api/admin/categories',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const rawType = String(req.body?.category_type || '').toLowerCase();
    const categoryType = rawType === 'old' ? 'old' : rawType === 'new' ? 'new' : null;
    const name = formatCategoryName(req.body?.name, categoryType);
    if (!name) return res.status(400).json({ error: 'Category name is required' });
    const db = getDb();
    try {
      const id = await getNextId('categories');
      await db.collection('categories').insertOne({
        id,
        name,
        category_type: categoryType,
        created_at: new Date().toISOString()
      });
      res.status(201).json({ id, name, category_type: categoryType, student_count: 0, paper_count: 0 });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ error: 'A category with that name already exists' });
      }
      throw err;
    }
  })
);

app.put(
  '/api/admin/categories/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    const existing = await db.collection('categories').findOne({ id });
    if (!existing) return res.status(404).json({ error: 'Category not found' });

    const hasTypeInBody = req.body && Object.prototype.hasOwnProperty.call(req.body, 'category_type');
    const rawType = hasTypeInBody ? String(req.body.category_type || '').toLowerCase() : existing.category_type;
    const categoryType = rawType === 'old' ? 'old' : rawType === 'new' ? 'new' : null;
    const newName = formatCategoryName(req.body?.name ?? existing.name, categoryType);
    if (!newName) return res.status(400).json({ error: 'New category name is required' });

    const conflict = await db.collection('categories').findOne({ name: newName, id: { $ne: id } });
    if (conflict) return res.status(409).json({ error: 'A category with that name already exists' });

    await Promise.all([
      db.collection('categories').updateOne({ id }, { $set: { name: newName, category_type: categoryType } }),
      db.collection('students').updateMany({ category_name: existing.name }, { $set: { category_name: newName } }),
      db.collection('question_papers').updateMany({ category_name: existing.name }, { $set: { category_name: newName } }),
      db.collection('attendance').updateMany({ category_name: existing.name }, { $set: { category_name: newName } })
    ]);

    res.json({ id, name: newName, category_type: categoryType });
  })
);

app.delete(
  '/api/admin/categories/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    const existing = await db.collection('categories').findOne({ id });
    if (!existing) return res.status(404).json({ error: 'Category not found' });

    await db.collection('categories').deleteOne({ id });
    res.json({ deleted: true, id });
  })
);

// ============================================================
// ADMIN QUESTION PAPERS
// ============================================================
app.get(
  '/api/admin/papers',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const papers = await db.collection('question_papers').find({}).sort({ id: 1 }).toArray();
    res.json(cleanDocs(papers));
  })
);

app.post(
  '/api/admin/papers',
  requireAdmin,
  uploadPdf.single('pdf'),
  asyncHandler(async (req, res) => {
    try {
      const title = String(req.body?.title || '').trim();
      const mode = req.body?.mode === 'final' ? 'final' : 'practice';
      const categoryName = String(req.body?.category_name || '').trim();

      if (!title) return res.status(400).json({ error: 'Paper Title is required' });
      if (!categoryName) return res.status(400).json({ error: 'Category is required' });

      let fileName;
      let filePath;

      if (req.file) {
        fileName = req.file.originalname;
        filePath = `/uploads/papers/${req.file.filename}`;
      } else {
        const slug = title.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'Question_Paper';
        const generatedFilename = `${Date.now()}_${slug}.pdf`;
        fileName = `${slug}.pdf`;
        const diskPath = path.join(PAPERS_DIR, generatedFilename);
        await generateSamplePdf(diskPath, {
          title,
          category: categoryName,
          mode,
          fileName
        });
        filePath = `/uploads/papers/${generatedFilename}`;
      }

      const db = getDb();
      // If final mode, deactivate any existing final paper for this category
      if (mode === 'final') {
        await db.collection('question_papers').updateMany(
          { mode: 'final', category_name: categoryName },
          { $set: { is_active: 0 } }
        );
      }

      const id = await getNextId('question_papers');
      const doc = {
        id,
        title,
        mode,
        category_name: categoryName,
        file_name: fileName,
        file_path: filePath,
        is_active: 1,
        created_at: new Date().toISOString()
      };
      await db.collection('question_papers').insertOne(doc);

      res.status(201).json(cleanDoc(doc));
    } catch (err) {
      res.status(500).json({ error: err.message || 'Failed to publish paper' });
    }
  })
);

app.patch(
  '/api/admin/papers/:id/activate',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    const paper = await db.collection('question_papers').findOne({ id });
    if (!paper) return res.status(404).json({ error: 'Paper not found' });

    if (paper.mode === 'final') {
      await db.collection('question_papers').updateMany(
        { mode: 'final', category_name: paper.category_name },
        { $set: { is_active: 0 } }
      );
    }
    await db.collection('question_papers').updateOne({ id }, { $set: { is_active: 1 } });
    const updated = await db.collection('question_papers').findOne({ id });
    res.json(cleanDoc(updated));
  })
);

app.delete(
  '/api/admin/papers/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    const paper = await db.collection('question_papers').findOne({ id });
    if (!paper) return res.status(404).json({ error: 'Paper not found' });

    await db.collection('question_papers').deleteOne({ id });
    const diskPath = path.join(__dirname, paper.file_path.replace(/^\//, ''));
    if (fs.existsSync(diskPath)) {
      try { fs.unlinkSync(diskPath); } catch {}
    }
    res.json({ deleted: true, id });
  })
);

// ============================================================
// ADMIN STUDENTS
// ============================================================
app.get(
  '/api/admin/students',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim();
    const db = getDb();
    const settings = await db.collection('settings').findOne({ id: 1 });

    const filter = {};
    if (category && category !== 'all') {
      filter.category_name = category;
    }
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { roll_no: regex },
        { name: regex },
        { contact_person: regex },
        { place: regex }
      ];
    }

    const [students, totalCount, papers] = await Promise.all([
      db.collection('students').find(filter).sort({ id: 1 }).toArray(),
      db.collection('students').countDocuments(),
      db.collection('question_papers').find({}).sort({ id: 1 }).toArray()
    ]);

    const cleanPapers = cleanDocs(papers);
    const enriched = cleanDocs(students).map((s) => {
      let allotted = null;
      if (settings.mode === 'final') {
        allotted =
          cleanPapers.find((p) => p.category_name === s.category_name && p.mode === 'final' && p.is_active === 1) ||
          cleanPapers.find((p) => p.category_name === s.category_name && p.mode === 'final') ||
          null;
      } else {
        allotted = cleanPapers.find((p) => p.category_name === s.category_name && p.mode === 'practice') || null;
      }
      return {
        ...s,
        allotted_paper: allotted
      };
    });

    res.json({ students: enriched, totalCount });
  })
);

app.post(
  '/api/admin/students',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { roll_no, name, contact_person, place, category_name, custom_start, custom_end } = req.body || {};
    if (!roll_no || !name || !category_name) {
      return res.status(400).json({ error: 'Roll No, Student Name, and Category are required' });
    }
    const db = getDb();
    const settings = await db.collection('settings').findOne({ id: 1 });
    try {
      const id = await getNextId('students');
      const doc = {
        id,
        roll_no: String(roll_no).trim(),
        name: String(name).trim(),
        contact_person: String(contact_person || '').trim(),
        place: String(place || '').trim(),
        category_name: String(category_name).trim(),
        final_chances_used: 0,
        final_max_chances: settings.default_final_max_chances || 1,
        custom_start: custom_start || null,
        custom_end: custom_end || null,
        created_at: new Date().toISOString()
      };
      await db.collection('students').insertOne(doc);
      res.status(201).json(cleanDoc(doc));
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ error: `Roll No "${roll_no}" already exists` });
      }
      throw err;
    }
  })
);

app.put(
  '/api/admin/students/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    const existing = await db.collection('students').findOne({ id });
    if (!existing) return res.status(404).json({ error: 'Student not found' });

    const { roll_no, name, contact_person, place, category_name, custom_start, custom_end } = req.body || {};
    if (!roll_no || !name || !category_name) {
      return res.status(400).json({ error: 'Roll No, Student Name, and Category are required' });
    }

    try {
      await db.collection('students').updateOne(
        { id },
        {
          $set: {
            roll_no: String(roll_no).trim(),
            name: String(name).trim(),
            contact_person: String(contact_person || '').trim(),
            place: String(place || '').trim(),
            category_name: String(category_name).trim(),
            custom_start: custom_start || null,
            custom_end: custom_end || null
          }
        }
      );
      const updated = await db.collection('students').findOne({ id });
      res.json(cleanDoc(updated));
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ error: `Roll No "${roll_no}" already exists` });
      }
      throw err;
    }
  })
);

app.patch(
  '/api/admin/students/:id/chances',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    const student = await db.collection('students').findOne({ id });
    if (!student) return res.status(404).json({ error: 'Student not found' });

    let newMax = student.final_max_chances;
    let newUsed = student.final_chances_used;

    if (req.body?.action === 'increment') {
      if (student.final_max_chances !== -1) {
        newMax = Math.min(5, student.final_max_chances + 1);
      }
    } else if (req.body?.action === 'grant5') {
      newMax = 5;
    } else if (req.body?.action === 'unlimited') {
      newMax = -1;
    } else if (req.body?.action === 'reset_used') {
      newUsed = 0;
    } else if (req.body?.final_max_chances !== undefined) {
      const rawMax = Number(req.body.final_max_chances);
      newMax = rawMax === -1 ? -1 : Math.max(1, Math.min(5, rawMax || 1));
    }

    await db.collection('students').updateOne(
      { id },
      { $set: { final_max_chances: newMax, final_chances_used: newUsed } }
    );
    const updated = await db.collection('students').findOne({ id });
    res.json(cleanDoc(updated));
  })
);

app.delete(
  '/api/admin/students/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    await db.collection('students').deleteOne({ id });
    res.json({ deleted: true, id });
  })
);

app.post(
  '/api/admin/students/bulk-delete',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : [];
    if (ids.length === 0) return res.json({ deleted: 0 });
    const db = getDb();
    await db.collection('students').deleteMany({ id: { $in: ids } });
    res.json({ deleted: ids.length });
  })
);

app.delete(
  '/api/admin/students',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const db = getDb();
    await db.collection('students').deleteMany({});
    res.json({ cleared: true });
  })
);

app.get('/api/admin/students/template', requireAdmin, (_req, res) => {
  const rows = [
    {
      'Roll No': 'VM2027-002',
      'Student Name': 'Diya Krishnan',
      'Contact Person': 'Suresh Krishnan',
      Place: 'Bengaluru',
      Category: 'Category A',
      'Custom Start': '',
      'Custom End': ''
    },
    {
      'Roll No': 'VM2027-003',
      'Student Name': 'Rohan Verma',
      'Contact Person': 'Anita Verma',
      Place: 'Mumbai',
      Category: 'Category B',
      'Custom Start': '',
      'Custom End': ''
    }
  ];
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Students');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader('Content-Disposition', 'attachment; filename="Students_Import_Template_2027.xlsx"');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
});

app.post(
  '/api/admin/students/import',
  requireAdmin,
  uploadExcel.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'Please upload an Excel (.xlsx) or CSV file' });

    try {
      const wb = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = wb.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });

      const db = getDb();
      const settings = await db.collection('settings').findOne({ id: 1 });
      const defaultChances = settings.default_final_max_chances || 1;
      const firstCat = await db.collection('categories').find({}).sort({ id: 1 }).limit(1).toArray();
      const defaultCat = firstCat[0]?.name || 'Category A';

      let imported = 0;
      let updated = 0;
      let skipped = 0;

      for (const raw of rows) {
        const getVal = (keys) => {
          for (const k of Object.keys(raw)) {
            const norm = k.toLowerCase().replace(/[^a-z0-9]/g, '');
            if (keys.includes(norm)) return String(raw[k] ?? '').trim();
          }
          return '';
        };

        const rollNo = getVal(['rollno', 'rollnumber', 'roll', 'id']);
        const name = getVal(['studentname', 'name', 'participant', 'participantname']);
        const contact = getVal(['contactperson', 'parent', 'guardian', 'contact', 'teacher']);
        const place = getVal(['place', 'city', 'location', 'center']);
        const category = getVal(['category', 'categorypaper', 'level', 'group']) || defaultCat;
        const customStart = getVal(['customstart', 'start', 'startdate']) || null;
        const customEnd = getVal(['customend', 'end', 'enddate']) || null;

        if (!rollNo || !name) {
          skipped++;
          continue;
        }

        const catExists = await db.collection('categories').findOne({ name: category });
        if (!catExists) {
          try {
            await db.collection('categories').insertOne({
              id: await getNextId('categories'),
              name: category,
              created_at: new Date().toISOString()
            });
          } catch (err) {
            if (err.code !== 11000) throw err;
          }
        }

        const existing = await db.collection('students').findOne({ roll_no: rollNo });
        if (existing) {
          await db.collection('students').updateOne(
            { id: existing.id },
            {
              $set: {
                name,
                contact_person: contact,
                place,
                category_name: category,
                custom_start: customStart,
                custom_end: customEnd
              }
            }
          );
          updated++;
        } else {
          await db.collection('students').insertOne({
            id: await getNextId('students'),
            roll_no: rollNo,
            name,
            contact_person: contact,
            place,
            category_name: category,
            final_chances_used: 0,
            final_max_chances: defaultChances,
            custom_start: customStart,
            custom_end: customEnd,
            created_at: new Date().toISOString()
          });
          imported++;
        }
      }

      res.json({ imported, updated, skipped, total: rows.length });
    } catch (err) {
      res.status(400).json({ error: `Failed to parse Excel file: ${err.message}` });
    }
  })
);

// ============================================================
// ADMIN ATTENDANCE
// ============================================================
app.get(
  '/api/admin/attendance',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const records = await db.collection('attendance').find({}).sort({ id: -1 }).toArray();
    res.json(cleanDocs(records));
  })
);

app.delete(
  '/api/admin/attendance/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    await db.collection('attendance').deleteOne({ id });
    res.json({ deleted: true, id });
  })
);

app.post(
  '/api/admin/attendance/bulk-delete',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : [];
    if (ids.length === 0) return res.json({ deleted: 0 });
    const db = getDb();
    await db.collection('attendance').deleteMany({ id: { $in: ids } });
    res.json({ deleted: ids.length });
  })
);

app.delete(
  '/api/admin/attendance',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const db = getDb();
    await db.collection('attendance').deleteMany({});
    res.json({ cleared: true });
  })
);

app.get(
  '/api/admin/attendance/export',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const records = await db.collection('attendance').find({}).sort({ id: -1 }).toArray();
    const rows = records.map((r) => ({
      'Roll No': r.roll_no,
      'Student Name': r.student_name,
      Category: r.category_name,
      'Question Paper': r.paper_title,
      Mode: String(r.mode).toUpperCase(),
      Status: r.status,
      Warnings: r.warnings || 0,
      'Date & Time': new Date(r.ended_at || r.started_at).toLocaleString(),
      'Duration (Sec)': r.duration_seconds || 0
    }));

    const ws = XLSX.utils.json_to_sheet(
      rows.length
        ? rows
        : [{ 'Roll No': '', 'Student Name': '', Category: '', 'Question Paper': '', Mode: '', Status: '', Warnings: '', 'Date & Time': '', 'Duration (Sec)': '' }]
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Attendance');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename="Vedic_Math_Attendance_2027.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
  })
);

// ============================================================
// STUDENT PORTAL ENDPOINTS
// ============================================================
app.post(
  '/api/student/login',
  asyncHandler(async (req, res) => {
    const rollNo = String(req.body?.rollNo || '').trim();
    const studentName = String(req.body?.studentName || '').trim();
    if (!rollNo) return res.status(400).json({ error: 'Please enter your Roll Number' });

    const db = getDb();
    const student = await db
      .collection('students')
      .findOne({ roll_no: { $regex: new RegExp(`^${escapeRegex(rollNo)}$`, 'i') } });
    if (!student) {
      return res.status(404).json({ error: `Roll Number "${rollNo}" was not found in the competition database.` });
    }

    if (studentName) {
      const normalize = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
      if (normalize(student.name) !== normalize(studentName)) {
        return res.status(401).json({
          error: 'Student Name does not match this Roll Number. Please check and try again.'
        });
      }
    }

    const settings = await db.collection('settings').findOne({ id: 1 });
    const access = checkAccessWindow(settings, student);
    if (!access.allowed) {
      return res.status(403).json({ error: access.reason });
    }

    let papers = [];
    if (settings.mode === 'final') {
      papers = await db
        .collection('question_papers')
        .find({ category_name: student.category_name, mode: 'final', is_active: 1 })
        .sort({ id: -1 })
        .limit(1)
        .toArray();
      if (papers.length === 0) {
        papers = await db
          .collection('question_papers')
          .find({ category_name: student.category_name, mode: 'final' })
          .sort({ id: -1 })
          .limit(1)
          .toArray();
      }
    } else {
      papers = await db
        .collection('question_papers')
        .find({ category_name: student.category_name, mode: 'practice' })
        .sort({ id: 1 })
        .toArray();
    }

    res.json({
      student: cleanDoc(student),
      settings: {
        mode: settings.mode,
        sessionTimeLimit: settings.session_time_limit,
        accessStart: student.custom_start || settings.access_start,
        accessEnd: student.custom_end || settings.access_end,
        logoUrl: settings.logo_url
      },
      papers: cleanDocs(papers)
    });
  })
);

app.post(
  '/api/student/session/start',
  asyncHandler(async (req, res) => {
    const { rollNo, paperId } = req.body || {};
    const db = getDb();
    const student = await db
      .collection('students')
      .findOne({ roll_no: { $regex: new RegExp(`^${escapeRegex(String(rollNo || '').trim())}$`, 'i') } });
    if (!student) return res.status(404).json({ error: 'Student not found' });

    const settings = await db.collection('settings').findOne({ id: 1 });
    const access = checkAccessWindow(settings, student);
    if (!access.allowed) return res.status(403).json({ error: access.reason });

    const paper = await db.collection('question_papers').findOne({ id: Number(paperId) });
    if (!paper) return res.status(404).json({ error: 'Question paper not found' });

    if (settings.mode === 'final') {
      if (student.final_max_chances !== -1 && student.final_chances_used >= student.final_max_chances) {
        return res.status(403).json({
          error: `You have used all ${student.final_max_chances} allowed Final Mode chance(s). Contact the administrator for additional chances.`
        });
      }
      await db.collection('students').updateOne(
        { id: student.id },
        { $inc: { final_chances_used: 1 } }
      );
    }

    const startedAt = new Date().toISOString();
    const sessionId = await getNextId('attendance');
    await db.collection('attendance').insertOne({
      id: sessionId,
      roll_no: student.roll_no,
      student_name: student.name,
      category_name: student.category_name,
      paper_title: paper.title,
      mode: settings.mode,
      status: 'In Progress',
      warnings: 0,
      started_at: startedAt,
      ended_at: null,
      duration_seconds: 0
    });

    const updatedStudent = await db.collection('students').findOne({ id: student.id });

    res.status(201).json({
      sessionId,
      startedAt,
      durationMinutes: settings.session_time_limit,
      paper: cleanDoc(paper),
      student: cleanDoc(updatedStudent)
    });
  })
);

app.post(
  '/api/student/session/warning',
  asyncHandler(async (req, res) => {
    const { sessionId } = req.body || {};
    const id = Number(sessionId);
    if (!id) return res.status(400).json({ error: 'sessionId is required' });

    const db = getDb();
    const record = await db.collection('attendance').findOne({ id });
    if (!record) return res.status(404).json({ error: 'Session not found' });

    await db.collection('attendance').updateOne({ id }, { $inc: { warnings: 1 } });
    const updated = await db.collection('attendance').findOne({ id });
    res.json({ sessionId: id, warnings: updated.warnings || 0 });
  })
);

app.post(
  '/api/student/session/finish',
  asyncHandler(async (req, res) => {
    const { sessionId, status, warnings } = req.body || {};
    const validStatuses = ['Completed', 'Exited', 'Time Up'];
    const finalStatus = validStatuses.includes(status) ? status : 'Completed';

    const db = getDb();
    const record = await db.collection('attendance').findOne({ id: Number(sessionId) });
    if (!record) return res.status(404).json({ error: 'Session not found' });

    const endedAt = new Date().toISOString();
    const durationSeconds = Math.max(
      0,
      Math.round((new Date(endedAt).getTime() - new Date(record.started_at).getTime()) / 1000)
    );
    const finalWarnings = Math.max(Number(record.warnings) || 0, Number(warnings) || 0);

    await db.collection('attendance').updateOne(
      { id: record.id },
      {
        $set: {
          status: finalStatus,
          ended_at: endedAt,
          duration_seconds: durationSeconds,
          warnings: finalWarnings
        }
      }
    );

    const updated = await db.collection('attendance').findOne({ id: record.id });
    res.json(cleanDoc(updated));
  })
);

// Serve built frontend in production if it exists
const FRONTEND_DIST = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(FRONTEND_DIST, 'index.html'));
  });
}

// Error handler
app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || 'Unexpected server error' });
});

seedDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Vedic Math Competition 2027 backend running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
