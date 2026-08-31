# 🫀 PulseSense AI — Real-Time ICU Telemetry & Deep Learning Intelligence

<p align="center">
  <strong>An Intelligent Cyber-Medical ICU Surveillance Cockpit Powered by PyTorch LSTM Neural Networks and Real-Time Physiological Telemetry</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/PyTorch-2.x-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white" alt="PyTorch" />
  <img src="https://img.shields.io/badge/Python-3.10%20%7C%203.11%20%7C%203.12-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/Flask--SocketIO-5.3-000000?style=for-the-badge&logo=flask&logoColor=white" alt="Flask-SocketIO" />
  <img src="https://img.shields.io/badge/SQLite-3-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
  <img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" alt="License" />
</p>

---

## 📌 Overview

**PulseSense AI** is a real-time clinical telemetry surveillance platform engineered for Intensive Care Units (ICU) and critical care environments. It continuously ingests 6-channel multi-variate vital signs, feeds sliding temporal sequences into a custom **2-Layer PyTorch LSTM (Long Short-Term Memory)** neural network, and computes immediate deterioration risk scores, acute triage alerts, and categorical health predictions (`NORMAL`, `WARNING`, `CRITICAL`).

Repository: [https://github.com/naushad1483/PulseSenseAI.git](https://github.com/naushad1483/PulseSenseAI.git)

---

## ✨ Key Features

- **🧠 Deep Learning Neural Network Engine**:
  - 2-Layer stacked PyTorch LSTM with dropout regularization and fully connected classification head.
  - Multi-variate sliding sequence input (10 timesteps across 6 clinical features).
  - Softmax probability distributions generating real-time risk scores (0–100%) and model confidence ratings.
- **⚡ High-Frequency Telemetry Streaming**:
  - Sub-second bidirectional WebSocket broadcasting via Flask-SocketIO.
  - 60 FPS phosphor-style canvas ECG sweep visualizer.
  - Interactive Web Audio API clinical ECG heart tone and alert chime synthesizer.
- **🩺 Autoregressive Physiological Simulator**:
  - Independent Brownian motion and Markov drift simulation modeling subtle autonomic variation (respiratory sinus arrhythmia, blood pressure oscillation).
  - Real-time condition simulation switches (`NORMAL`, `WARNING`, `CRITICAL`).
- **🗄️ Clinical Database & Persistence**:
  - SQLite database with WAL (Write-Ahead Logging) and concurrent connection pooling.
  - Complete history logging, patient management directory, and CSV telemetry exports.
- **🛡️ Secure Physician Authentication**:
  - Role-based clinical access with instant 1-click authentication and SHA-256 password hashing.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    subgraph Physiological_Engine [Patient Telemetry Layer]
        A[Autoregressive Markov Vital Simulator] -->|HR, SpO2, Temp, RR, BP| B[Sliding Time-Series Buffer]
    end

    subgraph Deep_Learning_Engine [PyTorch LSTM Inference Engine]
        B -->|Sequence: 10 timesteps x 6 features| C[StandardScaler Normalization]
        C --> D[2-Layer PyTorch LSTM Model]
        D --> E[Softmax Classification & Risk Scoring]
    end

    subgraph Backend_Server [Flask Application Server]
        E -->|Predictions & Risk| F[SQLite Database pulsesense.db]
        E -->|Telemetry Event Packet| G[Flask-SocketIO Broadcaster]
    end

    subgraph Frontend_Cockpit [Cyber-Medical Web Interface]
        G -->|WebSocket Stream| H[Live ICU Telemetry Dashboard]
        G -->|Audio Trigger| I[Web Audio API Heartbeat Synthesizer]
        G -->|Triage Alerts| J[Clinical Alert Notification Center]
    end
```

---

## 🔬 Monitored Physiological Features

| Feature | Clinical Parameter | Standard Healthy Range | Unit |
| :--- | :--- | :--- | :--- |
| `heart_rate` | Heart Rate | 60 – 100 | BPM |
| `spo2` | Blood Oxygen Saturation | 95 – 100 | % |
| `temperature` | Body Temperature | 36.5 – 37.5 | °C |
| `respiratory_rate` | Respiratory Rate | 12 – 20 | Breaths/min |
| `systolic_bp` | Systolic Blood Pressure | 90 – 120 | mmHg |
| `diastolic_bp` | Diastolic Blood Pressure | 60 – 80 | mmHg |

---

## 🚀 Getting Started

### Prerequisites

- **Python**: `3.10` or higher
- **pip** package manager

### 1. Clone the Repository

```bash
git clone https://github.com/naushad1483/PulseSenseAI.git
cd PulseSenseAI
```

### 2. Set Up Virtual Environment

```bash
# Windows
python -m venv .venv
.venv\Scripts\activate

# Linux / macOS
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Train Deep Learning LSTM Model (Optional - Pre-trained weights included)

```bash
python train_model.py
```

### 5. Launch the Application

```bash
python app.py
```

The clinical intelligence server will start on: **`http://localhost:3000`**

---

## 🔐 Demo Credentials

| Role | Username | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Lead Intensivist** | `doctor` | `doctor123` | Full ICU telemetry, monitoring controls, alerts |
| **Chief Medical Officer** | `admin` | `admin123` | Administrative settings & patient management |

*(1-Click instant access buttons are also provided on the login page for rapid clinical demonstration)*

---

## 📡 REST API Reference

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/patients` | `GET` | Retrieve list of all enrolled patients and latest vital snapshot |
| `/api/patients` | `POST` | Register a new ICU patient |
| `/api/patients/<id>` | `GET` / `PUT` / `DELETE` | Retrieve, update, or remove a patient record |
| `/api/patients/<id>/vitals` | `GET` | Get recent time-series vital history readings |
| `/api/monitoring/<id>/start` | `POST` | Start real-time background telemetry streaming |
| `/api/monitoring/<id>/stop` | `POST` | Halt patient telemetry streaming |
| `/api/monitoring/<id>/simulate` | `POST` | Trigger condition shift (`NORMAL`, `WARNING`, `CRITICAL`) |
| `/api/dashboard/stats` | `GET` | Fetch aggregate ICU unit metrics and triage counts |
| `/api/alerts` | `GET` | Fetch clinical alerts filtered by status |
| `/api/alerts/<id>/resolve` | `POST` | Mark alert as resolved by attending physician |
| `/api/history/<id>/export-csv` | `GET` | Download full telemetry & AI prediction history as CSV |
| `/api/model/retrain` | `POST` | Trigger on-demand PyTorch LSTM retraining in memory |

---

## 🧪 Verification & Testing

Run the automated 32-point end-to-end integration test suite:

```bash
python test_integration.py
```

---

## 📁 Repository Structure

```text
PulseSenseAI/
├── app.py                 # Flask server, REST API & WebSocket handlers
├── database.py            # SQLite schema, queries & WAL connection pool
├── model.py               # PyTorch LSTM Neural Network & VitalPredictor class
├── simulator.py           # Brownian motion physiological telemetry generator
├── train_model.py         # Synthetic time-series generator & LSTM training loop
├── test_integration.py    # 32-case end-to-end automated verification suite
├── requirements.txt       # Python package dependencies
├── metadata.json          # Application package configuration
├── static/
│   ├── css/style.css      # Cyber-medical glassmorphism dark stylesheet
│   └── js/
│       ├── main.js        # Web Audio API synthesizer & UI controller
│       ├── monitoring.js  # Phosphor ECG canvas sweep & Chart.js engine
│       └── vendor/        # Chart.js & Socket.IO client bundles
├── templates/
│   ├── base.html          # Clinical cockpit master layout
│   ├── dashboard.html     # Real-time ICU surveillance overview
│   ├── monitoring.html    # 6-channel live telemetry & neural prediction
│   ├── patients.html      # Patient directory & record management
│   ├── alerts.html        # Clinical alert & triage center
│   ├── history.html       # Historical logs & CSV exporter
│   ├── login.html         # Clinical authentication portal
│   └── settings.html      # Neural architecture specifications & controls
└── models/
    ├── lstm_model.pth     # Trained PyTorch neural network weights
    └── scaler.pkl         # Fitted StandardScaler normalization matrix
```

---

## 👤 Author

**Naushad**
- GitHub: [@naushad1483](https://github.com/naushad1483)
- Project Repository: [https://github.com/naushad1483/PulseSenseAI](https://github.com/naushad1483/PulseSenseAI.git)

---

## 📄 License

This project is licensed under the **MIT License**.
