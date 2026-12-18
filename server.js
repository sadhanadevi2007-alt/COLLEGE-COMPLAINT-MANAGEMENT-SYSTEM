
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// ================= STUDENT SCHEMA =================

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  registerNumber: { type: String, required: true, unique: true },
  password: { type: String, required: true }
}, { timestamps: true });

const Student = mongoose.model("Student", studentSchema);


// ================= COMPLAINT SCHEMA =================

const complaintSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Student",
    required: true
  },
  title: { type: String, required: true },
  category: { type: String, required: true },
  description: { type: String, required: true },
  status: {
    type: String,
    enum: ["Pending", "In Progress", "Resolved"],
    default: "Pending"
  }
}, { timestamps: true });

const Complaint = mongoose.model("Complaint", complaintSchema);


// ================= STUDENT REGISTER =================

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, registerNumber, password } = req.body;

    if (!name || !email || !registerNumber || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    const existingStudent = await Student.findOne({
      $or: [{ email }, { registerNumber }]
    });

    if (existingStudent) {
      return res.status(400).json({
        message: "Email or Register Number already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await Student.create({
      name,
      email,
      registerNumber,
      password: hashedPassword
    });

    res.status(201).json({
      message: "Student Registered Successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: "Registration Failed",
      error: error.message
    });
  }
});


// ================= STUDENT LOGIN =================

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const student = await Student.findOne({ email });

    if (!student) {
      return res.status(401).json({
        message: "Invalid Email or Password"
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      student.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid Email or Password"
      });
    }

    res.json({
      message: "Student Login Successful",
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        registerNumber: student.registerNumber
      }
    });

  } catch (error) {
    res.status(500).json({
      message: "Student Login Failed",
      error: error.message
    });
  }
});


// ================= SUBMIT COMPLAINT =================

app.post("/api/complaints", async (req, res) => {
  try {
    const { studentId, title, category, description } = req.body;

    if (!studentId || !title || !category || !description) {
      return res.status(400).json({
        message: "All complaint fields are required"
      });
    }

    const student = await Student.findById(studentId);

    if (!student) {
      return res.status(404).json({
        message: "Student not found"
      });
    }

    await Complaint.create({
      studentId,
      title,
      category,
      description
    });

    res.status(201).json({
      message: "Complaint Submitted Successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: "Complaint Submission Failed",
      error: error.message
    });
  }
});


// ================= STUDENT COMPLAINT HISTORY =================

app.get("/api/complaints/:studentId", async (req, res) => {
  try {
    const complaints = await Complaint.find({
      studentId: req.params.studentId
    }).sort({ createdAt: -1 });

    res.json(complaints);

  } catch (error) {
    res.status(500).json({
      message: "Unable to Fetch Complaints",
      error: error.message
    });
  }
});


// ================= ADMIN LOGIN =================

app.post("/api/admin/login", (req, res) => {
  const { email, password } = req.body;

  if (
    email === process.env.ADMIN_EMAIL &&
    password === process.env.ADMIN_PASSWORD
  ) {
    const token = jwt.sign(
      { role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.json({
      message: "Admin Login Successful",
      token
    });
  }

  res.status(401).json({
    message: "Invalid Admin Email or Password"
  });
});


// ================= ADMIN AUTHENTICATION =================

const verifyAdmin = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Admin Authorization Required"
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (decoded.role !== "admin") {
      return res.status(403).json({
        message: "Access Denied"
      });
    }

    next();

  } catch (error) {
    return res.status(401).json({
      message: "Invalid or Expired Token"
    });
  }
};


// ================= ADMIN VIEW ALL COMPLAINTS =================

app.get("/api/admin/complaints", verifyAdmin, async (req, res) => {
  try {
    const complaints = await Complaint.find()
      .populate("studentId", "name email registerNumber")
      .sort({ createdAt: -1 });

    res.json(complaints);

  } catch (error) {
    res.status(500).json({
      message: "Unable to Fetch Complaints",
      error: error.message
    });
  }
});


// ================= ADMIN UPDATE STATUS =================

app.put("/api/admin/complaints/:id", verifyAdmin, async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatus = [
      "Pending",
      "In Progress",
      "Resolved"
    ];

    if (!allowedStatus.includes(status)) {
      return res.status(400).json({
        message: "Invalid Complaint Status"
      });
    }

    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!complaint) {
      return res.status(404).json({
        message: "Complaint Not Found"
      });
    }

    res.json({
      message: "Complaint Status Updated Successfully",
      complaint
    });

  } catch (error) {
    res.status(500).json({
      message: "Status Update Failed",
      error: error.message
    });
  }
});


// ================= DATABASE CONNECTION =================

const PORT = process.env.PORT || 5000;

if (!process.env.MONGO_URI) {
  console.error("MONGO_URI missing in .env");
  process.exit(1);
}

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET missing in .env");
  process.exit(1);
}

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully!");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.log("MongoDB Connection Failed:", error.message);
  });
