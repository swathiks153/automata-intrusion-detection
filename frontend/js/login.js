// frontend/js/login.js
class LoginManager {
    constructor() {
        this.currentState = 'S0';
        this.loginForm = document.getElementById('loginForm');
        this.stateIndicator = document.getElementById('stateIndicator');
        this.statusMessage = document.getElementById('statusMessage');
        this.securityLog = document.getElementById('securityLog');
        
        this.initializeEventListeners();
        this.simulateAdminLogs();
    }

    initializeEventListeners() {
        this.loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });
    }

    async handleLogin() {
        const formData = new FormData(this.loginForm);
        const credentials = {
            username: formData.get('username'),
            password: formData.get('password')
        };

        try {
            const response = await fetch('http://localhost:5000/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(credentials)
            });

            const data = await response.json();

            this.updateDFAState(data.dfaState, data.message);

            if (data.success) {
                // Store token and redirect to dashboard
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                window.location.href = 'dashboard.html';
            } else {
                this.showNotification(data.message, 'error');
            }

            // Update admin log
            this.addToSecurityLog(credentials.username, data.dfaState, data.message);

        } catch (error) {
            console.error('Login error:', error);
            this.showNotification('Network error. Please try again.', 'error');
        }
    }

    updateDFAState(state, message) {
        // Remove active class from all states
        document.querySelectorAll('.state').forEach(s => s.classList.remove('active'));
        
        // Add active class to current state
        document.querySelector(`.state[data-state="${state}"]`).classList.add('active');
        
        // Update status message
        this.statusMessage.textContent = message;
        this.statusMessage.className = 'status-message';
        
        // Add state-specific styling
        switch(state) {
            case 'S0':
                this.statusMessage.style.background = 'var(--srm-green)';
                this.statusMessage.style.color = 'white';
                break;
            case 'S1':
                this.statusMessage.style.background = 'var(--srm-yellow)';
                this.statusMessage.style.color = 'black';
                break;
            case 'S2':
                this.statusMessage.style.background = 'var(--srm-orange)';
                this.statusMessage.style.color = 'white';
                break;
            case 'S3':
                this.statusMessage.style.background = 'var(--srm-red)';
                this.statusMessage.style.color = 'white';
                this.showAlertNotification('Security Alert: Multiple failed login attempts detected!');
                break;
        }
    }

    addToSecurityLog(username, state, message) {
        const now = new Date();
        const timeString = now.toLocaleTimeString();
        
        const logEntry = document.createElement('div');
        logEntry.className = 'log-entry';
        
        let statusClass = 'safe';
        if (state === 'S1') statusClass = 'warning';
        else if (state === 'S2') statusClass = 'suspicious';
        else if (state === 'S3') statusClass = 'alert';

        logEntry.innerHTML = `
            <span class="time">${timeString}</span>
            <span class="user">${username}</span>
            <span class="status ${statusClass}">${state} - ${message.substring(0, 20)}...</span>
        `;

        this.securityLog.prepend(logEntry);
    }

    showNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `alert-notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 5000);
    }

    showAlertNotification(message) {
        // More prominent alert for S3 state
        const alert = document.createElement('div');
        alert.className = 'alert-notification';
        alert.style.background = 'var(--srm-red)';
        alert.style.color = 'white';
        alert.style.fontWeight = 'bold';
        alert.innerHTML = `
            🚨 ${message}
            <br><small>Administrator has been notified</small>
        `;
        
        document.body.appendChild(alert);
        
        setTimeout(() => {
            alert.remove();
        }, 10000);
    }

    simulateAdminLogs() {
        // Simulate some initial log entries
        const sampleLogs = [
            { user: 'admin', state: 'S0', message: 'System startup' },
            { user: 'student001', state: 'S0', message: 'Successful login' },
            { user: 'unknown', state: 'S1', message: 'Failed attempt' }
        ];

        sampleLogs.forEach(log => {
            this.addToSecurityLog(log.user, log.state, log.message);
        });
    }
}

// Initialize login manager when page loads
document.addEventListener('DOMContentLoaded', () => {
    new LoginManager();
});