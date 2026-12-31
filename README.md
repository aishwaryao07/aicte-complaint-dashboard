# AICTE Complaint Dashboard – Complaint 360

A centralized complaint management platform designed to streamline the handling, tracking, and resolution of institutional and student grievances under AICTE.

**Live Demo:** https://aicte-complaint-dashboard-five.vercel.app/

## 📌 About the Project

Complaint 360 is a web-based complaint management system that provides a centralized platform for managing complaints received through different AICTE channels, including the Regional Bureau (RB) and the Public Grievance Redressal Cell (PGRC).

The platform helps reduce duplicate complaints, minimize delays, improve coordination between departments, and provide better visibility into complaint status and resolution.

## 🎯 Problem Statement

Managing complaints across multiple departments and channels can lead to:
- Duplicate complaint submissions.
- Delays in complaint resolution.
- Difficulty tracking complaint status.
- Lack of coordination between departments.
- Inefficient complaint assignment and monitoring.

## 💡 Our Solution

Complaint 360 provides a centralized dashboard where authorized users can manage complaints, assign responsibilities, update statuses, and monitor the complaint resolution process.

## ✨ Key Features

- **Centralized Dashboard:** View and manage complaints from different channels.
- **Complaint Registration:** Submit institutional and student grievances.
- **Complaint Tracking:** Monitor complaints throughout their lifecycle.
- **Status Management:** Update complaints as New, Under Review, Pending Action, Resolved, or Closed.
- **Department Assignment:** Assign complaints to the appropriate bureau or officer.
- **Complaint Handover:** Transfer complaints between responsible departments.
- **Role-Based Access:** Restrict access to authorized users.
- **Duplicate Complaint Management:** Help identify overlapping complaints and reduce repetitive work.
- **Admin Dashboard:** Monitor complaint activities and their progress.

## 🏗️ Technical Architecture

The application follows a client-server architecture.

1. **Frontend Layer:** Provides an interactive dashboard for users and administrators.
2. **Backend Layer:** Handles application logic, authentication, complaint processing, and routing.
3. **Database Layer:** Stores user information, complaint details, assignments, and status updates.
4. **Authentication Layer:** Controls access to authorized users.
5. **Complaint Management Layer:** Handles complaint registration, assignment, tracking, and resolution.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| MongoDB | Database management |
| Express.js | Backend framework |
| React.js | Frontend development |
| Node.js | Server-side runtime |
| HTML5 | Web page structure |
| CSS3 | Styling and layout |
| JavaScript | Application functionality |
| Vercel | Deployment |

## 🔄 Complaint Workflow

1. User registers or logs into the platform.
2. A complaint is submitted with the required details.
3. The complaint appears on the dashboard.
4. The authorized officer reviews the complaint.
5. The complaint is assigned to the appropriate bureau or officer.
6. Its status is updated as action progresses.
7. The complaint is resolved and closed.

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB
- Git

### Installation

**1. Clone the repository**

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
```

**2. Navigate to the project directory**

```bash
cd <PROJECT_FOLDER>
```

**3. Install dependencies**

Install the frontend and backend dependencies in their respective project directories.

```bash
npm install
```

**4. Configure environment variables**

Create a `.env` file in the backend directory and configure the required values according to your application.

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

**5. Run the application**

Start the backend and frontend using the development commands configured in their respective `package.json` files.

**6. Open the application**

Visit the local development URL displayed by your frontend development server.

## 🌍 Social Impact

- Improves transparency in complaint handling.
- Reduces administrative workload.
- Encourages accountability among departments.
- Helps institutions manage grievances efficiently.
- Supports timely resolution of student and institutional complaints.

## 🔮 Future Enhancements

- Automated duplicate complaint detection.
- Advanced complaint analytics and reporting.
- Email and SMS notifications.
- Complaint priority classification.
- Real-time complaint status updates.
- Integration with additional institutional grievance platforms.

## 👩‍💻 Project Team

Developed as a student project focused on improving complaint management and institutional grievance handling.

## 📄 License

This project is developed for educational and demonstration purposes..
