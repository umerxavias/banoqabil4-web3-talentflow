# Assessment Platform Backend

A production-ready job assessment platform built with Express.js, TypeScript, and MongoDB.

## Features

- **Authentication**: JWT-based user authentication
- **Role-Based Access**: Admin and Candidate roles
- **Company Management**: Company admins manage their company data
- **Job Management**: Create, update, delete jobs
- **Assessment System**: MCQ and coding question support with auto-evaluation
- **Application Flow**: Candidates apply to jobs and receive test links
- **Email Notifications**: Test invitations and result emails
- **Logging**: Request logging middleware

## Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Variables
Create a `.env` file in the root directory:
```
PORT=5000
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/assessment-platform
JWT_SECRET=your_jwt_secret_key_here

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM=noreply@assessmentplatform.com

NODE_ENV=development
```

### 3. MongoDB Setup
- Create a MongoDB Atlas account at https://www.mongodb.com/cloud/atlas
- Create a cluster and get your connection string
- Update `MONGODB_URI` in `.env`

### 4. Email Setup (Gmail)
- Enable 2-factor authentication on your Gmail account
- Generate an app password: https://myaccount.google.com/apppasswords
- Use the app password as `SMTP_PASS`

## Running the Server

### Development
```bash
npm run dev
```

### Production
```bash
npm run build
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user

### Companies
- `POST /api/companies` - Create company (admin only)
- `GET /api/companies/:id` - Get company details
- `PUT /api/companies/:id` - Update company (admin only)

### Jobs
- `POST /api/jobs` - Create job (admin only)
- `GET /api/jobs` - Get all jobs
- `GET /api/jobs/:id` - Get job details
- `PUT /api/jobs/:id` - Update job (admin only)
- `DELETE /api/jobs/:id` - Delete job (admin only)

### Assessments
- `POST /api/assessments` - Create assessment (admin only)
- `GET /api/assessments` - Get all assessments
- `GET /api/assessments/:id` - Get assessment details
- `PUT /api/assessments/:id` - Update assessment (admin only)
- `DELETE /api/assessments/:id` - Delete assessment (admin only)

### Applications
- `POST /api/applications/apply` - Apply to job (candidate only)
- `GET /api/applications` - Get applications
- `GET /api/applications/:id` - Get application details

### Tests
- `POST /api/tests/start` - Start test (candidate only)
- `POST /api/tests/submit` - Submit test (candidate only)
- `GET /api/tests/:id` - Get test results

## Project Structure

```
src/
├── config/          # Database configuration
├── controllers/     # Route handlers
├── middlewares/     # Auth, logging middleware
├── models/          # MongoDB schemas
├── routes/          # API routes
├── services/        # Email, evaluation services
├── types/           # TypeScript interfaces
└── index.ts         # Entry point
```

## Testing with Postman

1. **Signup**: POST to `/api/auth/signup` with body:
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "admin"
}
```

2. **Login**: POST to `/api/auth/login` with body:
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

3. Use the returned token in Authorization header: `Bearer <token>`

## Deployment

### Render
1. Push code to GitHub
2. Connect repository to Render
3. Set environment variables
4. Deploy

### Railway
1. Connect GitHub repository
2. Set environment variables
3. Deploy

## License

MIT
