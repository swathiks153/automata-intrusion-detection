class LoginManager {
    constructor() {
        this.loginForm = document.getElementById('loginForm');
        this.statusMessage = document.getElementById('statusMessage');
        this.securityLog = document.getElementById('securityLog');
        this.totalAttempts = document.getElementById('totalAttempts');
        this.failedAttempts = document.getElementById('failedAttempts');
        
        this.initializeEventListeners();
        this.loadSecurityStats();
        setInterval(() => this.loadSecurityStats(), 5000);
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
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(credentials)
            });

            const data = await response.json();

            this.updateDFAState(data.dfaState, data.message);

            if (data.success) {
                this.showNotification('Login successful! Redirecting...', 'success');
                setTimeout(() => {
                    alert('Dashboard would open here in full implementation!');
                }, 1000);
            } else {
                this.showNotification(data.message, 'error');
            }

            this.loadSecurityStats();

        } catch (error) {
            console.error('Login error:', error);
            this.showNotification('Network error. Please try again.', 'error');
        }
    }

    updateDFAState(state, message) {
        document.querySelectorAll('.state').forEach(s => s.classList.remove('active'));
        document.querySelector(`.state[data-state="${state}"]`).classList.add('active');
        
        this.statusMessage.textContent = message;
        this.statusMessage.className = 'status-message';
        
        switch(state) {
            case 'S0':
                this.statusMessage.style.background = 'var(--srm-green)';
                break;
            case 'S1':
                this.statusMessage.style.background = 'var(--srm-yellow)';
                this.statusMessage.style.color = 'black';
                break;
            case 'S2':
                this.statusMessage.style.background = 'var(--srm-orange)';
                break;
            case 'S3':
                this.statusMessage.style.background = 'var(--srm-red)';
                this.showAlertNotification('SECURITY ALERT: Multiple failed login attempts detected!');
                break;
        }
    }

    async loadSecurityStats() {
        try {
            const [logsResponse, statsResponse] = await Promise.all([
                fetch('/api/admin/logs'),
                fetch('/api/admin/stats')
            ]);

            const logs = await logsResponse.json();
            const stats = await statsResponse.json();

            this.updateSecurityLog(logs);
            this.updateStats(stats);
        } catch (error) {
            console.error('Error loading security data:', error);
        }
    }

    updateSecurityLog(logs) {
        this.securityLog.innerHTML = '';
        
        logs.forEach(log => {
            const logEntry = document.createElement('div');
            logEntry.className = 'log-entry';
            
            const time = new Date(log.timestamp).toLocaleTimeString();
            let statusClass = 'safe';
            if (log.dfaState === 'S1') statusClass = 'warning';
            else if (log.dfaState === 'S2') statusClass = 'suspicious';
            else if (log.dfaState === 'S3') statusClass = 'alert';

            logEntry.innerHTML = `
                <span class="time">${time}</span>
                <span class="user">${log.username || 'unknown'}</span>
                <span class="status ${statusClass}">${log.dfaState}</span>
            `;

            this.securityLog.appendChild(logEntry);
        });
    }

    updateStats(stats) {
        this.totalAttempts.textContent = stats.totalAttempts;
        this.failedAttempts.textContent = stats.failedAttempts;
    }

    showNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `alert-notification ${type}`;
        notification.textContent = message;
        notification.style.background = type === 'success' ? 'var(--srm-green)' : 'var(--srm-orange)';
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    showAlertNotification(message) {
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
}

document.addEventListener('DOMContentLoaded', () => {
    new LoginManager();
});