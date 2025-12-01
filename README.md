# CricMind – AI-Ready Cricket Analysis Dashboard

A comprehensive MERN stack web application for cricket analytics with AI-powered insights, user authentication, and advanced data visualization.

## 🎯 Features

### **User Roles**
- **Admin**: Full access to upload CSV data, manage players, and access admin panel
- **User**: View analytics, dashboards, and AI recommendations

### **Core Functionality**
- 🔐 **JWT Authentication** - Secure login/register system
- 📊 **Interactive Dashboard** - KPI cards, charts, and performance metrics
- 👥 **Player Management** - Comprehensive player database with filtering
- 🏏 **Team Analysis** - Team-wise performance comparison
- 🤖 **AI Recommendations** - ML-powered Best XI selection
- 📁 **CSV Upload** - Admin can upload and manage cricket data
- 📱 **Responsive Design** - Works on desktop and mobile

### **Technical Stack**
- **Frontend**: React 18 + Vite + Tailwind CSS + Recharts
- **Backend**: Node.js + Express.js + MongoDB + Mongoose
- **Authentication**: JWT + bcryptjs
- **File Upload**: Multer + CSV parsing
- **UI Components**: Lucide React icons

## 📁 Project Structure

```
final/
├── server/                 # Backend API
│   ├── src/
│   │   ├── controllers/    # Route controllers
│   │   ├── middleware/     # Auth & validation middleware
│   │   ├── models/         # MongoDB models
│   │   ├── routes/         # API routes
│   │   ├── ai/            # AI recommendation logic
│   │   └── index.js       # Server entry point
│   └── package.json
├── client/                 # Frontend React app
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── context/       # React context (Auth)
│   │   ├── utils/         # API utilities
│   │   └── App.jsx        # Main app component
│   └── package.json
├── data/                  # Cricket datasets
└── .env                   # Environment variables
```

## 🚀 Quick Start

### Prerequisites
- **Node.js** 18+ 
- **MongoDB** (local or MongoDB Atlas)
- **Git**

### 1. Clone & Setup Environment

```bash
# Clone the repository
git clone <your-repo-url>
cd final

# Setup environment variables (already configured)
# MongoDB connection string is already set in .env
```

### 2. Backend Setup

```bash
# Navigate to server directory
cd server

# Install dependencies
npm install

# Start the server
npm run dev
```

Server will run on: `http://localhost:4000`

### 3. Frontend Setup

```bash
# Navigate to client directory (new terminal)
cd client

# Install dependencies
npm install

# Start the development server
npm run dev
```

Frontend will run on: `http://localhost:5173`

## 🔑 Demo Accounts

Use these credentials to test the application:

**Admin Account:**
- Email: `admin@cricmind.com`
- Password: `admin123`

**User Account:**
- Email: `user@cricmind.com`
- Password: `user123`

*Note: You can also register new accounts through the registration page.*

## 📊 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update profile

### Players
- `GET /api/players` - Get all players (with filters)
- `GET /api/players/:id` - Get player by ID
- `POST /api/players` - Create player (Admin only)
- `PUT /api/players/:id` - Update player (Admin only)
- `DELETE /api/players/:id` - Delete player (Admin only)
- `GET /api/players/stats` - Get player statistics
- `GET /api/players/teams` - Get all teams

### File Upload
- `POST /api/upload/csv` - Upload CSV file (Admin only)
- `GET /api/upload/history` - Get upload history (Admin only)

### AI Recommendations
- `GET /api/ai/best-xi` - Generate Best XI
- `GET /api/ai/recommendations` - Get player recommendations
- `POST /api/ai/compare` - Compare players

## 📋 CSV Upload Format

For admin users uploading cricket data:

**Required Columns:**
- `name` - Player name
- `team` - Team name
- `role` - Player role (Batsman/Bowler/All-rounder/Wicketkeeper)

**Optional Columns:**
- `runs`, `wickets`, `matches`, `average`, `strikeRate`, `economy`
- `battingStyle`, `bowlingStyle`, `centuries`, `halfCenturies`

## 🎨 UI Features

- **Dark Theme** - Modern dark UI with smooth transitions
- **Responsive Design** - Works on all screen sizes
- **Interactive Charts** - Bar charts, pie charts, line graphs
- **Real-time Updates** - Data refreshes automatically
- **Toast Notifications** - User feedback for all actions
- **Modal Dialogs** - Player details and confirmations

## 🤖 AI Features

The AI recommendation system includes:
- **Best XI Generation** - Optimal team selection based on statistics
- **Player Recommendations** - Suggestions by role and performance
- **Player Comparison** - Statistical comparison between players
- **Performance Scoring** - Algorithmic player rating system

## 🔧 Development

### Adding New Features
1. Backend: Add routes in `server/src/routes/`
2. Frontend: Add pages in `client/src/pages/`
3. Update API utilities in `client/src/utils/api.js`

### Database Schema
- **Users**: Authentication and role management
- **Players**: Comprehensive cricket statistics and metadata

## 🚀 Deployment

### Backend (Render/Railway)
1. Set environment variables
2. Deploy from GitHub
3. Configure MongoDB Atlas connection

### Frontend (Vercel/Netlify)
1. Build the React app: `npm run build`
2. Deploy the `dist` folder
3. Set `VITE_API_URL` to your backend URL

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

---

**CricMind** - Transforming cricket analytics with AI-powered insights! 🏏✨
