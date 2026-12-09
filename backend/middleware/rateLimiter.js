class RateLimiter {
    constructor() {
        this.requests = new Map();
    }

    checkRateLimit(ip, maxRequests = 5, windowMs = 900000) {
        const now = Date.now();
        const windowStart = now - windowMs;

        if (!this.requests.has(ip)) {
            this.requests.set(ip, []);
        }

        const ipRequests = this.requests.get(ip);
        
        while (ipRequests.length > 0 && ipRequests[0] < windowStart) {
            ipRequests.shift();
        }

        if (ipRequests.length < maxRequests) {
            ipRequests.push(now);
            return { allowed: true, remaining: maxRequests - ipRequests.length };
        } else {
            return { allowed: false, remaining: 0 };
        }
    }
}

module.exports = new RateLimiter();