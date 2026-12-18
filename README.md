# 🧣 Blanket Run

### Winter Relief NGO Coordination Platform

**Blanket Run** is a community-driven platform designed to help NGOs coordinate blanket donations, manage shelter requests, and organize volunteer deliveries during winter.

The goal is simple: get donated blankets to people who need them through a more organized and transparent process.

---

## 🚀 Key Features

- **Inventory Management:** Track donated blankets and available stock.
- **Shelter Requests:** Submit and manage requests from shelters based on urgency.
- **Request Approval:** Approve or reject shelter requests while managing inventory allocation.
- **Volunteer Coordination:** Allow volunteers to claim available delivery tasks.
- **Duplicate Claim Protection:** Prevent multiple volunteers from claiming the same delivery.
- **Delivery Tracking:** Track delivery progress from assignment to successful delivery.
- **Dashboard:** View inventory, requests, and delivery statistics.

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Node.js, AWS Lambda |
| Cloud Architecture | AWS SAM, API Gateway |
| Database | Amazon DynamoDB |
| SDK | AWS SDK for JavaScript v3 |
| Local Development | Docker, DynamoDB Local |
| Testing | Node.js Test Runner |
| Version Control | Git, GitHub |

## 🏗️ Architecture

```text
React + Vite Frontend
        |
        v
REST API
        |
        v
AWS Lambda Handlers
        |
        v
Repository Layer
        |
        v
DynamoDB / Local Storage
```

The application is designed around serverless AWS architecture. Local development and testing can be performed without deploying resources to an AWS account.

## 📂 Project Structure

```text
Blanket-run/
├── backend/
│   ├── src/
│   │   ├── handlers/
│   │   ├── lib/
│   │   ├── services/
│   │   └── config/
│   └── tests/
├── frontend/
│   └── src/
│       ├── components/
│       └── services/
├── infrastructure/
│   └── template.yaml
├── docs/
├── .env.example
├── .gitignore
├── amplify.yml
└── README.md
```

## ⚙️ Local Setup

### Prerequisites

- Node.js 22+
- npm
- Docker Desktop
- AWS SAM CLI

### 1. Clone the repository

```bash
git clone https://github.com/krrish2005/Blanket-run.git
cd Blanket-run
```

### 2. Install dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 3. Run backend tests

```bash
cd backend
npm test
```

### 4. Start the frontend

```bash
cd frontend
npm run dev
```

For the local Lambda API and DynamoDB Local workflow, follow the environment configuration and instructions in the `infrastructure/` folder.

## 🔒 Reliability & Data Integrity

Blanket Run includes backend safeguards designed to:

- Prevent duplicate volunteer claims.
- Validate shelter request status transitions.
- Prevent inventory from being allocated beyond available stock.
- Track delivery status through defined stages.

## ☁️ AWS Deployment

The project includes AWS SAM infrastructure configuration and an AWS Amplify build configuration.

**AWS cloud deployment is not yet completed.** The repository contains the deployment configuration for future deployment.

## 🎯 Project Goal

To make winter relief coordination more efficient by connecting donation inventory, shelters, and volunteers through one platform.

## 👨‍💻 Developer

**Krrish Malhotra**

GitHub: https://github.com/krrish2005

---

Built with ❤️ for **WeMakeDevs AWS Winter Hacks 2026**.
