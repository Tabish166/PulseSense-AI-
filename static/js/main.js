/**
 * PulseSense AI - Cyber-Medical ICU Telemetry & Clinical Intelligence System
 * Frontend Core Engine: Real-Time WebSockets, Audio Synthesizer & UI Sync
 */

// Web Audio API ICU Telemetry Sound Synthesizer
let audioCtx = null;
let isAudioEnabled = localStorage.getItem('ps_audio_enabled') === 'true';

function initAudioContext() {
    if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
            audioCtx = new AudioContext();
        }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

// Play a subtle clinical ECG heart blip
function playHeartbeatTone(bpm = 75) {
    if (!isAudioEnabled) return;
    try {
        initAudioContext();
        if (!audioCtx) return;

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        // Higher frequency tone for faster heart rates
        const freq = Math.min(1200, Math.max(500, 600 + (bpm - 75) * 4));
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

        gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.08);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start();
        osc.stop(audioCtx.currentTime + 0.09);
    } catch (e) {
        // Audio policy or unsupported
    }
}

// Play clinical ICU alert chime
function playAlertChime(severity = 'WARNING') {
    if (!isAudioEnabled) return;
    try {
        initAudioContext();
        if (!audioCtx) return;

        const now = audioCtx.currentTime;
        const isCritical = severity.toUpperCase() === 'CRITICAL';

        const freqs = isCritical ? [880, 1174, 880, 1174] : [659, 784];
        const step = isCritical ? 0.12 : 0.18;

        freqs.forEach((f, idx) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.type = isCritical ? 'sawtooth' : 'triangle';
            osc.frequency.setValueAtTime(f, now + idx * step);

            gain.gain.setValueAtTime(isCritical ? 0.08 : 0.05, now + idx * step);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + (idx + 1) * step);

            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.start(now + idx * step);
            osc.stop(now + (idx + 1) * step);
        });
    } catch (e) {}
}

// Toggle Audio Telemetry
function toggleAudioTelemetry() {
    initAudioContext();
    isAudioEnabled = !isAudioEnabled;
    localStorage.setItem('ps_audio_enabled', isAudioEnabled ? 'true' : 'false');
    updateAudioButtonUI();
    
    if (isAudioEnabled) {
        playAlertChime('NORMAL');
        showToast('ICU Telemetry Audio Monitoring ENABLED', 'success', 'AUDIO ENGINE');
    } else {
        showToast('ICU Telemetry Audio MUTED', 'info', 'AUDIO ENGINE');
    }
}

function updateAudioButtonUI() {
    const btns = document.querySelectorAll('.audio-toggle-btn');
    btns.forEach(btn => {
        if (isAudioEnabled) {
            btn.classList.remove('muted');
            btn.innerHTML = '🔊 Telemetry Audio: ON';
        } else {
            btn.classList.add('muted');
            btn.innerHTML = '🔇 Telemetry Audio: MUTED';
        }
    });
}

// Initialize Socket.IO connection safely with fallback
let socket;
if (typeof io !== 'undefined') {
    try {
        socket = io({
            transports: ['websocket', 'polling'],
            reconnectionAttempts: 10,
            reconnectionDelay: 1000
        });
        window.socket = socket;
    } catch (e) {
        console.warn('[PulseSense AI] Socket.IO initialization failed, using fallback:', e);
        socket = createFallbackSocket();
    }
} else {
    console.warn('[PulseSense AI] Socket.IO library not loaded, using HTTP polling fallback');
    socket = createFallbackSocket();
}

function createFallbackSocket() {
    const listeners = {};
    const fallback = {
        on: (event, cb) => {
            if (!listeners[event]) listeners[event] = [];
            listeners[event].push(cb);
        },
        emit: (event, data) => {
            console.log('[FallbackSocket] emit:', event, data);
        },
        trigger: (event, data) => {
            if (listeners[event]) {
                listeners[event].forEach(cb => {
                    try { cb(data); } catch(err) { console.error(err); }
                });
            }
        }
    };
    window.socket = fallback;

    // HTTP polling fallback for live dashboard cards and alerts
    setInterval(async () => {
        try {
            const res = await fetch('/api/patients');
            if (res.ok) {
                const data = await res.json();
                const list = Array.isArray(data) ? data : (data.patients || []);
                list.forEach(p => {
                    fallback.trigger('vital_stream', {
                        patient_id: p.patient_id,
                        prediction: p.latest_prediction || 'NORMAL',
                        risk_score: p.latest_risk_score || 12.0,
                        confidence: p.latest_confidence || 98.0,
                        vital: {
                            heart_rate: p.latest_hr || 75,
                            spo2: p.latest_spo2 || 98,
                            temperature: p.latest_temp || 36.8,
                            respiratory_rate: p.latest_rr || 16,
                            systolic_bp: p.latest_sys || 120,
                            diastolic_bp: p.latest_dia || 80,
                            timestamp: new Date().toLocaleTimeString()
                        }
                    });
                });
            }
        } catch (e) {}
    }, 2000);

    return fallback;
}

socket.on('connect', () => {
    console.log('[PulseSense AI] WebSocket Connected to Clinical Telemetry Stream');
    const statusPill = document.getElementById('system-status-indicator');
    if (statusPill) {
        statusPill.innerHTML = '<span class="status-dot"></span> LSTM Neural Engine: Live';
    }
});

socket.on('disconnect', () => {
    console.warn('[PulseSense AI] WebSocket Disconnected');
    const statusPill = document.getElementById('system-status-indicator');
    if (statusPill) {
        statusPill.innerHTML = '<span class="status-dot" style="background:#ef4444;"></span> Telemetry Offline';
    }
});

// Toast Notification Manager
function showToast(message, type = 'info', title = '') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    let icon = '🔔';
    if (type === 'critical') icon = '🚨';
    else if (type === 'warning') icon = '⚠️';
    else if (type === 'success') icon = '✅';

    toast.innerHTML = `
        <div style="font-size: 18px;">${icon}</div>
        <div style="flex:1;">
            ${title ? `<div style="font-weight:700; font-size:12px; text-transform:uppercase; margin-bottom:2px;">${title}</div>` : ''}
            <div>${message}</div>
        </div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(50px)';
        setTimeout(() => toast.remove(), 400);
    }, 4500);
}

// Global Alert Listener from Socket.IO
socket.on('new_alert', (alert) => {
    const type = alert.alert_type.toLowerCase();
    playAlertChime(alert.alert_type);

    showToast(
        `Patient ${alert.patient_id}: ${alert.message}`,
        type,
        `AI ALERT: ${alert.alert_type}`
    );

    // Update active badge in sidebar if exists
    const alertBadge = document.getElementById('sidebar-alert-badge');
    if (alertBadge) {
        let current = parseInt(alertBadge.innerText || '0', 10);
        alertBadge.innerText = current + 1;
        alertBadge.style.display = 'inline-block';
    }
});

// Real-Time Global Stream Synchronization
socket.on('vital_stream', (data) => {
    const pid = data.patient_id;
    const pred = (data.prediction || 'NORMAL').toUpperCase();
    const v = data.vital;

    // Trigger subtle cardiac sound if telemetry is open
    if (window.location.pathname.includes('/monitoring')) {
        playHeartbeatTone(v.heart_rate);
    }
    
    // 1. Update Dashboard Patient Card if present
    const card = document.getElementById(`patient-card-${pid}`);
    if (card) {
        card.classList.remove('status-normal', 'status-warning', 'status-critical');
        card.classList.add(`status-${pred.toLowerCase()}`);

        const badge = card.querySelector('.status-badge');
        if (badge) {
            badge.className = `badge badge-${pred.toLowerCase()} status-badge`;
            badge.innerText = pred;
        }

        const hrEl = card.querySelector('.vital-hr');
        const spo2El = card.querySelector('.vital-spo2');
        const tempEl = card.querySelector('.vital-temp');
        const rrEl = card.querySelector('.vital-rr');
        const bpEl = card.querySelector('.vital-bp');

        if (hrEl) hrEl.innerHTML = `${v.heart_rate} <span class="vital-unit">BPM</span>`;
        if (spo2El) spo2El.innerHTML = `${v.spo2}<span class="vital-unit">%</span>`;
        if (tempEl) tempEl.innerHTML = `${v.temperature}<span class="vital-unit">°C</span>`;
        if (rrEl) rrEl.innerHTML = `${v.respiratory_rate} <span class="vital-unit">RPM</span>`;
        if (bpEl) bpEl.innerHTML = `${v.systolic_bp}/${v.diastolic_bp} <span class="vital-unit">mmHg</span>`;

        const riskEl = card.querySelector('.ai-risk-val');
        if (riskEl) {
            riskEl.innerText = `${data.risk_score}%`;
            riskEl.style.color = pred === 'CRITICAL' ? 'var(--color-critical)' :
                                 pred === 'WARNING' ? 'var(--color-warning)' : 'var(--color-normal)';
        }
    }

    // 2. Update Patient Directory Table Row if present on /patients
    const pRow = document.querySelector(`tr.patient-row[data-id="${pid}"]`);
    if (pRow) {
        const riskCell = pRow.querySelector('.table-risk-badge');
        if (riskCell) {
            riskCell.className = `badge badge-${pred.toLowerCase()} table-risk-badge`;
            riskCell.innerText = `${pred} (${data.risk_score}%)`;
        }
    }
});

// Live Clock in Top Navigation
function updateLiveClock() {
    const clockEl = document.getElementById('live-header-clock');
    if (clockEl) {
        const now = new Date();
        clockEl.innerText = now.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        }) + ' • ' + now.toLocaleTimeString('en-US', { hour12: false });
    }
}
setInterval(updateLiveClock, 1000);
updateLiveClock();

// Modal Open / Close Helpers
function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
}

// Global API Helper for Start/Stop Monitoring
async function toggleMonitoring(patientId, startAction) {
    try {
        const url = `/api/monitoring/${patientId}/${startAction ? 'start' : 'stop'}`;
        const res = await fetch(url, { method: 'POST' });
        const data = await res.json();
        if (data.success) {
            showToast(
                `Patient ${patientId} telemetry stream ${startAction ? 'STARTED' : 'STOPPED'}`,
                startAction ? 'success' : 'info',
                'TELEMETRY STREAM'
            );
            setTimeout(() => window.location.reload(), 600);
        }
    } catch (err) {
        showToast(`Failed to toggle monitoring: ${err.message}`, 'critical');
    }
}

// Initialize audio button state on load
document.addEventListener('DOMContentLoaded', () => {
    updateAudioButtonUI();
});
