// backend/models/LoginAttempt.js
const mongoose = require('mongoose');

const LoginAttemptSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true
    },
    ipAddress: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['success', 'failure'],
        required: true
    },
    dfaState: {
        type: String,
        enum: ['S0', 'S1', 'S2', 'S3'],
        default: 'S0'
    },
    timestamp: {
        type: Date,
        default: Date.now
    },
    userAgent: String
});

module.exports = mongoose.model('LoginAttempt', LoginAttemptSchema);