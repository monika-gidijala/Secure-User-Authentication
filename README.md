# ShieldAuth - Secure User Authentication System

A secure, full-stack user authentication system built using Node.js, Express, and JWT cookies, paired with a premium vanilla HTML/CSS/JS Single Page Application (SPA) frontend.

## Features

- 🔐 **Secure Login & Registration**: User account creation and authentication.
- 🔑 **Cryptographic Password Hashing**: Utilizes `bcryptjs` for secure password salting and storage.
- 🛡️ **Session Management**: JWT (JSON Web Tokens) stored in secure, `HttpOnly` cookies to protect against Cross-Site Scripting (XSS).
- 🏷️ **Role-Based Access Control (RBAC)**: Support for user roles (`user` and `admin`), restricting access to administrative APIs and UI dashboards.
- 📊 **Interactive Admin Panel**: Authorized administrators can manage users, change roles, and delete accounts dynamically.
- 🎨 **Premium Glassmorphic UI**: High-fidelity dark mode with neon glow effects, floating labels, active focus rings, and custom toast notifications.
- ⚡ **Real-time Password Strength Meter**: Live strength evaluation as the user type.
- 🧪 **API Session Verifier**: Test connection security with a mock terminal verifying server-side JWT states.

---

## File Structure

```text
secure-auth/
├── middleware/
│   └── auth.js        # JWT token and Role validation middlewares
├── public/            # Static assets and SPA frontend
│   ├── index.html     # HTML Layout structure
│   ├── style.css      # Custom glassmorphic styling
│   └── app.js         # Navigation routing and API requests handler
├── db.js              # Persistence file-database manager
├── package.json       # Project dependencies and startup scripts
└── server.js          # Express server endpoints & entrypoint
```

---

## Getting Started

### Prerequisites

- Node.js (v18+)
- npm

### Installation

1. Navigate to the project directory:
   ```bash
   cd secure-auth
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Running the Server

Start the local server by running:
```bash
npm start
```

Once running, open your browser and navigate to **[http://localhost:3000](http://localhost:3000)**.

---

## Default Accounts

The database is seeded with a default administrator account:
- **Email**: `admin@example.com`
- **Password**: `admin123`

You can register any new accounts, which default to the `user` role. Logging in as the Administrator allows you to promote those users to `admin` or delete accounts from the console.
