// backend/routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const dfaDetector = require('../middleware/dfaDetector');
const rateLimiter = require('../middleware/rateLimiter');

const router = express.Router();

// Login endpoint
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const ip = req.ip || req.connection.remoteAddress;

        // Check rate limit
        const rateLimit = rateLimiter.checkRateLimit(ip);
        if (!rateLimit.allowed) {
            return res.status(429).json({
                success: false,
                message: 'Too many login attempts. Please try again later.',
                dfaState: 'S3'
            });
        }

        // Find user
        const user = await User.findOne({ username });
        
        if (user && await bcrypt.compare(password, user.password)) {
            // Successful login
            const dfaState = await dfaDetector.trackLoginAttempt(username, ip, true);
            
            // Generate token
            const token = jwt.sign(
                { userId: user._id, username: user.username }, 
                process.env.JWT_SECRET || 'automata_secret',
                { expiresIn: '24h' }
            );

            res.json({
                success: true,
                token,
                user: {
                    id: user._id,
                    username: user.username,
                    role: user.role,
                    profile: user.profile
                },
                dfaState
            });
        } else {
            // Failed login
            const dfaState = await dfaDetector.trackLoginAttempt(username, ip, false);
            
            let message = 'Invalid credentials';
            if (dfaState === 'S1') {
                message = 'Invalid credentials - First failed attempt';
            } else if (dfaState === 'S2') {
                message = 'Invalid credentials - Multiple failed attempts detected. Suspicious activity.';
            } else if (dfaState === 'S3') {
                message = 'Account temporarily locked due to suspicious activity. Contact administrator.';
            }

            res.status(401).json({
                success: false,
                message,
                dfaState
            });
        }
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Register endpoint
router.post('/register', async (req, res) => {
    try {
        const { username, password, email, profile } = req.body;

        // Check if user exists
        const existingUser = await User.findOne({ $or: [{ username }, { email }] });
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'User already exists' });
        }

        // Create user
        const user = new User({ username, password, email, profile });
        await user.save();

        res.status(201).json({ success: true, message: 'User created successfully' });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;