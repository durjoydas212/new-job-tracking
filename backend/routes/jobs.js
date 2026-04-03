const twilio = require("twilio");
const nodemailer = require("nodemailer");
const multer = require("multer");
const express = require("express");
const router = express.Router();
const db = require("../models/db");

// TWILIO
const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);

// EMAIL
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ================= STORAGE =================
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

// ================= UPLOAD IMAGE =================
router.post("/upload", upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).send("No file uploaded");
  }

  res.send({
    url: `/uploads/${req.file.filename}`,
  });
});

// ================= CREATE JOB =================
router.post("/", (req, res) => {
  const { job_number, status, notes, data } = req.body;

  if (!job_number) {
    return res.status(400).send("Job number required");
  }

  db.prepare(
    `INSERT INTO jobs (job_number, status, notes, data)
     VALUES (?, ?, ?, ?)`
  ).run(job_number, status, notes, JSON.stringify(data));

  res.send({ success: true });
});

// ================= GET JOB =================
router.get("/:job_number", (req, res) => {
  try {
    const rows = db
      .prepare(`
        SELECT * FROM jobs 
        WHERE job_number = ? 
        ORDER BY created_at DESC
      `)
      .all(req.params.job_number);

    const parsed = rows.map((row) => ({
      ...row,
      data: JSON.parse(row.data || "{}"),
    }));

    res.json(parsed);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// ================= GET ALL JOBS (ADMIN) =================
router.get("/", (req, res) => {
  try {
    const rows = db
      .prepare(`
        SELECT * FROM jobs
        WHERE id IN (
          SELECT MAX(id) FROM jobs GROUP BY job_number
        )
        ORDER BY created_at DESC
      `)
      .all();

    const parsed = rows.map((row) => ({
      ...row,
      data: JSON.parse(row.data || "{}"),
    }));

    res.json(parsed);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// ================= APPROVE =================
router.post("/approve/:id", (req, res) => {
  db.prepare(`UPDATE jobs SET status='Approved' WHERE id=?`)
    .run(req.params.id);

  res.send({ success: true });
});

// ================= UPDATE =================
router.put("/:id", (req, res) => {
  const { status } = req.body;

  db.prepare(`UPDATE jobs SET status = ? WHERE id = ?`)
    .run(status, req.params.id);

  res.json({ message: "Updated" });
});

module.exports = router;