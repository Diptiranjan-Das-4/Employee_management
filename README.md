# Employee Management System (HRMS)

A full-stack **Human Resource Management System (HRMS)** built using the MERN stack (MongoDB, Express.js, React.js, and Node.js). This application helps manage employee records, attendance, leave requests, payroll, and HR operations through a centralized dashboard.

## 🚀 Project Overview

The Employee Management System is designed to simplify HR operations by providing an organized platform for managing employee information, tracking attendance, handling leave requests, and processing payroll.

## ✨ Features

### 1. Employee Management
- Add new employees.
- View employee details.
- Update employee information.
- Delete employee records.
- Manage employee personal and professional details.
- Track employee age and total tenure.

### 2. Attendance Management
- Manage employee attendance.
- Track attendance records.
- Monitor working days and attendance status.

### 3. Leave Management
- Manage employee leave requests.
- View leave records.
- Track leave status.

### 4. Payroll Management
- Generate employee payroll.
- Calculate salary and deductions.
- Configure payroll settings.
- Manage Provident Fund (PF).
- Configure Employee State Insurance (ESI).
- Manage overtime calculations.
- Mark payroll as paid.

### 5. Dashboard and Reports
- View employee information.
- Monitor HR activities.
- Display payroll summaries.
- Access attendance and leave information.

## 🛠️ Technologies Used

### Frontend
- React.js
- Vite
- JavaScript
- Tailwind CSS
- Axios
- React Router DOM
- Lucide React
- Recharts

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcryptjs
- dotenv
- CORS

## 📁 Project Structure

```text
Employee-Management/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── .env
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── assets/
│   │   ├── api.js
│   │   └── App.jsx
│   ├── package.json
│   └── index.html
│
└── README.md
```

*Note: Adjust the folder structure above to match your actual project.*

## ⚙️ Installation and Setup

### Prerequisites

Install the following before running the project:

- Node.js
- MongoDB
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Diptiranjan-Das-4/Employee_management.git
```

### 2. Navigate to the Project

```bash
cd Employee_management
```

### 3. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Start the backend server:

```bash
npm run dev
```

### 4. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend will run at:

```text
http://localhost:5173
```

The backend API will run at:

```text
http://localhost:5000
```

*Note: The commands assume your backend has a `dev` script in package.json. If not, use the start command configured in your project.*

## 🔐 Environment Variables

Never upload your actual `.env` file or secret keys to GitHub.

Use `.env.example` to show the required environment variable names without exposing their values.

## 📌 Future Enhancements

- Employee self-service portal.
- Advanced attendance tracking.
- Automated salary slips.
- Email notifications.
- Advanced analytics and reports.
- Cloud deployment.

## 👨‍💻 Developer

**Diptiranjan Das**

- GitHub: [Diptiranjan-Das-4](https://github.com/Diptiranjan-Das-4)
- Project Repository: [Employee Management System](https://github.com/Diptiranjan-Das-4/Employee_management)

## 📄 License

This project is developed for educational, learning, and demonstration purposes.

---

⭐ If you find this project useful, consider giving the repository a star!
