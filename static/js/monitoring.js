/**
 * PulseSense AI - Real-Time Telemetry & PyTorch LSTM Inference Engine
 * Features: High-FPS Phosphor ECG Sweep Canvas, Glowing Multi-Stream Charts, AI Meter
 */

let charts = {};
let ecgAnimationId = null;
let currentBpm = 75;
let currentCondition = 'NORMAL';
const MAX_DATA_POINTS = 25;

function getRgbaColor(colorStr, alpha = 0.12) {
    if (colorStr.startsWith('rgb(')) {
        return colorStr.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
    } else if (colorStr.startsWith('rgba(')) {
        return colorStr.replace(/,[^,]+\)/, `, ${alpha})`);
    }
    return colorStr;
}

// ----------------- Real-Time Phosphor ECG Oscilloscope ----------------- //

function initECGCanvas(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Handle high DPI
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = (rect.width || 800) * dpr;
    canvas.height = (rect.height || 90) * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width || 800;
    const height = rect.height || 90;
    const midY = height / 2;

    let sweepX = 0;
    const sweepSpeed = 2.2;
    const points = new Array(Math.ceil(width)).fill(midY);
    let phase = 0;

    function getECGValue(p) {
        // P-Q-R-S-T cardiac cycle normalized 0 to 1
        const cycle = p % 1.0;
        let val = 0;

        if (cycle > 0.1 && cycle < 0.18) {
            // P Wave (atrial depolarization)
            val = Math.sin((cycle - 0.1) / 0.08 * Math.PI) * 5;
        } else if (cycle >= 0.22 && cycle < 0.25) {
            // Q Wave
            val = -((cycle - 0.22) / 0.03) * 6;
        } else if (cycle >= 0.25 && cycle < 0.30) {
            // R Wave (ventricular spike)
            const rProgress = (cycle - 0.25) / 0.05;
            val = rProgress < 0.5 ? (rProgress * 2 * 32) : ((1 - (rProgress - 0.5) * 2) * 32);
        } else if (cycle >= 0.30 && cycle < 0.34) {
            // S Wave
            val = -((1 - (cycle - 0.30) / 0.04)) * 9;
        } else if (cycle > 0.42 && cycle < 0.56) {
            // T Wave (ventricular repolarization)
            let tAmp = currentCondition === 'CRITICAL' ? 14 : 7;
            val = Math.sin((cycle - 0.42) / 0.14 * Math.PI) * tAmp;
        }

        // Add subtle baseline noise
        val += (Math.random() - 0.5) * 1.2;
        return midY - val;
    }

    function renderLoop() {
        // Increment phase modulated by patient heart rate
        const cycleFreq = (currentBpm / 60) * 0.015;
        phase += cycleFreq;

        // Advance sweep line
        for (let s = 0; s < sweepSpeed; s++) {
            const idx = Math.floor(sweepX);
            if (idx < points.length) {
                points[idx] = getECGValue(phase);
            }
            sweepX = (sweepX + 1) % width;
        }

        // Clear canvas
        ctx.fillStyle = '#030712';
        ctx.fillRect(0, 0, width, height);

        // Draw grid
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.08)';
        ctx.lineWidth = 1;
        for (let x = 0; x < width; x += 25) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();
        }
        for (let y = 0; y < height; y += 20) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }

        // Draw ECG trace with phosphor glow
        ctx.strokeStyle = currentCondition === 'CRITICAL' ? '#ef4444' :
                          currentCondition === 'WARNING' ? '#f59e0b' : '#10b981';
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 8;
        ctx.lineWidth = 2;

        ctx.beginPath();
        let started = false;
        const sweepHead = Math.floor(sweepX);
        const eraseZone = 30;

        for (let x = 0; x < width; x++) {
            // Leave dark gap ahead of sweep head
            if (x >= sweepHead && x < sweepHead + eraseZone) {
                started = false;
                continue;
            }
            if (!started) {
                ctx.moveTo(x, points[x] || midY);
                started = true;
            } else {
                ctx.lineTo(x, points[x] || midY);
            }
        }
        ctx.stroke();

        // Draw glowing sweep head dot
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sweepHead, points[sweepHead] || midY, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ecgAnimationId = requestAnimationFrame(renderLoop);
    }

    if (ecgAnimationId) cancelAnimationFrame(ecgAnimationId);
    renderLoop();
}

// ----------------- Chart.js Telemetry Multi-Stream ----------------- //

function initClinicalChart(canvasId, label, color, minVal, maxVal, unit) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return null;

    return new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: `${label} (${unit})`,
                data: [],
                borderColor: color,
                backgroundColor: getRgbaColor(color, 0.12),
                borderWidth: 2.2,
                pointRadius: 2.5,
                pointHoverRadius: 5,
                pointBackgroundColor: color,
                tension: 0.35,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#64748b', font: { size: 10, family: 'JetBrains Mono' }, maxTicksLimit: 6 }
                },
                y: {
                    min: minVal,
                    max: maxVal,
                    grid: { color: 'rgba(255, 255, 255, 0.08)' },
                    ticks: { color: '#94a3b8', font: { size: 10, family: 'JetBrains Mono' } }
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#0d1527',
                    titleColor: '#fff',
                    bodyColor: color,
                    borderColor: '#1e3056',
                    borderWidth: 1,
                    padding: 10,
                    titleFont: { family: 'JetBrains Mono' },
                    bodyFont: { family: 'JetBrains Mono', weight: 'bold' }
                }
            }
        }
    });
}

function initBloodPressureChart(canvasId) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return null;

    return new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'Systolic (mmHg)',
                    data: [],
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.08)',
                    borderWidth: 2.2,
                    pointRadius: 2.5,
                    tension: 0.35,
                    fill: false
                },
                {
                    label: 'Diastolic (mmHg)',
                    data: [],
                    borderColor: '#38bdf8',
                    backgroundColor: 'rgba(56, 189, 248, 0.08)',
                    borderWidth: 2.2,
                    pointRadius: 2.5,
                    tension: 0.35,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#64748b', font: { size: 10, family: 'JetBrains Mono' }, maxTicksLimit: 6 }
                },
                y: {
                    min: 30,
                    max: 230,
                    grid: { color: 'rgba(255, 255, 255, 0.08)' },
                    ticks: { color: '#94a3b8', font: { size: 10, family: 'JetBrains Mono' } }
                }
            },
            plugins: {
                legend: {
                    labels: { color: '#94a3b8', font: { size: 11, family: 'Plus Jakarta Sans' } }
                },
                tooltip: {
                    backgroundColor: '#0d1527',
                    titleColor: '#fff',
                    borderColor: '#1e3056',
                    borderWidth: 1,
                    padding: 10,
                    titleFont: { family: 'JetBrains Mono' }
                }
            }
        }
    });
}

function appendChartReading(chart, timeLabel, value) {
    if (!chart) return;
    if (chart.data.labels.length >= MAX_DATA_POINTS) {
        chart.data.labels.shift();
        chart.data.datasets[0].data.shift();
    }
    chart.data.labels.push(timeLabel);
    chart.data.datasets[0].data.push(value);
    chart.update('none');
}

function appendBPReading(chart, timeLabel, sys, dia) {
    if (!chart) return;
    if (chart.data.labels.length >= MAX_DATA_POINTS) {
        chart.data.labels.shift();
        chart.data.datasets[0].data.shift();
        chart.data.datasets[1].data.shift();
    }
    chart.data.labels.push(timeLabel);
    chart.data.datasets[0].data.push(sys);
    chart.data.datasets[1].data.push(dia);
    chart.update('none');
}

// ----------------- Monitoring Controller Init ----------------- //

function initMonitoringDashboard(activePatientId, initialVitals = []) {
    // 1. Initialize ECG Sweep Canvas
    initECGCanvas('ecg-lead2-canvas');

    // 2. Initialize Charts
    charts.hr = initClinicalChart('chart-hr', 'Heart Rate', 'rgb(239, 68, 68)', 40, 190, 'BPM');
    charts.spo2 = initClinicalChart('chart-spo2', 'SpO2 Oxygen', 'rgb(14, 165, 233)', 70, 100, '%');
    charts.temp = initClinicalChart('chart-temp', 'Core Temperature', 'rgb(245, 158, 11)', 34, 41.5, '°C');
    charts.rr = initClinicalChart('chart-rr', 'Respiratory Rate', 'rgb(16, 185, 129)', 8, 45, 'RPM');
    charts.bp = initBloodPressureChart('chart-bp');

    // 3. Prepopulate initial vitals if any exist
    if (initialVitals && initialVitals.length > 0) {
        initialVitals.forEach(v => {
            const timeStr = v.timestamp ? (v.timestamp.split(' ')[1] || v.timestamp) : '--:--:--';
            appendChartReading(charts.hr, timeStr, v.heart_rate);
            appendChartReading(charts.spo2, timeStr, v.spo2);
            appendChartReading(charts.temp, timeStr, v.temperature);
            appendChartReading(charts.rr, timeStr, v.respiratory_rate);
            appendBPReading(charts.bp, timeStr, v.systolic_bp, v.diastolic_bp);
        });
        const latest = initialVitals[initialVitals.length - 1];
        currentBpm = latest.heart_rate || 75;
    }

    const activeSocket = window.socket || (typeof socket !== 'undefined' ? socket : null);
    if (activeSocket) {
        activeSocket.emit('join_patient', { patient_id: activePatientId });

        activeSocket.on('vital_stream', (data) => {
            if (data.patient_id !== activePatientId) return;

            const v = data.vital;
            const timeLabel = v.timestamp ? (v.timestamp.split(' ')[1] || v.timestamp) : new Date().toLocaleTimeString();

            currentBpm = v.heart_rate;
            currentCondition = (data.prediction || 'NORMAL').toUpperCase();

            // Update ECG rate label
            const ecgBpmLabel = document.getElementById('ecg-live-hr');
            if (ecgBpmLabel) ecgBpmLabel.innerText = `${Math.round(v.heart_rate)} BPM`;

            // Append Chart data
            appendChartReading(charts.hr, timeLabel, v.heart_rate);
            appendChartReading(charts.spo2, timeLabel, v.spo2);
            appendChartReading(charts.temp, timeLabel, v.temperature);
            appendChartReading(charts.rr, timeLabel, v.respiratory_rate);
            appendBPReading(charts.bp, timeLabel, v.systolic_bp, v.diastolic_bp);

            // Update Live Vital Gauges
            const hrVal = document.getElementById('gauge-hr-val');
            const spo2Val = document.getElementById('gauge-spo2-val');
            const tempVal = document.getElementById('gauge-temp-val');
            const rrVal = document.getElementById('gauge-rr-val');
            const bpVal = document.getElementById('gauge-bp-val');

            if (hrVal) hrVal.innerText = v.heart_rate;
            if (spo2Val) spo2Val.innerText = `${v.spo2}%`;
            if (tempVal) tempVal.innerText = `${v.temperature}°C`;
            if (rrVal) rrVal.innerText = v.respiratory_rate;
            if (bpVal) bpVal.innerText = `${Math.round(v.systolic_bp)}/${Math.round(v.diastolic_bp)}`;

            // Update PyTorch LSTM Deep Learning Panel
            const predBadge = document.getElementById('ai-pred-badge');
            const riskVal = document.getElementById('ai-risk-score');
            const confVal = document.getElementById('ai-confidence-score');
            const riskBar = document.getElementById('ai-risk-bar');

            if (predBadge) {
                predBadge.className = `badge badge-${currentCondition.toLowerCase()}`;
                predBadge.innerText = currentCondition;
            }

            if (riskVal) riskVal.innerText = `${data.risk_score}%`;
            if (confVal) confVal.innerText = `${data.confidence}%`;

            if (riskBar) {
                riskBar.style.width = `${Math.min(100, Math.max(5, data.risk_score))}%`;
                riskBar.style.backgroundColor = currentCondition === 'CRITICAL' ? '#ef4444' :
                                               currentCondition === 'WARNING' ? '#f59e0b' : '#10b981';
            }

            // Update Probability Bars & Percentage Labels
            if (data.probabilities) {
                const normFill = document.getElementById('prob-normal-fill');
                const warnFill = document.getElementById('prob-warning-fill');
                const critFill = document.getElementById('prob-critical-fill');

                const normVal = document.getElementById('prob-normal-val');
                const warnVal = document.getElementById('prob-warning-val');
                const critVal = document.getElementById('prob-critical-val');

                if (normFill) normFill.style.width = `${data.probabilities.NORMAL}%`;
                if (warnFill) warnFill.style.width = `${data.probabilities.WARNING}%`;
                if (critFill) critFill.style.width = `${data.probabilities.CRITICAL}%`;

                if (normVal) normVal.innerText = `${data.probabilities.NORMAL}%`;
                if (warnVal) warnVal.innerText = `${data.probabilities.WARNING}%`;
                if (critVal) critVal.innerText = `${data.probabilities.CRITICAL}%`;
            }
        });
    }

    // Polling fallback
    setInterval(async () => {
        try {
            const res = await fetch(`/api/patients/${activePatientId}/vitals?limit=1`);
            if (res.ok) {
                const data = await res.json();
                if (data.vitals && data.vitals.length > 0) {
                    const latest = data.vitals[0];
                    const timeLabel = latest.timestamp ? (latest.timestamp.split(' ')[1] || latest.timestamp) : new Date().toLocaleTimeString();
                    
                    const hrVal = document.getElementById('gauge-hr-val');
                    if (hrVal && (!hrVal.innerText || hrVal.innerText === '--')) {
                        currentBpm = latest.heart_rate;
                        appendChartReading(charts.hr, timeLabel, latest.heart_rate);
                        appendChartReading(charts.spo2, timeLabel, latest.spo2);
                        appendChartReading(charts.temp, timeLabel, latest.temperature);
                        appendChartReading(charts.rr, timeLabel, latest.respiratory_rate);
                        appendBPReading(charts.bp, timeLabel, latest.systolic_bp, latest.diastolic_bp);

                        hrVal.innerText = latest.heart_rate;
                        const spo2Val = document.getElementById('gauge-spo2-val');
                        if (spo2Val) spo2Val.innerText = `${latest.spo2}%`;
                        const tempVal = document.getElementById('gauge-temp-val');
                        if (tempVal) tempVal.innerText = `${latest.temperature}°C`;
                        const rrVal = document.getElementById('gauge-rr-val');
                        if (rrVal) rrVal.innerText = latest.respiratory_rate;
                        const bpVal = document.getElementById('gauge-bp-val');
                        if (bpVal) bpVal.innerText = `${latest.systolic_bp}/${latest.diastolic_bp}`;
                    }
                }
            }
        } catch(e) {}
    }, 2500);
}

// Scenario Injection Trigger
async function triggerSimulation(patientId, condition) {
    try {
        const res = await fetch(`/api/monitoring/${patientId}/simulate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ condition })
        });
        const data = await res.json();
        if (data.success) {
            currentCondition = condition.toUpperCase();
            showToast(
                `Injected simulated ${condition} physiological trajectory. PyTorch LSTM analyzing...`,
                condition.toLowerCase() === 'normal' ? 'success' : condition.toLowerCase(),
                'CLINICAL SIMULATOR'
            );
        }
    } catch (err) {
        showToast(`Simulation trigger failed: ${err.message}`, 'critical');
    }
}
