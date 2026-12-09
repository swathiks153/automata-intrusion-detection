# 🛡️ SRM Student Portal – DFA-Based Intrusion Detection & Secure Authentication System

![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge&logo=node.js)
![Express.js](https://img.shields.io/badge/Express.js-Framework-black?style=for-the-badge&logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge&logo=mongodb)
![JWT](https://img.shields.io/badge/JWT-Authentication-blue?style=for-the-badge)
![HTML5](https://img.shields.io/badge/Frontend-HTML%20%7C%20CSS%20%7C%20JavaScript-orange?style=for-the-badge)
![Render](https://img.shields.io/badge/Deployment-Render-46E3B7?style=for-the-badge)
![GitHub](https://img.shields.io/badge/GitHub-Repository-black?style=for-the-badge&logo=github)

---

# 📖 Project Overview

The **SRM Student Portal – DFA-Based Intrusion Detection & Secure Authentication System** is a full-stack web application that enhances user authentication by combining **Deterministic Finite Automata (DFA)** concepts with modern web security techniques.

The application simulates a secure university student portal where login requests are continuously monitored using a DFA-based state machine. Consecutive failed authentication attempts transition through predefined security states (**S0 → S1 → S2 → S3**), enabling the system to detect suspicious login behaviour and mitigate brute-force attacks.

The platform also provides an administrator portal for monitoring login attempts, user activities, payment records, and overall system security.

---

# 🎯 Project Objectives

- Implement secure student authentication using JWT.
- Apply Deterministic Finite Automata (DFA) to detect suspicious login behaviour.
- Prevent brute-force attacks through intelligent rate limiting.
- Provide administrators with a centralized security monitoring dashboard.
- Demonstrate the practical application of Automata Theory in modern cybersecurity.

---

# ✨ Features

## 🔐 Secure Authentication

- Student Registration & Login
- Password Encryption using bcrypt
- JWT-based Authentication
- Protected Routes
- Secure Session Management

---

## 🛡️ DFA-Based Intrusion Detection

- Login State Validation
- Suspicious Login Detection
- Invalid State Transition Detection
- Authentication State Monitoring
- Consecutive Failed Login Tracking
- Automatic State Reset after Successful Login

---

## 🚫 Rate Limiting

- Brute-force Attack Prevention
- Login Attempt Tracking
- Automatic Request Throttling
- Temporary User Blocking

---

## 👨‍🎓 Student Dashboard

- Student Profile
- Payment History
- Security Status
- Login Activity
- Quick Actions

---

## 👨‍💻 Administrator Dashboard

- Student Database Management
- Login Attempt Monitoring
- DFA State Monitoring
- Security Logs
- Payment Records
- System Overview

---

## 💳 Payment Module

- Demo Payment Integration
- Payment Status Tracking
- Payment History
- Secure Transaction Simulation

---

## 🎨 Responsive Frontend

- HTML5
- CSS3
- JavaScript
- Mobile-Friendly Interface
- Interactive Dashboard

---

# 📚 DFA Security Model

The authentication workflow is modelled using **Deterministic Finite Automata (DFA)**.

| State | Description |
|--------|-------------|
| 🟢 S0 | Safe – Normal Authentication |
| 🟡 S1 | Warning – First Failed Login |
| 🟠 S2 | Suspicious – Second Consecutive Failure |
| 🔴 S3 | Alert – Third Failed Login (Potential Intrusion) |

A successful login immediately resets the system back to the **Safe (S0)** state.

---

# 🏗️ System Architecture

```text
                  Student
                     │
                     ▼
          Student Login Portal
                     │
                     ▼
             Input Validation
                     │
         ┌───────────┴───────────┐
         ▼                       ▼
  Rate Limiter             DFA Detector
         │                       │
         └───────────┬───────────┘
                     ▼
             Authentication
                     │
          JWT Token Generation
                     │
      ┌──────────────┴──────────────┐
      ▼                             ▼
Student Dashboard          Admin Dashboard
                     │
                     ▼
              MongoDB Database
```

---

# ⚙️ Technology Stack

| Category | Technology |
|-----------|------------|
| Programming Language | JavaScript (ES6) |
| Backend | Node.js |
| Framework | Express.js |
| Frontend | HTML5, CSS3, JavaScript |
| Database | MongoDB |
| Authentication | JWT |
| Password Encryption | bcrypt |
| Middleware | Express Middleware |
| Version Control | Git & GitHub |
| Deployment | Render |

---

# 📂 Project Structure

```text
automata-intrusion-detection/
│
├── backend/
│   ├── middleware/
│   │   ├── dfaDetector.js
│   │   └── rateLimiter.js
│   │
│   ├── models/
│   │   ├── User.js
│   │   └── LoginAttempt.js
│   │
│   ├── routes/
│   │   ├── auth.js
│   │   ├── admin.js
│   │   ├── payment.js
│   │   └── demo_test_payment.js
│   │
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── css/
│   ├── js/
│   └── public/
│
├── Procfile
├── package.json
└── README.md
```

---

# 🔄 Authentication Workflow

```text
Student Login
      │
      ▼
Input Validation
      │
      ▼
Rate Limiter
      │
      ▼
DFA State Validation
      │
      ▼
Authentication
      │
      ▼
JWT Generation
      │
      ▼
Student Dashboard
```

---

# 🚀 Installation

### Clone Repository

```bash
git clone https://github.com/haarishk1510-pixel/automata-intrusion-detection.git
```

### Navigate into the Project

```bash
cd automata-intrusion-detection
```

### Install Dependencies

```bash
npm install
```

### Install Backend Packages

```bash
cd backend
npm install
```

### Start the Application

```bash
node server.js
```

or

```bash
npm start
```

---

# 🌐 Deployment

The application is configured for deployment on **Render**.

>> **Live Demo:** [https://automata-intrusion-detection.onrender.com](https://automata-intrusion-detection.onrender.com)

---


# 🔒 Security Features

- JWT Authentication
- Password Hashing using bcrypt
- DFA-Based Login Validation
- Brute-force Protection
- Rate Limiting
- Login Attempt Logging
- Protected Routes
- Session Security

---

# 🚀 Future Enhancements

- Multi-Factor Authentication (MFA)
- Email Verification
- AI-Based Threat Detection
- IP Reputation Analysis
- Cloud Database Integration
- Docker Support
- Audit Trail Management
- REST API Documentation
- Role-Based Access Control (RBAC)

---

# 👨‍💻 Author

**Haarish Kumar S**

**GitHub**

https://github.com/haarishk1510-pixel

**LinkedIn**

https://www.linkedin.com/in/haarish-kumar-s-507857289/

---

# 📄 License

This project is developed for educational and research purposes.

---

## ⭐ Support

If you found this project helpful or interesting, please consider giving it a **⭐ Star** on GitHub.

It helps others discover the project and supports future development.
