const twilio = require("twilio");
const nodemailer = require("nodemailer");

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

const multer = require("multer");
const express = require("express");
const router = express.Router();
const db = require("../models/db");

// ================= STORAGE =================
const storage = multer.diskStorage({
  destination: "uploads/", // must match server.js
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage });

// ================= UPLOAD IMAGE =================
router.post("/upload", upload.single("image"), (req, res) => {
  console.log("UPLOAD ROUTE HIT");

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

  // ADD THIS VALIDATION (IMPORTANT)
  if (!job_number) {
    return res.status(400).send("Job number required");
  }

  db.run(
    `INSERT INTO jobs (job_number, status, notes, data)
     VALUES (?, ?, ?, ?)`,
    [job_number, status, notes, JSON.stringify(data)],
    function (err) {
      if (err) return res.status(500).send(err);

      res.send({ id: this.lastID });
    },
  );
});

// ================= GET JOB =================
try {
  const rows = db
    .prepare(
      `
      SELECT * FROM jobs 
      WHERE job_number = ? 
      ORDER BY created_at DESC
    `,
    )
    .all(req.params.job_number);

  const parsed = rows.map((row) => ({
    ...row,
    data: JSON.parse(row.data || "{}"),
  }));

  res.json(parsed);
} catch (err) {
  res.status(500).send(err.message);
}

// GET ALL JOBS (ADMIN)

try {
  const rows = db
    .prepare(
      `
      SELECT * FROM jobs
      WHERE id IN (
        SELECT MAX(id) FROM jobs GROUP BY job_number
      )
      ORDER BY created_at DESC
    `,
    )
    .all();

  const parsed = rows.map((row) => ({
    ...row,
    data: JSON.parse(row.data || "{}"),
  }));

  res.json(parsed);
} catch (err) {
  res.status(500).send(err.message);
}

router.post("/approve/:id", (req, res) => {
  db.run(
    `UPDATE jobs SET status='Approved' WHERE id=?`,
    [req.params.id],
    function (err) {
      if (err) return res.status(500).send(err);
      res.send({ success: true });
    },
  );
});

router.put("/:id", (req, res) => {
  const { status } = req.body;
  const id = req.params.id;

  db.run(
    "UPDATE jobs SET status = ? WHERE id = ?",
    [status, id],
    function (err) {
      if (err) return res.status(500).json(err);
      res.json({ message: "Updated" });
    },
  );
});

module.exports = router;
