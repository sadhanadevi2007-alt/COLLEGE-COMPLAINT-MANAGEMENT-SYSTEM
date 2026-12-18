
import React, { useState } from "react";
import "./App.css";

function App() {
  const [page, setPage] = useState("login");
  const [role, setRole] = useState("student");
  const [message, setMessage] = useState("");
  const [student, setStudent] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [adminToken, setAdminToken] = useState("");

  // STUDENT REGISTER
  const handleRegister = async (e) => {
    e.preventDefault();
    const form = e.target;

    const studentData = {
      name: form.name.value,
      email: form.email.value,
      registerNumber: form.registerNumber.value,
      password: form.password.value
    };

    try {
      const response = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(studentData)
      });

      const data = await response.json();
      setMessage(data.message);

      if (response.ok) {
        form.reset();
        setPage("login");
      }
    } catch {
      setMessage("Server connection failed!");
    }
  };

  // STUDENT LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();
    const form = e.target;

    try {
      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email.value,
          password: form.password.value
        })
      });

      const data = await response.json();

      if (response.ok) {
        setStudent(data.student);
        setMessage("");
        setPage("dashboard");
        loadComplaints(data.student.id);
      } else {
        setMessage(data.message || "Student login failed!");
      }
    } catch {
      setMessage("Server connection failed!");
    }
  };

  // ADMIN LOGIN
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    const form = e.target;

    try {
      const response = await fetch("http://localhost:5000/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email.value,
          password: form.password.value
        })
      });

      const data = await response.json();

      if (response.ok && data.token) {
        setAdminToken(data.token);
        setMessage("");
        setPage("adminDashboard");
        loadAllComplaints(data.token);
      } else {
        setMessage(data.message || "Admin login failed!");
      }
    } catch {
      setMessage("Admin server connection failed!");
    }
  };

  // LOAD STUDENT COMPLAINTS
  const loadComplaints = async (studentId) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/complaints/${studentId}`
      );

      const data = await response.json();

      if (response.ok) {
        setComplaints(data);
      }
    } catch {
      setMessage("Unable to load complaints");
    }
  };

  // SUBMIT COMPLAINT
  const handleComplaint = async (e) => {
    e.preventDefault();
    const form = e.target;

    try {
      const response = await fetch("http://localhost:5000/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: student.id,
          title: form.title.value,
          category: form.category.value,
          description: form.description.value
        })
      });

      const data = await response.json();
      setMessage(data.message);

      if (response.ok) {
        form.reset();
        await loadComplaints(student.id);
        setPage("complaints");
      }
    } catch {
      setMessage("Complaint submission failed!");
    }
  };

  // LOAD ALL COMPLAINTS FOR ADMIN
  const loadAllComplaints = async (token) => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/admin/complaints",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (response.ok) {
        setComplaints(Array.isArray(data) ? data : data.complaints || []);
      } else {
        setMessage(data.message || "Unable to load complaints");
      }
    } catch {
      setMessage("Unable to connect to admin server");
    }
  };

  // ADMIN UPDATE COMPLAINT STATUS
  const updateStatus = async (complaintId, status) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/admin/complaints/${complaintId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMessage("Complaint status updated!");
        await loadAllComplaints(adminToken);
      } else {
        setMessage(data.message || "Status update failed");
      }
    } catch {
      setMessage("Unable to update status");
    }
  };

  // LOGOUT
  const handleLogout = () => {
    setStudent(null);
    setAdminToken("");
    setComplaints([]);
    setRole("student");
    setPage("login");
    setMessage("");
  };

  // LOGIN / REGISTER / ADMIN LOGIN
  if (!student && !adminToken) {
    return (
      <div className="container">
        <div className="form-box">
          <h1>College Complaint Portal</h1>
          <p>Welcome! Manage your complaints easily.</p>

          <div className="tabs">
            <button type="button" onClick={() => {
              setRole("student");
              setPage("login");
              setMessage("");
            }}>
              Student
            </button>

            <button type="button" onClick={() => {
              setRole("admin");
              setPage("adminLogin");
              setMessage("");
            }}>
              Admin
            </button>
          </div>

          {role === "student" && (
            <>
              <div className="tabs">
                <button type="button" onClick={() => {
                  setPage("login");
                  setMessage("");
                }}>
                  Login
                </button>

                <button type="button" onClick={() => {
                  setPage("register");
                  setMessage("");
                }}>
                  Register
                </button>
              </div>

              {page === "login" ? (
                <form onSubmit={handleLogin}>
                  <h2>Student Login</h2>
                  <input name="email" type="email" placeholder="Email Address" required />
                  <input name="password" type="password" placeholder="Password" required />
                  <button type="submit">Login</button>
                </form>
              ) : (
                <form onSubmit={handleRegister}>
                  <h2>Student Registration</h2>
                  <input name="name" placeholder="Full Name" required />
                  <input name="email" type="email" placeholder="Email Address" required />
                  <input name="registerNumber" placeholder="Register Number" required />
                  <input name="password" type="password" placeholder="Create Password" required />
                  <button type="submit">Register</button>
                </form>
              )}
            </>
          )}

          {role === "admin" && (
            <form onSubmit={handleAdminLogin}>
              <h2>Admin Login</h2>
              <input name="email" type="email" placeholder="Admin Email" required />
              <input name="password" type="password" placeholder="Admin Password" required />
              <button type="submit">Admin Login</button>
              <button type="button" onClick={() => {
                setRole("student");
                setPage("login");
                setMessage("");
              }}>
                Back to Student Login
              </button>
            </form>
          )}

          {message && <p>{message}</p>}
        </div>
      </div>
    );
  }

  // ADMIN DASHBOARD
  if (adminToken) {
    const pendingCount = complaints.filter(
      item => item.status === "Pending"
    ).length;

    const progressCount = complaints.filter(
      item => item.status === "In Progress"
    ).length;

    const resolvedCount = complaints.filter(
      item => item.status === "Resolved"
    ).length;

    return (
      <div className="dashboard">
        <header>
          <h1>Admin Dashboard</h1>
          <button onClick={handleLogout}>Logout</button>
        </header>

        <h2>Welcome, Admin!</h2>

        {/* COMPLAINT COUNT CARDS */}
        <div className="stats-container">
          <div className="stat-card">
            <h3>Total Complaints</h3>
            <h1>{complaints.length}</h1>
          </div>

          <div className="stat-card">
            <h3>Pending</h3>
            <h1>{pendingCount}</h1>
          </div>

          <div className="stat-card">
            <h3>In Progress</h3>
            <h1>{progressCount}</h1>
          </div>

          <div className="stat-card">
            <h3>Resolved</h3>
            <h1>{resolvedCount}</h1>
          </div>
        </div>

        <div className="form-box">
          <h2>All Student Complaints</h2>

          {complaints.length === 0 ? (
            <p>No complaints available.</p>
          ) : (
            complaints.map((item) => (
              <div className="complaint-card" key={item._id}>
                <h3>{item.title}</h3>
                <p>Student: {item.studentId?.name || "Unknown"}</p>
                <p>Email: {item.studentId?.email || "N/A"}</p>
                <p>Register Number: {item.studentId?.registerNumber || "N/A"}</p>
                <p>Category: {item.category}</p>
                <p>Description: {item.description}</p>

                <p>
                  Current Status: <strong>{item.status}</strong>
                </p>

                <label>Update Complaint Status</label>
                <select
                  value={item.status}
                  onChange={(e) => updateStatus(item._id, e.target.value)}
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>

                <small>
                  {new Date(item.createdAt).toLocaleDateString()}
                </small>
              </div>
            ))
          )}
        </div>

        {message && <p>{message}</p>}
      </div>
    );
  }

  // STUDENT DASHBOARD
  return (
    <div className="dashboard">
      <header>
        <h1>College Complaint Portal</h1>
        <button onClick={handleLogout}>Logout</button>
      </header>

      <h2>Welcome, {student.name}!</h2>
      <p>Register Number: {student.registerNumber}</p>

      <nav>
        <button onClick={() => setPage("dashboard")}>Dashboard</button>
        <button onClick={() => setPage("submit")}>Submit Complaint</button>
        <button onClick={() => {
          loadComplaints(student.id);
          setPage("complaints");
        }}>
          My Complaints
        </button>
      </nav>

      {page === "dashboard" && (
        <div className="form-box">
          <h2>Student Dashboard</h2>
          <p>Total Complaints: {complaints.length}</p>
          <p>Welcome to your complaint management dashboard.</p>
        </div>
      )}

      {page === "submit" && (
        <div className="form-box">
          <h2>Submit Complaint</h2>
          <form onSubmit={handleComplaint}>
            <input name="title" placeholder="Complaint Title" required />

            <select name="category" required>
              <option value="">Select Category</option>
              <option value="Classroom">Classroom</option>
              <option value="Hostel">Hostel</option>
              <option value="Library">Library</option>
              <option value="Canteen">Canteen</option>
              <option value="Transport">Transport</option>
              <option value="Other">Other</option>
            </select>

            <textarea
              name="description"
              placeholder="Describe your complaint"
              required
            />

            <button type="submit">Submit Complaint</button>
          </form>
        </div>
      )}

      {page === "complaints" && (
        <div className="form-box">
          <h2>My Complaints</h2>

          {complaints.length === 0 ? (
            <p>No complaints submitted yet.</p>
          ) : (
            complaints.map((item) => (
              <div className="complaint-card" key={item._id}>
                <h3>{item.title}</h3>
                <p>Category: {item.category}</p>
                <p>{item.description}</p>
                <p>Status: <strong>{item.status}</strong></p>
                <small>
                  {new Date(item.createdAt).toLocaleDateString()}
                </small>
              </div>
            ))
          )}
        </div>
      )}

      {message && <p>{message}</p>}
    </div>
  );
}

export default App;
