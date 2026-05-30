# FocusPortal

A full-stack developer community platform where developers can ask questions, share knowledge, connect with other developers, and grow together.

## Overview

**FocusPortal** is a developer-focused Q&A platform designed to help programmers collaborate, solve technical problems, and exchange knowledge.

Users can publish questions, provide answers, interact with posts, follow other developers, and receive real-time notifications about relevant activities.

The platform aims to create a collaborative environment where developers can learn from one another and build meaningful connections.

## Features

### Authentication & Authorization
- User registration and login.
- JWT-based authentication.
- Protected routes and authenticated actions.

### Questions & Answers
- Create, update, and delete questions.
- Organize questions using tags (maximum 5 tags per question).
- Post answers to questions.
- Comment on questions and answers.
- Vote on questions and answers.
- Mark answers as accepted.

### User Interactions
- Follow and unfollow other developers.
- View followers and following lists.
- Explore developer profiles.

### Notifications
- Receive notifications for important activities.
- Follow notifications.
- Answer and comment notifications.
- Vote notifications.
- Accepted-answer notifications.
- Real-time communication using Socket.IO.

### Media & Email
- Cloudinary integration for media uploads.
- Resend integration for email delivery.

## Project Structure

```text
FocusPortal/
├── client/
│   └── src/
│       ├── components/
│       ├── routes/
│       ├── hooks/
│       ├── lib/
│       ├── services/
│       ├── stores/
│       └── ...
│
├── server/
│   └── src/
│       ├── common/
│       ├── config/
│       ├── modules/
│       │   ├── user/
│       │   ├── follow/
│       │   ├── question/
│       │   ├── answer/
│       │   ├── comment/
│       │   ├── vote/
│       │   └── notification/
│       ├── middleware/
│       └── ...
│
└── README.md
```

## Getting Started

Follow these steps to run FocusPortal locally.

### Prerequisites

- Node.js
- npm, pnpm, or another compatible package manager
- MongoDB instance
- Cloudinary account (for media uploads)
- Resend account (for email functionality)

### 1. Clone the Repository

```bash
git clone https://github.com/Suman-Kshetri/focus-portal-app.git

cd focus-portal-app
```

### 2. Backend Setup

```bash
cd server

npm install
```
Start the backend:

```bash
npm run dev
```

### 3. Frontend Setup

Open another terminal:

```bash
cd client

npm install
```

Configure the frontend environment variables in a `.env` file.

```env
VITE_API_URL=http://localhost:8000
```

Start the frontend:

```bash
npm run dev
```