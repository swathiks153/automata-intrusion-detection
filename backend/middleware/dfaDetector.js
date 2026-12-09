class DFADetector {
    constructor() {
        this.states = new Map(); // ip -> state tracking
    }

    async trackLoginAttempt(username, ip, isSuccess) {
        let currentState = this.states.get(ip) || 'S0';
        
        if (!isSuccess) {
            // Failed login - transition state
            switch(currentState) {
                case 'S0':
                    currentState = 'S1';
                    break;
                case 'S1':
                    currentState = 'S2';
                    break;
                case 'S2':
                    currentState = 'S3';
                    this.triggerSecurityAlert(username, ip);
                    break;
                case 'S3':
                    // Maintain alert state
                    break;
            }
        } else {
            // Successful login - reset to S0
            currentState = 'S0';
        }

        this.states.set(ip, currentState);
        return currentState;
    }

    triggerSecurityAlert(username, ip) {
        console.log('🚨 🚨 🚨 SECURITY ALERT TRIGGERED!');
        console.log(`🔴 User: ${username}`);
        console.log(`🔴 IP Address: ${ip}`);
        console.log(`🔴 Time: ${new Date().toISOString()}`);
        console.log(`🔴 Action: Three consecutive failed login attempts detected`);
        console.log('🚨 🚨 🚨 Administrator notification should be sent!');
    }

    getState(ip) {
        return this.states.get(ip) || 'S0';
    }

    resetState(ip) {
        this.states.set(ip, 'S0');
    }
}

module.exports = new DFADetector();