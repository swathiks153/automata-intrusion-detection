const http = require('http');
const https = require('https');
const base = 'http://localhost:5000';

function fetch(url, opts) {
    return new Promise((resolve, reject) => {
        const u = new URL(url);
        const lib = u.protocol === 'https:' ? https : http;
        const body = opts && opts.body ? opts.body : null;
        const headers = (opts && opts.headers) || {};
        const method = (opts && opts.method) || 'GET';
        const req = lib.request(u, { method, headers }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                res.json = async () => { try { return JSON.parse(data); } catch(e){ return data } };
                resolve(res);
            });
        });
        req.on('error', reject);
        if (body) req.write(body);
        req.end();
    });
}
const username = 'student003';

async function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }

(async ()=>{
    console.log('Starting demo test for:', username);

    // 1) Request 2FA
    console.log('Requesting 2FA...');
    await fetch(base + '/api/auth/send-2fa', { method: 'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username }) });

    // small delay
    await sleep(300);

    // 2) Read code via debug endpoint
    const dbg = await fetch(base + '/api/admin/debug/2fa?username=' + encodeURIComponent(username));
    const dbgJson = await dbg.json();
    console.log('Debug 2FA response:', dbgJson);
    const code = dbgJson.code;
    if (!code) { console.log('No code found in debug endpoint. Check server logs.'); return; }

    // 3) Verify 2FA
    console.log('Verifying 2FA with code', code);
    const verify = await fetch(base + '/api/auth/verify-2fa', { method: 'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username, code }) });
    console.log('Verify response status:', verify.status, await verify.json());

    // 4) Drive login DFA: perform 3 failed logins to move IP to S3
    console.log('Simulating failed logins to move login DFA state...');
    for (let i=0;i<3;i++){
        const r = await fetch(base + '/api/auth/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username: 'wronguser', password: 'bad' }) });
        console.log('Login attempt', i+1, 'status', r.status);
    }

    // 5) Force failed payments to move payment DFA state
    console.log('Forcing failed payments to drive payment DFA...');
    for (let i=0;i<3;i++){
        const res = await fetch(base + '/api/payment/process', { method: 'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username, amount: 1000, type: 'Tuition Fee', cardNumber:'4111111111111111', forceFail: true }) });
        console.log('Forced fail', i+1, 'status', res.status);
        console.log(await res.json());
        await sleep(200);
    }

    // 6) Check DFA states from admin database endpoint
    console.log('Fetching DFA states (admin view)');
    const dfaResp = await fetch(base + '/api/admin/database?table=dfa');
    const dfaJson = await dfaResp.json();
    console.log('DFA data:', JSON.stringify(dfaJson.data, null, 2));

    // 7) Fetch security logs
    const logsResp = await fetch(base + '/api/admin/security-logs');
    const logsJson = await logsResp.json();
    console.log('Recent security logs:', logsJson.slice(0,10));

    console.log('Demo finished');
})();
