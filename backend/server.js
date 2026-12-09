// backend/server.js - COMPLETE SYSTEM WITH DATABASE VIEWER
const http = require("http");
const url = require("url");
const fs = require('fs');
const path = require('path');
// Redis client (optional). If Redis not available, fall back to in-memory storage.
const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
let redisAvailable = false;
let redisClient = null;
try {
    const { createClient } = require('redis');
    redisClient = createClient({ url: redisUrl });
    redisClient.connect().then(() => {
        redisAvailable = true;
        console.log('✅ Connected to Redis at', redisUrl);
    }).catch(err => {
        redisAvailable = false;
        console.log('⚠️ Redis unavailable, running in-memory only');
    });
} catch (e) {
    // redis module not installed - continue running in-memory only
    redisAvailable = false;
    console.log('⚠️ Redis module not installed, running in-memory only');
}

// Redis helper functions
async function pushSecurityLogToRedis(event) {
    if (!redisAvailable) return;
    try {
        await redisClient.lPush('securityLogs', JSON.stringify(event));
        await redisClient.lTrim('securityLogs', 0, 9999);
    } catch (e) {
        console.warn('Redis pushSecurityLog failed', e.message);
    }
}

async function getSecurityLogsFromRedis(limit = 100) {
    if (!redisAvailable) return null;
    try {
        const items = await redisClient.lRange('securityLogs', 0, limit - 1);
        return items.map(i => JSON.parse(i)).reverse();
    } catch (e) {
        console.warn('Redis getSecurityLogs failed', e.message);
        return null;
    }
}

async function setDFAStateInRedis(type, key, stateObj) {
    if (!redisAvailable) return;
    try {
        await redisClient.hSet('dfa:' + type, key, JSON.stringify(stateObj));
    } catch (e) {
        console.warn('Redis setDFAState failed', e.message);
    }
}

async function getAllDFAFromRedis() {
    if (!redisAvailable) return null;
    try {
        const login = await redisClient.hGetAll('dfa:login');
        const payment = await redisClient.hGetAll('dfa:payment');
        const combine = [];
        for (const k in login) {
            const v = JSON.parse(login[k]);
            combine.push({ type: 'LOGIN', user: v.username || k, state: v.state, lastActivity: v.lastActivity, blockUntil: v.blockUntil || null });
        }
        for (const k in payment) {
            const v = JSON.parse(payment[k]);
            combine.push({ type: 'PAYMENT', user: k, state: v.state, lastActivity: v.lastActivity, blockUntil: v.blockUntil || null });
        }
        return combine;
    } catch (e) {
        console.warn('Redis getAllDFA failed', e.message);
        return null;
    }
}

// Enhanced In-memory database with all tables
const database = {
    students: [
        {
            id: 1,
            username: "student001",
            password: "123456",
            profile: {
                name: "Haarish Kumar.S",
                department: "Computer Science",
                semester: "3rd Year",
                rollNumber: "RA2311003050211",
                email: "hk5339@srmist.edu.in",
                phone: "+91 9342260339",
                address: "SRM Hostel,Trichy",
                dateOfBirth: "2002-05-15",
                bloodGroup: "O+",
                parentPhone: "+91 9876543299"
            },
            academic: {
                cgpa: "8.9",
                attendance: "92%",
                courses: ["Data Structures", "Algorithms", "Database Systems", "Computer Networks"],
                creditsCompleted: "85",
                currentSemester: "6th Semester",
                advisor: "Dr. Smith"
            },
            payments: [
                {
                    id: 1,
                    type: "Tuition Fee",
                    amount: 85000,
                    status: "SUCCESS",
                    timestamp: "2024-01-15T10:30:00",
                    transactionId: "TXN001234"
                },
                {
                    id: 2,
                    type: "Hostel Fee",
                    amount: 45000,
                    status: "SUCCESS",
                    timestamp: "2024-01-20T14:45:00",
                    transactionId: "TXN001235"
                }
            ],
            loginHistory: [
                { timestamp: "2024-10-14T09:30:00", ip: "192.168.1.101", status: "SUCCESS" },
                { timestamp: "2024-10-14T14:20:00", ip: "192.168.1.105", status: "SUCCESS" }
            ]
        },
        {
            id: 2,
            username: "student002",
            password: "123456",
            profile: {
                name: "Balaji Manikandan",
                department: "Electronics Engineering",
                semester: "2nd Year",
                rollNumber: "RA2311003050237",
                email: "bk134@srmist.edu.in",
                phone: "+91 9876543211",
                address: "SRM Hostel,Trichy",
                dateOfBirth: "2003-08-22",
                bloodGroup: "A+",
                parentPhone: "+91 9876543288"
            },
            academic: {
                cgpa: "9.2",
                attendance: "95%",
                courses: ["Circuit Theory", "Digital Electronics", "Mathematics", "Physics"],
                creditsCompleted: "60",
                currentSemester: "4th Semester",
                advisor: "Dr. Johnson"
            },
            payments: [
                {
                    id: 3,
                    type: "Tuition Fee",
                    amount: 85000,
                    status: "SUCCESS",
                    timestamp: "2024-01-16T11:15:00",
                    transactionId: "TXN001236"
                }
            ],
            loginHistory: [
                { timestamp: "2024-10-14T10:15:00", ip: "192.168.1.102", status: "SUCCESS" }
            ]
        },
        {
            id: 3,
            username: "student003",
            password: "123456",
            profile: {
                name: "Swathi KS",
                department: "CSE",
                semester: "3th Year",
                rollNumber: "RA2311003050212",
                email: "sk1235@srmist.edu.in",
                phone: "+91 9876543212",
                address: "SRM Hostel,Trichy",
                dateOfBirth: "2001-12-10",
                bloodGroup: "B+",
                parentPhone: "+91 9876543277"
            },
            academic: {
                cgpa: "8.5",
                attendance: "88%",
                courses: ["Thermodynamics", "Machine Design", "Fluid Mechanics", "CAD"],
                creditsCompleted: "110",
                currentSemester: "8th Semester",
                advisor: "Dr. Brown"
            },
            payments: [
                {
                    id: 4,
                    type: "Tuition Fee",
                    amount: 85000,
                    status: "SUCCESS",
                    timestamp: "2024-01-18T09:45:00",
                    transactionId: "TXN001237"
                },
                {
                    id: 5,
                    type: "Exam Fee",
                    amount: 5000,
                    status: "SUCCESS",
                    timestamp: "2024-02-01T16:20:00",
                    transactionId: "TXN001238"
                }
            ],
            loginHistory: [
                { timestamp: "2024-10-14T08:45:00", ip: "192.168.1.103", status: "SUCCESS" },
                { timestamp: "2024-10-14T13:30:00", ip: "192.168.1.103", status: "SUCCESS" }
            ]
        }
    ],
    admins: [
        {
            id: 1,
            username: "admin",
            password: "admin123",
            name: "System Administrator",
            role: "superadmin",
            email: "admin@srmist.edu.in",
            lastLogin: "2024-10-14T10:00:00"
        }
    ],
    securityLogs: [
        {
            id: 1,
            type: "SYSTEM_START",
            message: "Automata Security System initialized",
            timestamp: "2024-10-14T08:00:00",
            level: "INFO",
            ip: "127.0.0.1"
        },
        {
            id: 2,
            type: "LOGIN_ATTEMPT",
            message: "User: student001, IP: 192.168.1.101, Status: SUCCESS, State: S0",
            timestamp: "2024-10-14T09:30:00",
            level: "INFO",
            ip: "192.168.1.101"
        },
        {
            id: 3,
            type: "LOGIN_ATTEMPT",
            message: "User: unknown, IP: 192.168.1.150, Status: FAILED, State: S1",
            timestamp: "2024-10-14T10:05:00",
            level: "WARNING",
            ip: "192.168.1.150"
        },
        {
            id: 4,
            type: "LOGIN_SECURITY_BREACH",
            message: "User: hacker, IP: 192.168.1.200, 3 consecutive failed login attempts - ACCOUNT LOCKED",
            timestamp: "2024-10-14T11:20:00",
            level: "CRITICAL",
            ip: "192.168.1.200"
        },
        {
            id: 5,
            type: "PAYMENT_ATTEMPT",
            message: "User: student001, Amount: ₹85000, Status: SUCCESS, State: S0",
            timestamp: "2024-10-14T14:45:00",
            level: "INFO",
            ip: "192.168.1.101"
        }
    ],
    paymentAttempts: [
        {
            id: 1,
            username: "student001",
            amount: 85000,
            type: "Tuition Fee",
            timestamp: "2024-10-14T14:45:00",
            status: "SUCCESS",
            transactionId: "TXN001239",
            cardLast4: "1234",
            paymentMethod: "Credit Card"
        },
        {
            id: 2,
            username: "student002",
            amount: 85000,
            type: "Tuition Fee",
            timestamp: "2024-10-14T15:30:00",
            status: "SUCCESS",
            transactionId: "TXN001240",
            cardLast4: "5678",
            paymentMethod: "Debit Card"
        },
        {
            id: 3,
            username: "attacker",
            amount: 50000,
            type: "Tuition Fee",
            timestamp: "2024-10-14T16:15:00",
            status: "FAILED",
            transactionId: null,
            reason: "DFA Blocked - Too many failed attempts",
            dfaState: "S3"
        }
    ],
    dfaStates: {
        login: [
            { ip: "192.168.1.101", state: "S0", lastActivity: "2024-10-14T14:45:00", username: "student001" },
            { ip: "192.168.1.200", state: "S3", lastActivity: "2024-10-14T11:20:00", username: "hacker" }
        ],
        payment: [
            { username: "student001", state: "S0", lastActivity: "2024-10-14T14:45:00" },
            { username: "attacker", state: "S3", lastActivity: "2024-10-14T16:15:00", blockUntil: "2024-10-14T16:30:00" }
        ]
    },
    systemSettings: {
        maxLoginAttempts: 3,
        paymentBlockDuration: 15, // minutes
        sessionTimeout: 30, // minutes
        autoLogout: true
    },
    courses: [
        {
            id: 1,
            code: "CS301",
            name: "Data Structures",
            department: "Computer Science",
            credits: 4,
            instructor: "Dr. Smith",
            semester: "3rd Year"
        },
        {
            id: 2,
            code: "EE201",
            name: "Circuit Theory",
            department: "Electronics Engineering",
            credits: 3,
            instructor: "Dr. Johnson",
            semester: "2nd Year"
        },
        {
            id: 3,
            code: "ME401",
            name: "Thermodynamics",
            department: "CSE",
            credits: 4,
            instructor: "Dr. Brown",
            semester: "4th Year"
        }
    ],
    departments: [
        { id: 1, name: "Computer Science", head: "Dr. Sharma", totalStudents: 150 },
        { id: 2, name: "Electronics Engineering", head: "Dr. Verma", totalStudents: 120 },
        { id: 3, name: "CSE", head: "Dr. Gupta", totalStudents: 100 }
    ]
};

// DFA Security System Classes (same as before)
class LoginDFADetector {
    constructor() {
        this.states = new Map();
        this.securityLogs = [];
    }

    trackLoginAttempt(username, ip, isSuccess) {
        let currentState = this.states.get(ip) || "S0";

        if (!isSuccess) {
            switch (currentState) {
                case "S0": currentState = "S1"; break;
                case "S1": currentState = "S2"; break;
                case "S2":
                    currentState = "S3";
                    this.logSecurityEvent("LOGIN_SECURITY_BREACH",
                        `User: ${username}, IP: ${ip}, 3 consecutive failed login attempts - ACCOUNT LOCKED`);
                    break;
            }
        }

        this.states.set(ip, currentState);

        // Update database DFA states
        const existingState = database.dfaStates.login.find(s => s.ip === ip);
        if (existingState) {
            existingState.state = currentState;
            existingState.lastActivity = new Date();
            existingState.username = username;
        } else {
            database.dfaStates.login.push({
                ip, state: currentState, lastActivity: new Date(), username
            });
        }

        const logMsg = `User: ${username}, IP: ${ip}, Status: ${isSuccess ? "SUCCESS" : "FAILED"}, State: ${currentState}`;
        this.logSecurityEvent("LOGIN_ATTEMPT", logMsg);
        // persist login DFA state to Redis
        setDFAStateInRedis('login', ip, { ip, state: currentState, lastActivity: new Date(), username }).catch(() => { });

        return currentState;
    }

    logSecurityEvent(type, message) {
        const event = {
            id: database.securityLogs.length + 1,
            type,
            message,
            timestamp: new Date(),
            level: type.includes("BREACH") ? "CRITICAL" : type.includes("FAILED") ? "WARNING" : "INFO",
            ip: message.match(/IP: ([^,]+)/)?.[1] || "unknown"
        };
        this.securityLogs.push(event);
        database.securityLogs.push(event);
        console.log(`[LOGIN] ${event.timestamp.toLocaleTimeString()}: ${message}`);
        // push to Redis
        pushSecurityLogToRedis(event).catch(() => { });
    }

    getSecurityLogs() {
        return this.securityLogs.slice(-100).reverse();
    }

    getSuspiciousIPs() {
        const suspicious = [];
        for (const [ip, state] of this.states.entries()) {
            if (state !== "S0") {
                suspicious.push({ ip, state, lastSeen: new Date() });
            }
        }
        return suspicious;
    }
}

class PaymentDFADetector {
    constructor() {
        this.states = new Map();
        this.blockedUsers = new Map();
    }

    trackPaymentAttempt(username, amount, isSuccess) {
        if (this.blockedUsers.has(username)) {
            const blockUntil = this.blockedUsers.get(username);
            if (Date.now() < blockUntil) {
                const remainingTime = Math.ceil((blockUntil - Date.now()) / 60000);
                return {
                    allowed: false,
                    state: "S3",
                    message: `Payment blocked. Try again in ${remainingTime} minutes.`
                };
            } else {
                this.blockedUsers.delete(username);
            }
        }

        let currentState = this.states.get(username) || "S0";

        if (!isSuccess) {
            switch (currentState) {
                case "S0": currentState = "S1"; break;
                case "S1": currentState = "S2"; break;
                case "S2":
                    currentState = "S3";
                    this.blockedUsers.set(username, Date.now() + 15 * 60 * 1000);
                    this.logPaymentEvent("PAYMENT_SECURITY_BREACH",
                        `User: ${username}, 3 consecutive failed payment attempts - PAYMENT BLOCKED for 15 minutes`);
                    break;
                case "S3": break;
            }
        } else {
            currentState = "S0";
            this.blockedUsers.delete(username);
        }

        this.states.set(username, currentState);

        // Update database DFA states
        const existingState = database.dfaStates.payment.find(s => s.username === username);
        if (existingState) {
            existingState.state = currentState;
            existingState.lastActivity = new Date();
            if (currentState === "S3") {
                existingState.blockUntil = new Date(Date.now() + 15 * 60 * 1000);
            }
        } else {
            const newState = { username, state: currentState, lastActivity: new Date() };
            if (currentState === "S3") {
                newState.blockUntil = new Date(Date.now() + 15 * 60 * 1000);
            }
            database.dfaStates.payment.push(newState);
        }
        // persist payment DFA state to Redis
        setDFAStateInRedis('payment', username, { username, state: currentState, lastActivity: new Date(), blockUntil: currentState === 'S3' ? new Date(Date.now() + 15 * 60 * 1000) : null }).catch(() => { });

        this.logPaymentEvent("PAYMENT_ATTEMPT",
            `User: ${username}, Amount: ₹${amount}, Status: ${isSuccess ? "SUCCESS" : "FAILED"}, State: ${currentState}`);

        return {
            allowed: currentState !== "S3",
            state: currentState,
            message: this.getStateMessage(currentState, isSuccess)
        };
    }

    getStateMessage(state, isSuccess) {
        if (isSuccess) return "Payment successful!";
        switch (state) {
            case "S0": return "Payment failed. Please check card details.";
            case "S1": return "Payment failed - First warning. Check your card information.";
            case "S2": return "Payment failed - Suspicious activity detected.";
            case "S3": return "PAYMENT BLOCKED: Too many failed attempts. Try again in 15 minutes.";
            default: return "Payment processing error.";
        }
    }

    logPaymentEvent(type, message) {
        const event = {
            id: database.securityLogs.length + 1,
            type,
            message,
            timestamp: new Date(),
            level: type.includes("BREACH") ? "CRITICAL" : "INFO",
            ip: "payment-gateway"
        };
        database.securityLogs.push(event);
        console.log(`[PAYMENT] ${event.timestamp.toLocaleTimeString()}: ${message}`);
        pushSecurityLogToRedis(event).catch(() => { });
    }
}

const loginDFA = new LoginDFADetector();
const paymentDFA = new PaymentDFADetector();

// In-memory 2FA store: { username: { code: '123456', expires: timestamp } }
const twoFactorStore = {};

// Simple tracker for payment attempts per-user (timestamps)
const paymentAttemptsTracker = {};

function sendTwoFactorCode(username) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expires = Date.now() + (5 * 60 * 1000); // 5 minutes
    twoFactorStore[username] = { code, expires };
    console.log(`[2FA] Sent code for ${username}: ${code} (expires ${new Date(expires).toISOString()})`);
    return code;
}

function verifyTwoFactorCode(username, code) {
    const entry = twoFactorStore[username];
    if (!entry) return false;
    if (Date.now() > entry.expires) { delete twoFactorStore[username]; return false; }
    const ok = entry.code === String(code);
    if (ok) delete twoFactorStore[username];
    return ok;
}

const server = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;

    console.log(`Request: ${req.method} ${pathname}`);

    // CORS headers
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        res.writeHead(200);
        res.end();
        return;
    }

    // Serve HTML pages
    if (pathname === "/" || pathname === "/index.html") {
        serveLoginPage(res);
    }
    else if (pathname === "/admin-login") {
        serveAdminLoginPage(res);
    }
    else if (pathname === "/admin") {
        serveAdminDashboard(res);
    }
    else if (pathname === "/dashboard") {
        serveStudentDashboard(res);
    }
    else if (pathname === "/payment") {
        servePaymentPage(res);
    }
    // API Routes
    else if (pathname === "/api/auth/login" && req.method === "POST") {
        handleStudentLogin(req, res);
    }
    else if (pathname === "/api/auth/admin-login" && req.method === "POST") {
        handleAdminLogin(req, res);
    }
    else if (pathname === "/api/auth/send-2fa" && req.method === "POST") {
        handleSendTwoFactor(req, res);
    }
    else if (pathname === "/api/auth/verify-2fa" && req.method === "POST") {
        handleVerifyTwoFactor(req, res);
    }
    else if (pathname === "/api/student/profile" && req.method === "GET") {
        handleGetStudentProfile(req, res);
    }
    else if (pathname === "/api/payment/process" && req.method === "POST") {
        handlePaymentProcess(req, res);
    }
    else if (pathname === "/api/payment/history" && req.method === "GET") {
        handlePaymentHistory(req, res);
    }
    // Admin Database APIs
    else if (pathname === "/api/admin/database" && req.method === "GET") {
        handleGetDatabase(req, res);
    }
    else if (pathname === "/api/admin/database/export" && req.method === "GET") {
        handleExportDatabase(req, res);
    }
    else if (pathname === "/api/admin/security-logs" && req.method === "GET") {
        handleSecurityLogs(req, res);
    }
    else if (pathname === "/api/admin/suspicious-ips" && req.method === "GET") {
        handleSuspiciousIPs(req, res);
    }
    else if (pathname === "/api/admin/debug/2fa" && req.method === "GET") {
        handleDebug2FA(req, res);
    }
    else if (pathname === "/api/admin/stats" && req.method === "GET") {
        handleAdminStats(req, res);
    }
    else if (pathname === "/api/admin/students" && req.method === "GET") {
        handleGetAllStudents(req, res);
    }
    else {
        res.writeHead(404, { "Content-Type": "text/html" });
        res.end(`
            <html>
                <body style="font-family: Arial; text-align: center; padding: 50px;">
                    <h1>404 - Page Not Found</h1>
                    <p>Requested URL: ${pathname}</p>
                    <a href="/">Student Login</a> | 
                    <a href="/admin-login">Admin Login</a>
                </body>
            </html>
        `);
    }
});

// ==================== HTML PAGES ====================

function serveLoginPage(res) {
    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>SRM Student Portal | Automata Security</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: 'Segoe UI', Arial, sans-serif; 
            background: linear-gradient(135deg, #003366, #0066cc);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .container { 
            width: 100%;
            max-width: 1200px;
            background: white;
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        .university-header {
            background: #003366;
            color: white;
            padding: 40px;
            text-align: center;
        }
        .logo {
            font-size: 48px;
            font-weight: bold;
            margin-bottom: 15px;
            color: #ffcc00;
        }
        .login-container {
            display: grid;
            grid-template-columns: 2fr 1fr;
            gap: 0;
        }
        .login-form {
            padding: 50px;
            border-right: 1px solid #eee;
        }
        .login-form h2 {
            color: #003366;
            margin-bottom: 30px;
            text-align: center;
            font-size: 24px;
        }
        .form-group {
            margin-bottom: 25px;
        }
        .form-group label {
            display: block;
            margin-bottom: 8px;
            color: #555;
            font-weight: 600;
        }
        .form-group input {
            width: 100%;
            padding: 15px;
            border: 2px solid #ddd;
            border-radius: 10px;
            font-size: 16px;
            transition: border-color 0.3s;
        }
        .form-group input:focus {
            outline: none;
            border-color: #0066cc;
        }
        .login-btn {
            width: 100%;
            padding: 15px;
            background: #003366;
            color: white;
            border: none;
            border-radius: 10px;
            font-size: 18px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.3s;
        }
        .login-btn:hover {
            background: #0066cc;
        }
        .demo-section {
            background: #f0f8ff;
            padding: 20px;
            margin: 30px 0;
            border-radius: 10px;
            border-left: 5px solid #ffcc00;
        }
        .demo-section h4 {
            color: #003366;
            margin-bottom: 15px;
        }
        .credentials p {
            margin: 8px 0;
            padding: 8px;
            background: white;
            border-radius: 5px;
            border-left: 3px solid #000000ff;
        }
        .security-panel {
            margin-top: 40px;
            padding: 30px;
            background: #f8f9fa;
            border-radius: 15px;
        }
        .security-panel h3 {
            color: #ffffff;
            margin-bottom: 20px;
            text-align: center;
        }
        .dfa-states {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 15px;
            margin-bottom: 20px;
        }
        .state {
            display: flex;
            align-items: center;
            padding: 15px;
            border-radius: 10px;
            background: #e9ecef;
            opacity: 0.5;
            transform: scale(0.95);
            transition: all 0.3s;
        }
        .state.active {
            opacity: 1;
            transform: scale(1);
            box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        }
        .state-icon {
            font-size: 24px;
            margin-right: 10px;
        }
        .state.s0.active { background: #006600; color: white; }
        .state.s1.active { background: #ffcc00; color: black; }
        .state.s2.active { background: #ff6600; color: white; }
        .state.s3.active { background: #cc0000; color: white; }
        .status-message {
            text-align: center;
            padding: 20px;
            border-radius: 10px;
            background: #006600;
            color: white;
            font-weight: 600;
            font-size: 16px;
        }
        .info-panel {
            padding: 40px;
            background: #f8f9fa;
        }
        .admin-link {
            text-align: center;
            margin-top: 30px;
        }
        .admin-btn {
            display: inline-block;
            padding: 12px 25px;
            background: #003366;
            color: white;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
            transition: background 0.3s;
        }
        .admin-btn:hover {
            background: #0066cc;
        }
        .alert {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            background: #cc0000;
            color: white;
            border-radius: 8px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3);
            z-index: 1000;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="university-header">
            <div class="logo">SRM</div>
            <h1>SRM Institute of Science and Technology</h1>
            <p>Student Portal Login - Automata-Based Security System</p>
        </div>

        <div class="login-container">
            <div class="login-form">
                <h2>Student Login</h2>
                <form id="loginForm">
                    <div class="form-group">
                        <label>Username / Registration Number</label>
                        <input type="text" id="username" required placeholder="Enter your username">
                    </div>
                    <div class="form-group">
                        <label>Password</label>
                        <input type="password" id="password" required placeholder="Enter your password">
                    </div>
                    <button type="submit" class="login-btn">Login to Portal</button>
                </form>

                <div class="demo-section">
                    <h4>Demo Student Credentials:</h4>
                    <div class="credentials">
                        <p><strong>student001</strong> / 123456</p>
                        <p><strong>student002</strong> / 123456</p>
                        <p><strong>student003</strong> / 123456</p>
                    </div>
                </div>

                <div class="security-panel">
                    <h3>Login Security Status</h3>
                    <div class="dfa-states">
                        <div class="state s0 active" data-state="S0">
                            <div class="state-icon"></div>
                            <div>S0 - Safe</div>
                        </div>
                        <div class="state s1" data-state="S1">
                            <div class="state-icon"></div>
                            <div>S1 - Warning</div>
                        </div>
                        <div class="state s2" data-state="S2">
                            <div class="state-icon"></div>
                            <div>S2 - Suspicious</div>
                        </div>
                        <div class="state s3" data-state="S3">
                            <div class="state-icon"></div>
                            <div>S3 - Alert</div>
                        </div>
                    </div>
                    <div id="statusMessage" class="status-message">
                        System ready. No suspicious activity detected.
                    </div>
                </div>
            </div>

            <div class="info-panel">
                <h3>About Automata Security</h3>
                <p>This system uses Deterministic Finite Automata (DFA) to detect intrusion patterns in real-time.</p>
                <ul>
                    <li><strong>S0 &rarr; S1:</strong> First failed login attempt</li>
                    <li><strong>S1 &rarr; S2:</strong> Second consecutive failure</li>
                    <li><strong>S2 &rarr; S3:</strong> Third failure - Security breach detected</li>
                    <li><strong>Successful login:</strong> Resets to S0</li>
                </ul>
                <div class="admin-link">
                    <a href="/admin-login" class="admin-btn">Administrator Login</a>
                </div>
            </div>
        </div>
    </div>

    <script>
        document.getElementById('loginForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            try {
                const response = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                
                const data = await response.json();
                
                // Update DFA states
                document.querySelectorAll('.state').forEach(state => {
                    state.classList.remove('active');
                });
                document.querySelector('.state.s' + data.dfaState.charAt(1)).classList.add('active');
                
                // Update status message
                const statusMessage = document.getElementById('statusMessage');
                statusMessage.textContent = data.message;
                
                if (data.dfaState === 'S0') {
                    statusMessage.style.background = '#006600';
                    statusMessage.innerHTML = ' ' + data.message;
                } else if (data.dfaState === 'S1') {
                    statusMessage.style.background = '#ffcc00';
                    statusMessage.style.color = 'black';
                    statusMessage.innerHTML = ' ' + data.message;
                } else if (data.dfaState === 'S2') {
                    statusMessage.style.background = '#ff6600';
                    statusMessage.innerHTML = ' ' + data.message;
                } else if (data.dfaState === 'S3') {
                    statusMessage.style.background = '#cc0000';
                    statusMessage.innerHTML = ' ' + data.message;
                    
                    // Show security alert
                    const alert = document.createElement('div');
                    alert.className = 'alert';
                    alert.innerHTML = ' SECURITY BREACH DETECTED<br><small>Multiple failed login attempts</small>';
                    document.body.appendChild(alert);
                    setTimeout(() => alert.remove(), 5000);
                }
                
                if (data.success) {
                    // Store user data and redirect
                    localStorage.setItem('student', JSON.stringify(data.user));
                    setTimeout(() => {
                        window.location.href = '/dashboard';
                    }, 1000);
                }
            } catch (error) {
                alert('Network error: ' + error.message);
            }
        });
    </script>
</body>
</html>
    `;

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
}

function serveAdminLoginPage(res) {
    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Admin Login | SRM Security</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: 'Segoe UI', Arial, sans-serif; 
            background: linear-gradient(135deg, #1a1a1a, #003366);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .login-container {
            background: white;
            padding: 50px;
            border-radius: 20px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.3);
            max-width: 500px;
            width: 100%;
        }
        .admin-header {
            text-align: center;
            margin-bottom: 40px;
        }
        .admin-header h1 {
            color: #003366;
            margin-bottom: 10px;
        }
        .form-group {
            margin-bottom: 25px;
        }
        .form-group label {
            display: block;
            margin-bottom: 8px;
            color: #555;
            font-weight: 600;
        }
        .form-group input {
            width: 100%;
            padding: 15px;
            border: 2px solid #ddd;
            border-radius: 10px;
            font-size: 16px;
        }
        .login-btn {
            width: 100%;
            padding: 15px;
            background: #003366;
            color: white;
            border: none;
            border-radius: 10px;
            font-size: 18px;
            font-weight: 600;
            cursor: pointer;
        }
        .demo-info {
            background: #f0f8ff;
            padding: 15px;
            margin-top: 20px;
            border-radius: 8px;
            text-align: center;
        }
        .back-link {
            text-align: center;
            margin-top: 20px;
        }
    </style>
</head>
<body>
    <div class="login-container">
        <div class="admin-header">
            <h1>Administrator Portal</h1>
            <p>Security Monitoring System</p>
        </div>

        <form id="adminLoginForm">
            <div class="form-group">
                <label>Admin Username</label>
                <input type="text" id="username" required placeholder="Enter admin username">
            </div>
            <div class="form-group">
                <label>Password</label>
                <input type="password" id="password" required placeholder="Enter admin password">
            </div>
            <button type="submit" class="login-btn">Access Security Dashboard</button>
        </form>

        <div class="demo-info">
            <strong>Demo Admin:</strong> admin / admin123
        </div>

        <div class="back-link">
            <a href="/">← Back to Student Login</a>
        </div>
    </div>

    <script>
        document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            try {
                const response = await fetch('/api/auth/admin-login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                
                const data = await response.json();
                
                if (data.success) {
                    localStorage.setItem('admin', JSON.stringify(data.admin));
                    window.location.href = '/admin';
                } else {
                    alert('Admin login failed: ' + data.message);
                }
            } catch (error) {
                alert('Network error: ' + error.message);
            }
        });
    </script>
</body>
</html>
    `;

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
}

// ==================== ADMIN DASHBOARD WITH DATABASE VIEWER ====================

function serveAdminDashboard(res) {
    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Admin Dashboard | SRM Security System</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: 'Segoe UI', Arial, sans-serif;
            background: #1a1a1a;
            color: white;
            min-height: 100vh;
        }
        .admin-container {
            max-width: 1800px;
            margin: 0 auto;
            padding: 20px;
        }
        .admin-header {
            background: linear-gradient(135deg, #003366, #002244);
            padding: 30px;
            border-radius: 15px;
            margin-bottom: 30px;
            text-align: center;
        }
        .admin-nav {
            margin-top: 20px;
        }
        .nav-btn {
            display: inline-block;
            padding: 10px 20px;
            margin: 0 10px;
            background: rgba(255,255,255,0.1);
            color: white;
            text-decoration: none;
            border-radius: 8px;
            transition: background 0.3s;
        }
        .nav-btn:hover, .nav-btn.active {
            background: rgba(255,255,255,0.2);
        }
        .admin-grid {
            display: grid;
            grid-template-columns: 300px 1fr;
            gap: 20px;
        }
        .sidebar {
            background: #2a2a2a;
            padding: 20px;
            border-radius: 12px;
            height: fit-content;
        }
        .sidebar h3 {
            margin-bottom: 20px;
            color: #ffcc00;
        }
        .sidebar ul {
            list-style: none;
        }
        .sidebar li {
            padding: 12px;
            margin: 5px 0;
            background: #333;
            border-radius: 8px;
            cursor: pointer;
            transition: background 0.3s;
        }
        .sidebar li:hover, .sidebar li.active {
            background: #0066cc;
        }
        .content-area {
            background: #2a2a2a;
            padding: 25px;
            border-radius: 12px;
            min-height: 600px;
        }
        .database-section {
            display: none;
        }
        .database-section.active {
            display: block;
        }
        .table-container {
            background: #333;
            border-radius: 8px;
            overflow: hidden;
            margin-top: 15px;
            max-height: 600px;
            overflow-y: auto;
        }
        .database-table {
            width: 100%;
            border-collapse: collapse;
        }
        .database-table th {
            background: #0066cc;
            padding: 15px;
            text-align: left;
            font-weight: 600;
            position: sticky;
            top: 0;
        }
        .database-table td {
            padding: 12px 15px;
            border-bottom: 1px solid #444;
        }
        .database-table tr:hover {
            background: #3a3a3a;
        }
        .status-success { color: #00cc00; }
        .status-failed { color: #cc0000; }
        .status-warning { color: #ffcc00; }
        .level-critical { color: #ff4444; font-weight: bold; }
        .level-warning { color: #ffcc00; }
        .level-info { color: #00ccff; }
        .export-btn {
            background: #006600;
            color: white;
            padding: 10px 20px;
            border: none;
            border-radius: 5px;
            cursor: pointer;
            margin: 10px 0;
        }
        .search-box {
            width: 100%;
            padding: 10px;
            margin: 10px 0;
            background: #333;
            border: 1px solid #555;
            border-radius: 5px;
            color: white;
        }
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 15px;
            margin-bottom: 20px;
        }
        .stat-card {
            background: #333;
            padding: 20px;
            border-radius: 10px;
            text-align: center;
            border-left: 4px solid #0066cc;
        }
        .stat-card.critical { border-left-color: #cc0000; }
        .stat-card.warning { border-left-color: #ff6600; }
        .stat-card.success { border-left-color: #00cc00; }
        .stat-value {
            font-size: 28px;
            font-weight: bold;
            margin-bottom: 5px;
        }
        .stat-label {
            font-size: 14px;
            color: #ccc;
        }
        .section-header {
            display: flex;
            justify-content: between;
            align-items: center;
            margin-bottom: 20px;
        }
        .section-title {
            flex: 1;
        }
        .action-buttons {
            display: flex;
            gap: 10px;
        }
    </style>
</head>
<body class="admin-body">
    <div class="admin-container">
        <div class="admin-header">
            <h1>SRM Security Administration Portal</h1>
            <p>Complete Database Management & Security Monitoring</p>
            <div class="admin-nav">
                <a href="/" class="nav-btn">&larr; Student Portal</a>
                <a href="/admin-login" class="nav-btn">Re-login</a>
            </div>
        </div>

        <div class="admin-grid">
            <div class="sidebar">
                <h3> Database Tables</h3>
                <ul>
                    <li class="active" onclick="showSection('students')">👥 Students (${database.students.length})</li>
                    <li onclick="showSection('payments')"> Payments (${database.paymentAttempts.length})</li>
                    <li onclick="showSection('security')"> Security Logs (${database.securityLogs.length})</li>
                    <li onclick="showSection('dfa')"> DFA States (${database.dfaStates.login.length + database.dfaStates.payment.length})</li>
                    <li onclick="showSection('courses')"> Courses (${database.courses.length})</li>
                    <li onclick="showSection('departments')"> Departments (${database.departments.length})</li>
                    <li onclick="showSection('admins')"> Admin Users (${database.admins.length})</li>
                    <li onclick="showSection('overview')"> System Overview</li>
                </ul>

                <div style="margin-top: 30px;">
                    <h3> Quick Actions</h3>
                    <button class="export-btn" onclick="exportDatabase()">📥 Export All Data</button>
                    <button class="export-btn" onclick="refreshAll()">🔄 Refresh All</button>
                </div>
            </div>

            <div class="content-area">
                <!-- Students Table -->
                <div id="students" class="database-section active">
                    <div class="section-header">
                        <div class="section-title">
                            <h2> Students Database</h2>
                            <p>Total ${database.students.length} students registered</p>
                        </div>
                        <div class="action-buttons">
                            <input type="text" class="search-box" placeholder="Search students..." onkeyup="searchTable('students', this.value)">
                        </div>
                    </div>
                    <div class="table-container">
                        <table class="database-table" id="studentsTable">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Roll No</th>
                                    <th>Department</th>
                                    <th>Semester</th>
                                    <th>CGPA</th>
                                    <th>Email</th>
                                    <th>Phone</th>
                                    <th>Payments</th>
                                </tr>
                            </thead>
                            <tbody id="studentsTableBody">
                                <!-- Data will be loaded here -->
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Payments Table -->
                <div id="payments" class="database-section">
                    <div class="section-header">
                        <div class="section-title">
                            <h2> Payments Database</h2>
                            <p>Total ${database.paymentAttempts.length} payment attempts</p>
                        </div>
                        <div class="action-buttons">
                            <input type="text" class="search-box" placeholder=" Search payments..." onkeyup="searchTable('payments', this.value)">
                        </div>
                    </div>
                    <div class="table-container">
                        <table class="database-table" id="paymentsTable">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Student</th>
                                    <th>Type</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                    <th>Transaction ID</th>
                                    <th>Timestamp</th>
                                    <th>Payment Method</th>
                                </tr>
                            </thead>
                            <tbody id="paymentsTableBody">
                                <!-- Data will be loaded here -->
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Security Logs -->
                <div id="security" class="database-section">
                    <div class="section-header">
                        <div class="section-title">
                            <h2> Security Logs Database</h2>
                            <p>Total ${database.securityLogs.length} security events recorded</p>
                        </div>
                        <div class="action-buttons">
                            <input type="text" class="search-box" placeholder=" Search security logs..." onkeyup="searchTable('security', this.value)">
                        </div>
                    </div>
                    <div class="table-container">
                        <table class="database-table" id="securityTable">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Type</th>
                                    <th>Message</th>
                                    <th>Level</th>
                                    <th>IP Address</th>
                                    <th>Timestamp</th>
                                </tr>
                            </thead>
                            <tbody id="securityTableBody">
                                <!-- Data will be loaded here -->
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- DFA States -->
                <div id="dfa" class="database-section">
                    <h2> DFA Security States</h2>
                    <div class="stats-grid">
                        <div class="stat-card">
                            <div class="stat-value" id="totalDFAStates">0</div>
                            <div class="stat-label">Total DFA States</div>
                        </div>
                        <div class="stat-card warning">
                            <div class="stat-value" id="suspiciousStates">0</div>
                            <div class="stat-label">Suspicious States</div>
                        </div>
                        <div class="stat-card critical">
                            <div class="stat-value" id="blockedStates">0</div>
                            <div class="stat-label">Blocked States</div>
                        </div>
                        <div class="stat-card success">
                            <div class="stat-value" id="safeStates">0</div>
                            <div class="stat-label">Safe States</div>
                        </div>
                    </div>
                    <div class="table-container">
                        <table class="database-table" id="dfaTable">
                            <thead>
                                <tr>
                                    <th>Type</th>
                                    <th>User/IP</th>
                                    <th>Current State</th>
                                    <th>Last Activity</th>
                                    <th>Block Until</th>
                                    <th>Risk Level</th>
                                </tr>
                            </thead>
                            <tbody id="dfaTableBody">
                                <!-- Data will be loaded here -->
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Courses Table -->
                <div id="courses" class="database-section">
                    <div class="section-header">
                        <div class="section-title">
                            <h2> Courses Database</h2>
                            <p>Total ${database.courses.length} courses available</p>
                        </div>
                    </div>
                    <div class="table-container">
                        <table class="database-table" id="coursesTable">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Code</th>
                                    <th>Name</th>
                                    <th>Department</th>
                                    <th>Credits</th>
                                    <th>Instructor</th>
                                    <th>Semester</th>
                                </tr>
                            </thead>
                            <tbody id="coursesTableBody">
                                <!-- Data will be loaded here -->
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Departments Table -->
                <div id="departments" class="database-section">
                    <div class="section-header">
                        <div class="section-title">
                            <h2> Departments Database</h2>
                            <p>Total ${database.departments.length} departments</p>
                        </div>
                    </div>
                    <div class="table-container">
                        <table class="database-table" id="departmentsTable">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Head</th>
                                    <th>Total Students</th>
                                </tr>
                            </thead>
                            <tbody id="departmentsTableBody">
                                <!-- Data will be loaded here -->
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- System Overview -->
                <div id="overview" class="database-section">
                    <h2> System Overview & Analytics</h2>
                    <div class="stats-grid">
                        <div class="stat-card">
                            <div class="stat-value" id="totalStudents">${database.students.length}</div>
                            <div class="stat-label">Total Students</div>
                        </div>
                        <div class="stat-card success">
                            <div class="stat-value" id="successfulPayments">${database.paymentAttempts.filter(p => p.status === 'SUCCESS').length}</div>
                            <div class="stat-label">Successful Payments</div>
                        </div>
                        <div class="stat-card critical">
                            <div class="stat-value" id="securityBreaches">${database.securityLogs.filter(l => l.level === 'CRITICAL').length}</div>
                            <div class="stat-label">Security Breaches</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value" id="totalRevenue">&#8377;${database.paymentAttempts.filter(p => p.status === 'SUCCESS').reduce((sum, p) => sum + p.amount, 0)}</div>
                            <div class="stat-label">Total Revenue</div>
                        </div>
                    </div>
                    <div style="margin-top: 30px;">
                        <h3> Recent Security Activity</h3>
                        <div id="recentActivity" class="table-container">
                            <!-- Recent activity will be loaded here -->
                        </div>
                    </div>
                </div>

                <!-- Admin Users -->
                <div id="admins" class="database-section">
                    <div class="section-header">
                        <div class="section-title">
                            <h2> Admin Users Database</h2>
                            <p>Total ${database.admins.length} administrator accounts</p>
                        </div>
                    </div>
                    <div class="table-container">
                        <table class="database-table" id="adminsTable">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Username</th>
                                    <th>Name</th>
                                    <th>Role</th>
                                    <th>Email</th>
                                    <th>Last Login</th>
                                </tr>
                            </thead>
                            <tbody id="adminsTableBody">
                                <!-- Data will be loaded here -->
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script>
        let currentSection = 'students';
        
        function showSection(section) {
            // Update active nav
            document.querySelectorAll('.sidebar li').forEach(li => li.classList.remove('active'));
            event.target.classList.add('active');
            
            // Show selected section
            document.querySelectorAll('.database-section').forEach(sec => sec.classList.remove('active'));
            document.getElementById(section).classList.add('active');
            currentSection = section;
            
            // Load data for the section
            loadSectionData(section);
        }

        async function loadSectionData(section) {
            try {
                const response = await fetch('/api/admin/database?table=' + section);
                const data = await response.json();
                
                if (data.success) {
                    renderTable(section, data.data);
                    if (section === 'overview') {
                        updateOverviewStats(data.stats);
                    }
                    if (section === 'dfa') {
                        updateDFAStats(data.data);
                    }
                }
            } catch (error) {
                console.error('Error loading data:', error);
            }
        }

        function renderTable(section, data) {
            const tableBody = document.getElementById(section + 'TableBody');
            
            if (!data || data.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="10" style="text-align: center; padding: 20px;">No data found in this table</td></tr>';
                return;
            }

            let html = '';
            
            switch(section) {
                case 'students':
                    data.forEach(student => {
                        html += \`
                            <tr>
                                <td>\${student.id}</td>
                                <td><strong>\${student.profile.name}</strong></td>
                                <td>\${student.profile.rollNumber}</td>
                                <td>\${student.profile.department}</td>
                                <td>\${student.profile.semester}</td>
                                <td>\${student.academic.cgpa}</td>
                                <td>\${student.profile.email}</td>
                                <td>\${student.profile.phone}</td>
                                <td>\${student.payments.length} payments</td>
                            </tr>
                        \`;
                    });
                    break;
                    
                case 'payments':
                    data.forEach(payment => {
                        const statusClass = payment.status === 'SUCCESS' ? 'status-success' : 'status-failed';
                        html += \`
                            <tr>
                                <td>\${payment.id}</td>
                                <td>\${payment.username}</td>
                                <td>\${payment.type}</td>
                                <td>&#8377;\${payment.amount}</td>
                                <td class="\${statusClass}">\${payment.status}</td>
                                <td>\${payment.transactionId || 'N/A'}</td>
                                <td>\${new Date(payment.timestamp).toLocaleString()}</td>
                                <td>\${payment.paymentMethod || 'Card'}</td>
                            </tr>
                        \`;
                    });
                    break;
                    
                case 'security':
                    data.forEach(log => {
                        const levelClass = 'level-' + log.level.toLowerCase();
                        html += \`
                            <tr>
                                <td>\${log.id}</td>
                                <td>\${log.type}</td>
                                <td>\${log.message}</td>
                                <td class="\${levelClass}">\${log.level}</td>
                                <td>\${log.ip}</td>
                                <td>\${new Date(log.timestamp).toLocaleString()}</td>
                            </tr>
                        \`;
                    });
                    break;
                    
                case 'dfa':
                    data.forEach(state => {
                        const riskLevel = state.state === 'S3' ? 'HIGH' : state.state === 'S2' ? 'MEDIUM' : state.state === 'S1' ? 'LOW' : 'SAFE';
                        const riskClass = riskLevel === 'HIGH' ? 'level-critical' : riskLevel === 'MEDIUM' ? 'level-warning' : 'status-success';
                        html += \`
                            <tr>
                                <td>\${state.type}</td>
                                <td>\${state.user}</td>
                                <td class="\${riskClass}">\${state.state}</td>
                                <td>\${new Date(state.lastActivity).toLocaleString()}</td>
                                <td>\${state.blockUntil ? new Date(state.blockUntil).toLocaleString() : 'N/A'}</td>
                                <td class="\${riskClass}">\${riskLevel}</td>
                            </tr>
                        \`;
                    });
                    break;
                    
                case 'courses':
                    data.forEach(course => {
                        html += \`
                            <tr>
                                <td>\${course.id}</td>
                                <td><strong>\${course.code}</strong></td>
                                <td>\${course.name}</td>
                                <td>\${course.department}</td>
                                <td>\${course.credits}</td>
                                <td>\${course.instructor}</td>
                                <td>\${course.semester}</td>
                            </tr>
                        \`;
                    });
                    break;
                    
                case 'departments':
                    data.forEach(dept => {
                        html += \`
                            <tr>
                                <td>\${dept.id}</td>
                                <td><strong>\${dept.name}</strong></td>
                                <td>\${dept.head}</td>
                                <td>\${dept.totalStudents} students</td>
                            </tr>
                        \`;
                    });
                    break;
                    
                case 'admins':
                    data.forEach(admin => {
                        html += \`
                            <tr>
                                <td>\${admin.id}</td>
                                <td><strong>\${admin.username}</strong></td>
                                <td>\${admin.name}</td>
                                <td>\${admin.role}</td>
                                <td>\${admin.email}</td>
                                <td>\${admin.lastLogin ? new Date(admin.lastLogin).toLocaleString() : 'Never'}</td>
                            </tr>
                        \`;
                    });
                    break;
            }
            
            tableBody.innerHTML = html;
        }

        function updateOverviewStats(stats) {
            document.getElementById('totalStudents').textContent = stats.totalStudents;
            document.getElementById('successfulPayments').textContent = stats.successfulPayments;
            document.getElementById('securityBreaches').textContent = stats.securityBreaches;
            document.getElementById('totalRevenue').textContent = '₹ ' + stats.totalRevenue;
            
            // Show recent activity
            const activityDiv = document.getElementById('recentActivity');
            if (stats.recentActivity && stats.recentActivity.length > 0) {
                activityDiv.innerHTML = stats.recentActivity.map(activity => 
                    \`<div style="padding: 15px; margin: 5px 0; background: #333; border-radius: 5px; border-left: 4px solid \${activity.level === 'CRITICAL' ? '#cc0000' : activity.level === 'WARNING' ? '#ffcc00' : '#0066cc'}">
                        <strong>\${activity.type}</strong><br>
                        \${activity.message}<br>
                        <small style="color: #888;">\${new Date(activity.timestamp).toLocaleString()} | IP: \${activity.ip}</small>
                    </div>\`
                ).join('');
            } else {
                activityDiv.innerHTML = '<div style="text-align: center; padding: 20px; color: #888;">No recent activity</div>';
            }
        }

        function updateDFAStats(data) {
            const total = data.length;
            const suspicious = data.filter(s => s.state !== 'S0').length;
            const blocked = data.filter(s => s.state === 'S3').length;
            const safe = data.filter(s => s.state === 'S0').length;
            
            document.getElementById('totalDFAStates').textContent = total;
            document.getElementById('suspiciousStates').textContent = suspicious;
            document.getElementById('blockedStates').textContent = blocked;
            document.getElementById('safeStates').textContent = safe;
        }

        function searchTable(section, query) {
            const rows = document.querySelectorAll(\`#\${section}Table tbody tr\`);
            rows.forEach(row => {
                const text = row.textContent.toLowerCase();
                row.style.display = text.includes(query.toLowerCase()) ? '' : 'none';
            });
        }

        async function exportDatabase() {
            try {
                const response = await fetch('/api/admin/database/export');
                const data = await response.json();
                
                if (data.success) {
                    // Create downloadable file
                    const blob = new Blob([JSON.stringify(data.database, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'srm-security-database-' + new Date().toISOString().split('T')[0] + '.json';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    
                    alert('Database exported successfully!');
                }
            } catch (error) {
                alert('Export failed: ' + error.message);
            }
        }

        function refreshAll() {
            loadSectionData(currentSection);
            alert('Data refreshed!');
        }

        // Auto-refresh every 30 seconds
        setInterval(() => loadSectionData(currentSection), 30000);
        
        // Load initial data
        loadSectionData('students');
    </script>
</body>
</html>
    `;

    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(html);
}

// ==================== API HANDLERS ====================

function handleStudentLogin(req, res) {
    let body = "";
    req.on("data", chunk => body += chunk);
    req.on("end", () => {
        try {
            const { username, password } = JSON.parse(body);
            const ip = req.socket.remoteAddress || "127.0.0.1";

            const user = database.students.find(u => u.username === username);
            const isSuccess = user && user.password === password;

            const dfaState = loginDFA.trackLoginAttempt(username, ip, isSuccess);

            if (isSuccess) {
                res.writeHead(200, { "Content-Type": "application/json" });
                res.end(JSON.stringify({
                    success: true,
                    message: "Login successful!",
                    user: {
                        id: user.id,
                        username: user.username,
                        profile: user.profile
                    },
                    dfaState
                }));
            } else {
                let message = "Invalid username or password";
                if (dfaState === "S1") message = "⚠️ First warning: Invalid credentials";
                else if (dfaState === "S2") message = "🚨 Suspicious: Multiple failed attempts";
                else if (dfaState === "S3") message = "🔒 SECURITY BREACH: Account locked";

                res.writeHead(401, { "Content-Type": "application/json" });
                res.end(JSON.stringify({
                    success: false,
                    message,
                    dfaState
                }));
            }
        } catch (error) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, message: "Server error" }));
        }
    });
}

function handleAdminLogin(req, res) {
    let body = "";
    req.on("data", chunk => body += chunk);
    req.on("end", () => {
        try {
            const { username, password } = JSON.parse(body);

            const admin = database.admins.find(a => a.username === username && a.password === password);

            if (admin) {
                // Update last login
                admin.lastLogin = new Date();

                res.writeHead(200, { "Content-Type": "application/json" });
                res.end(JSON.stringify({
                    success: true,
                    message: "Admin login successful!",
                    admin: {
                        id: admin.id,
                        username: admin.username,
                        name: admin.name,
                        role: admin.role
                    }
                }));
            } else {
                res.writeHead(401, { "Content-Type": "application/json" });
                res.end(JSON.stringify({
                    success: false,
                    message: "Invalid admin credentials"
                }));
            }
        } catch (error) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, message: "Server error" }));
        }
    });
}

function handleSendTwoFactor(req, res) {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
        try {
            const { username } = JSON.parse(body);
            const user = database.students.find(s => s.username === username) || database.admins.find(a => a.username === username);
            if (!user) {
                res.writeHead(404, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: false, message: 'User not found' }));
                return;
            }
            const code = sendTwoFactorCode(username);
            // In a real app you'd send via SMS/Email. Here we simply return masked success
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: true, message: '2FA code sent', hint: 'For demo check server logs' }));
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: false, message: 'Server error' }));
        }
    });
}

function handleVerifyTwoFactor(req, res) {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
        try {
            const { username, code } = JSON.parse(body);
            const ok = verifyTwoFactorCode(username, code);
            res.writeHead(ok ? 200 : 401, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: ok, message: ok ? '2FA verified' : 'Invalid or expired code' }));
        } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: false, message: 'Server error' }));
        }
    });
}

function handleGetDatabase(req, res) {
    const parsedUrl = url.parse(req.url, true);
    const table = parsedUrl.query.table;

    let data = [];
    let stats = {};

    switch (table) {
        case 'students':
            data = database.students;
            break;
        case 'payments':
            data = database.paymentAttempts;
            break;
        case 'security':
            data = database.securityLogs.slice(-50).reverse();
            break;
        case 'dfa':
            // Combine login and payment DFA states
            data = [
                ...database.dfaStates.login.map(s => ({
                    type: 'LOGIN',
                    user: s.username || s.ip,
                    state: s.state,
                    lastActivity: s.lastActivity,
                    blockUntil: null
                })),
                ...database.dfaStates.payment.map(s => ({
                    type: 'PAYMENT',
                    user: s.username,
                    state: s.state,
                    lastActivity: s.lastActivity,
                    blockUntil: s.blockUntil
                }))
            ];
            break;
        case 'courses':
            data = database.courses;
            break;
        case 'departments':
            data = database.departments;
            break;
        case 'admins':
            data = database.admins;
            break;
        case 'overview':
            stats = {
                totalStudents: database.students.length,
                successfulPayments: database.paymentAttempts.filter(p => p.status === 'SUCCESS').length,
                securityBreaches: database.securityLogs.filter(l => l.level === 'CRITICAL').length,
                totalRevenue: database.paymentAttempts
                    .filter(p => p.status === 'SUCCESS')
                    .reduce((sum, p) => sum + p.amount, 0),
                recentActivity: database.securityLogs.slice(-5).reverse()
            };
            break;
    }

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
        success: true,
        data: data,
        stats: stats
    }));
}

function handleExportDatabase(req, res) {
    res.writeHead(200, {
        "Content-Type": "application/json",
        "Content-Disposition": "attachment; filename=srm-database-export.json"
    });
    res.end(JSON.stringify({
        success: true,
        database: database,
        exportTimestamp: new Date(),
        totalRecords: {
            students: database.students.length,
            payments: database.paymentAttempts.length,
            securityLogs: database.securityLogs.length,
            admins: database.admins.length,
            courses: database.courses.length,
            departments: database.departments.length
        }
    }));
}

// [Other API handlers - handleGetStudentProfile, handlePaymentProcess, etc.]
function handleGetStudentProfile(req, res) {
    const parsedUrl = url.parse(req.url, true);
    const username = parsedUrl.query.username;

    const student = database.students.find(s => s.username === username);

    if (student) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
            success: true,
            student: student
        }));
    } else {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ success: false, message: "Student not found" }));
    }
}

function handlePaymentProcess(req, res) {
    let body = "";
    req.on("data", chunk => body += chunk);
    req.on("end", () => {
        try {
            const payload = JSON.parse(body);
            const { username, amount, type, cardNumber, expiry, cvv, forceFail, forceSuccess } = payload;

            // Simulate payment processing (in real system, integrate with payment gateway)
            // RATE LIMIT: per-user sliding window
            const now = Date.now();
            const windowMs = 60 * 1000; // 1 minute window
            let maxAttempts = 6; // allow 6 payment attempts per minute normally

            // Increase strictness if user's LOGIN DFA state is S2 or S3
            // (look up login DFA by username in the database.dfaStates.login entries)
            const loginState = (database.dfaStates.login.find(s => s.username === username) || {}).state || 'S0';
            // if login DFA suspicious, tighten rate limits
            const extraStrict = loginState === 'S2' || loginState === 'S3';

            if (extraStrict) {
                // stricter: 3 attempts per minute and require 2FA
                maxAttempts = 3; // override
            }

            // Track attempts
            paymentAttemptsTracker[username] = paymentAttemptsTracker[username] || [];
            // prune
            paymentAttemptsTracker[username] = paymentAttemptsTracker[username].filter(ts => now - ts < windowMs);
            if (paymentAttemptsTracker[username].length >= maxAttempts) {
                res.writeHead(429, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ success: false, message: "Too many payment attempts. Try again later." }));
                return;
            }

            // If DFA says user is blocked for payments (S3), deny
            const paymentDfaState = (database.dfaStates.payment.find(s => s.username === username) || {}).state || 'S0';
            if (paymentDfaState === 'S3') {
                res.writeHead(403, { "Content-Type": "application/json" });
                res.end(JSON.stringify({ success: false, message: "Payment blocked due to suspicious activity. Contact admin." }));
                return;
            }

            // If user requires 2FA (login state S2 or S3 or extraStrict), verify 2FA token present and valid
            const requires2FA = extraStrict || loginState === 'S2' || loginState === 'S3';
            if (requires2FA) {
                // expect a twoFactorCode field in the parsed payload
                if (!payload || !payload.twoFactorCode) {
                    res.writeHead(428, { "Content-Type": "application/json" });
                    res.end(JSON.stringify({ success: false, message: "2FA required for this payment. Request /api/auth/send-2fa first." }));
                    return;
                }
                // verify
                const valid = verifyTwoFactorCode(username, payload.twoFactorCode);
                if (!valid) {
                    // record failed payment attempt in DFA
                    paymentDFA.trackPaymentAttempt(username, amount, false);
                    res.writeHead(401, { "Content-Type": "application/json" });
                    res.end(JSON.stringify({ success: false, message: "Invalid or expired 2FA code." }));
                    return;
                }
            }

            // proceed with simulated payment (allow forcing outcome for deterministic DFA transitions)
            let isSuccess;
            if (forceFail === true) isSuccess = false;
            else if (forceSuccess === true) isSuccess = true;
            else isSuccess = Math.random() > 0.3; // 70% success rate for demo

            const paymentResult = paymentDFA.trackPaymentAttempt(username, amount, isSuccess);

            // register this attempt timestamp
            paymentAttemptsTracker[username].push(now);

            if (isSuccess && paymentResult.allowed) {
                // Record successful payment
                const payment = {
                    id: database.paymentAttempts.length + 1,
                    username,
                    amount,
                    type,
                    timestamp: new Date(),
                    status: "SUCCESS",
                    transactionId: "TXN" + Date.now(),
                    paymentMethod: "Card",
                    cardLast4: cardNumber.slice(-4)
                };
                database.paymentAttempts.push(payment);

                // Add to student's payment history
                const student = database.students.find(s => s.username === username);
                if (student) {
                    student.payments.push(payment);
                }

                res.writeHead(200, { "Content-Type": "application/json" });
                res.end(JSON.stringify({
                    success: true,
                    message: "Payment processed successfully!",
                    transactionId: payment.transactionId,
                    dfaState: paymentResult.state
                }));
            } else {
                // Record failed payment attempt
                const attempt = {
                    id: database.paymentAttempts.length + 1,
                    username,
                    amount,
                    type,
                    timestamp: new Date(),
                    status: "FAILED",
                    reason: paymentResult.message,
                    dfaState: paymentResult.state
                };
                database.paymentAttempts.push(attempt);

                res.writeHead(400, { "Content-Type": "application/json" });
                res.end(JSON.stringify({
                    success: false,
                    message: paymentResult.message,
                    dfaState: paymentResult.state
                }));
            }
        } catch (error) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, message: "Payment processing error" }));
        }
    });
}

function handlePaymentHistory(req, res) {
    const parsedUrl = url.parse(req.url, true);
    const username = parsedUrl.query.username;

    const student = database.students.find(s => s.username === username);

    if (student) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({
            success: true,
            payments: student.payments.slice(-10).reverse() // Last 10 payments
        }));
    } else {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ success: false, message: "Student not found" }));
    }
}

function handleSecurityLogs(req, res) {
    (async () => {
        let logs = null;
        if (redisAvailable) logs = await getSecurityLogsFromRedis();
        if (!logs) logs = database.securityLogs.slice(-100).reverse();
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(logs));
    })().catch(err => {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ success: false, message: 'Error reading logs' }));
    });
}

function handleSuspiciousIPs(req, res) {
    const suspiciousIPs = loginDFA.getSuspiciousIPs();
    res.writeHead(200, { "Content-Type": "application/json" });

    res.end(JSON.stringify(suspiciousIPs));
}

function handleDebug2FA(req, res) {
    const parsed = url.parse(req.url, true);
    const username = parsed.query.username;
    if (!username) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, message: 'username required' }));
        return;
    }
    const entry = twoFactorStore[username];
    if (!entry) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, message: 'no code', code: null }));
        return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, code: entry.code, expires: entry.expires }));
}

function handleAdminStats(req, res) {
    const stats = {
        totalStudents: database.students.length,
        totalSecurityEvents: database.securityLogs.length,
        criticalEvents: database.securityLogs.filter(e => e.level === "CRITICAL").length,
        loginAttempts: database.securityLogs.filter(e => e.type.includes("LOGIN")).length,
        paymentAttempts: database.securityLogs.filter(e => e.type.includes("PAYMENT")).length,
        totalPayments: database.paymentAttempts.filter(p => p.status === "SUCCESS").length,
        totalRevenue: database.paymentAttempts
            .filter(p => p.status === "SUCCESS")
            .reduce((sum, p) => sum + p.amount, 0)
    };
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(stats));
}

function handleGetAllStudents(req, res) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
        success: true,
        students: database.students.map(s => ({
            id: s.id,
            username: s.username,
            profile: s.profile,
            academic: s.academic
        }))
    }));
}

// Placeholder for other pages
function serveStudentDashboard(res) {
    const html = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <title>Student Dashboard | SRM Portal</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; background:#f4f7fb; color:#222; margin:0; }
        .container { max-width:1100px; margin:30px auto; padding:20px; }
        .header { display:flex; justify-content:space-between; align-items:center; }
        .card { background:white; border-radius:10px; padding:18px; box-shadow:0 6px 18px rgba(0,0,0,0.06); margin-top:18px; }
        .profile { display:flex; gap:18px; align-items:center }
        .avatar { width:96px; height:96px; border-radius:12px; background:#0066cc; color:white; display:flex; align-items:center; justify-content:center; font-size:28px }
        .grid { display:grid; grid-template-columns: 1fr 380px; gap:18px; }
        .payments-table { width:100%; border-collapse:collapse; }
        .payments-table th, .payments-table td { text-align:left; padding:10px; border-bottom:1px solid #eee }
        .status { padding:8px 12px; border-radius:8px; display:inline-block }
        .s0 { background:#e6fff0; color:#006600 }
        .s1 { background:#fff8e6; color:#b07a00 }
        .s2 { background:#fff3e6; color:#cc5500 }
        .s3 { background:#ffecec; color:#cc0000 }
        .pay-btn { background:#0066cc; color:white; padding:10px 14px; border-radius:8px; border:none; cursor:pointer }
        .small { font-size:13px; color:#666 }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div>
                <h1>Student Dashboard</h1>
                <div class="small">Automata Security — Student view</div>
            </div>
            <div>
                <button onclick="logout()" class="pay-btn">Logout</button>
            </div>
        </div>

        <div class="grid">
            <div>
                <div class="card profile" id="profileCard">
                    <div class="avatar" id="avatar">S</div>
                    <div>
                        <h2 id="studentName">Loading...</h2>
                        <div id="studentMeta" class="small">&nbsp;</div>
                        <div style="margin-top:8px"><span id="dfaStateBadge" class="status">&nbsp;</span></div>
                    </div>
                </div>

                <div class="card" id="paymentsCard">
                    <h3>Recent Payments</h3>
                    <table class="payments-table" id="paymentsTable">
                        <thead>
                            <tr><th>Type</th><th>Amount</th><th>Status</th><th>Date</th></tr>
                        </thead>
                        <tbody id="paymentsBody">
                            <tr><td colspan="4" class="small">Loading...</td></tr>
                        </tbody>
                    </table>
                </div>

                <div class="card" id="actionsCard">
                    <h3>Quick Actions</h3>
                    <div style="display:flex; gap:10px; align-items:center">
                        <button class="pay-btn" onclick="simulatePayment()">Make Test Payment</button>
                        <button onclick="refreshData()" class="pay-btn" style="background:#00a86b">Refresh</button>
                    </div>
                </div>
            </div>

            <div>
                <div class="card" id="accountCard">
                    <h3>Account Summary</h3>
                    <div id="accountSummary">Loading...</div>
                </div>

                <div class="card" id="securityCard">
                    <h3>Security Status</h3>
                    <div id="securityLogs">Loading...</div>
                </div>
            </div>
        </div>
    </div>

    <script>
        const usernameFromStorage = (function(){ try { return JSON.parse(localStorage.getItem('student'))?.username } catch(e){ return null } })();
        const username = usernameFromStorage || new URLSearchParams(location.search).get('username') || '';

        async function fetchProfile() {
            if (!username) return showPlaceholder();
            try {
                const res = await fetch('/api/student/profile?username=' + encodeURIComponent(username));
                const data = await res.json();
                if (data && data.success !== false) {
                    renderProfile(data.student || data);
                } else {
                    showPlaceholder('Student not found');
                }
            } catch (err) {
                showPlaceholder('Network error');
            }
        }

        function renderProfile(student) {
            const name = student.profile.name || student.username;
            document.getElementById('studentName').textContent = name;
            document.getElementById('avatar').textContent = name.split(' ').map(s=>s[0]).slice(0,2).join('').toUpperCase();
            document.getElementById('studentMeta').innerHTML = '<div class="small">' + student.profile.department + ' • ' + student.profile.semester + '</div><div class="small">Email: ' + student.profile.email + '</div>';

            // DFA state from global database (login dfa states are available via /api/admin/suspicious-ips)
            // but server keeps DFA in memory — we'll approximate by fetching suspicious ips and matching username via ip mapping in DB
            updateDFABadge(student.username);

            // load payments
            fetchPayments(student.username);

            // account summary
            const totalPaid = (student.payments || []).filter(p=>p.status==='SUCCESS').reduce((s,p)=>s+(p.amount||0),0);
            document.getElementById('accountSummary').innerHTML =
                '<div class="small">Registered: <strong>' + student.username + '</strong></div>' +
                '<div class="small">Payments made: <strong>' + ((student.payments||[]).length) + '</strong></div>' +
                '<div class="small">Total paid: <strong>&#8377;' + totalPaid + '</strong></div>';
        }

        async function fetchPayments(username) {
            try {
                const res = await fetch('/api/payment/history?username=' + encodeURIComponent(username));
                const data = await res.json();
                if (data && data.success) {
                    renderPayments(data.payments || []);
                } else {
                    document.getElementById('paymentsBody').innerHTML = '<tr><td colspan="4">No payments found</td></tr>';
                }
            } catch (err) {
                document.getElementById('paymentsBody').innerHTML = '<tr><td colspan="4">Error loading payments</td></tr>';
            }
        }

        function renderPayments(payments) {
            if (!payments || payments.length === 0) {
                document.getElementById('paymentsBody').innerHTML = '<tr><td colspan="4" class="small">No payments yet</td></tr>';
                return;
            }
            const html = payments.map(function(p) {
                return '<tr>' +
                    '<td>' + (p.type || 'Payment') + '</td>' +
                    '<td>&#8377;' + (p.amount || 0) + '</td>' +
                    '<td class="small">' + (p.status || '') + '</td>' +
                    '<td class="small">' + new Date(p.timestamp).toLocaleString() + '</td>' +
                '</tr>';
            }).join('');
            document.getElementById('paymentsBody').innerHTML = html;
        }

        async function updateDFABadge(username) {
            try {
                // get combined dfa states
                const res = await fetch('/api/admin/database?table=dfa');
                const data = await res.json();
                const list = data.data || [];
                // find by username
                const my = list.find(s => s.user === username || s.user.includes(username));
                const badge = document.getElementById('dfaStateBadge');
                if (!my) {
                    badge.textContent = 'S0 - Safe';
                    badge.className = 'status s0';
                    return;
                }
                badge.textContent = my.state + ' - ' + (my.state === 'S0' ? 'Safe' : my.state === 'S1' ? 'Warning' : my.state === 'S2' ? 'Suspicious' : 'Alert');
                badge.className = 'status s' + my.state.charAt(1);

                // security logs (recent)
                fetchSecurityLogs();
            } catch (err) {
                // ignore
            }
        }

        async function fetchSecurityLogs() {
            try {
                const res = await fetch('/api/admin/security-logs');
                const logs = await res.json();
                const recent = (logs || []).slice(0,5).map(function(l){
                    return '<div class="small">[' + new Date(l.timestamp).toLocaleString() + '] <strong>' + l.type + '</strong>: ' + l.message + '</div>';
                }).join('');
                document.getElementById('securityLogs').innerHTML = recent || '<div class="small">No security logs</div>';
            } catch (err) {
                document.getElementById('securityLogs').innerHTML = '<div class="small">Error loading logs</div>';
            }
        }

        function simulatePayment() {
            // Open the full credit-card payment page so DFA/2FA flow can be exercised
            if (!username) return alert('No username available for payment');
            window.location.href = '/payment?username=' + encodeURIComponent(username);
        }

        function showPlaceholder(msg) {
            document.getElementById('studentName').textContent = msg || 'No student';
            document.getElementById('studentMeta').textContent = '';
            document.getElementById('paymentsBody').innerHTML = '<tr><td colspan="4">-</td></tr>';
            document.getElementById('accountSummary').textContent = '';
        }

        function logout() {
            localStorage.removeItem('student');
            location.href = '/';
        }

        function refreshData() {
            fetchProfile();
        }

        // initial load
        fetchProfile();
    </script>
</body>
</html>
    `;

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
}

function servePaymentPage(res) {
    const html = `
<!doctype html>
<html>
<head>
    <meta charset="utf-8">
    <title>Payment | SRM Portal</title>
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>
        body{font-family:Segoe UI,Arial;margin:0;padding:20px;background:#f4f7fb}
        .card{background:#fff;padding:16px;border-radius:8px;box-shadow:0 6px 18px rgba(0,0,0,0.06);max-width:700px;margin:20px auto}
        label{display:block;margin-top:10px}
        input{width:100%;padding:10px;border:1px solid #ddd;border-radius:6px}
        .btn{background:#0066cc;color:#fff;padding:10px 14px;border:none;border-radius:6px;margin-top:12px;cursor:pointer}
        .small{font-size:13px;color:#666}
        .danger{color:#cc0000}
    </style>
</head>
<body>
    <div class="card">
        <h2>Make a Payment</h2>
        <div class="small">You must be logged in as a student. DFA-powered 2FA and rate-limiting will be applied.</div>
        <div id="status" class="small"></div>
        <form id="paymentForm">
            <label>Username (auto from login)</label>
            <input id="username" name="username" type="text" readonly>

            <label>Amount</label>
            <input id="amount" name="amount" type="number" value="1000">

            <label>Card Number</label>
            <input id="card" name="card" type="text" value="4111111111111111">

            <div id="twoFactorArea" style="margin-top:12px;display:none">
                <label>2FA Code</label>
                <input id="twoFactorCode" name="twoFactorCode" type="text">
            </div>

            <div style="display:flex;gap:8px;align-items:center">
                <button type="button" id="send2fa" class="btn">Request 2FA</button>
                <button type="button" id="verify2fa" class="btn" style="background:#00a86b">Verify 2FA</button>
                <div style="margin-left:12px; font-size:13px; color:#666">Force outcome:</div>
                <select id="forceOutcome" style="padding:8px;border-radius:6px;border:1px solid #ddd">
                    <option value="none">Normal</option>
                    <option value="forceFail">Force Fail</option>
                    <option value="forceSuccess">Force Success</option>
                </select>
            </div>

            <button type="submit" class="btn">Pay</button>
        </form>
        <div id="result" style="margin-top:12px"></div>
    </div>

    <script>
        const stored = (function(){try{return JSON.parse(localStorage.getItem('student'))}catch(e){return null}})();
        const username = stored ? stored.username : new URLSearchParams(location.search).get('username') || '';
        document.getElementById('username').value = username;

        async function send2fa() {
            if (!username) return alert('No username');
            const res = await fetch('/api/auth/send-2fa',{ method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username }) });
            const data = await res.json();
            document.getElementById('status').textContent = data.message || '2FA sent';
            document.getElementById('twoFactorArea').style.display = 'block';
        }

        async function verify2fa() {
            if (!username) return alert('No username');
            const code = document.getElementById('twoFactorCode').value;
            const res = await fetch('/api/auth/verify-2fa',{ method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username, code }) });
            const data = await res.json();
            document.getElementById('status').textContent = data.message || (data.success ? 'Verified' : 'Invalid');
            return data.success;
        }

        document.getElementById('send2fa').addEventListener('click', send2fa);
        document.getElementById('verify2fa').addEventListener('click', verify2fa);

        document.getElementById('paymentForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const amount = Number(document.getElementById('amount').value || 0);
            const card = document.getElementById('card').value;
            const twoFactorCode = document.getElementById('twoFactorCode').value;

            const payload = { username, amount, type: 'Tuition Fee', cardNumber: card, expiry: '12/28', cvv: '123' };
            if (twoFactorCode) payload.twoFactorCode = twoFactorCode;
            const force = document.getElementById('forceOutcome').value;
            if (force === 'forceFail') payload.forceFail = true;
            if (force === 'forceSuccess') payload.forceSuccess = true;

            const res = await fetch('/api/payment/process',{ method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) });
            const data = await res.json();
            document.getElementById('result').innerHTML = '<div class="small">' + (data.message || JSON.stringify(data)) + '</div>';
            if (res.status === 428) {
                // server says 2FA required
                document.getElementById('twoFactorArea').style.display = 'block';
            }
            if (res.status === 429) {
                document.getElementById('result').innerHTML += '<div class="danger">Rate limit exceeded</div>';
            }
        });
    </script>
</body>
</html>
`;

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(" COMPLETE AUTOMATA SECURITY SYSTEM WITH DATABASE STARTED");
    console.log(` Student Portal: http://localhost:${PORT}`);
    console.log(` Admin Login: http://localhost:${PORT}/admin-login`);
    console.log(` Student Dashboard: http://localhost:${PORT}/dashboard`);
    console.log("\n DEMO CREDENTIALS:");
    console.log("   Students: student001/002/003 - Password: 123456");
    console.log("   Admin: admin / admin123");
    console.log("\n SYSTEM READY - All functions included!");
});