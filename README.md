# StyleScore

A fashion and style rating social media application.

## Project Structure

```
StyleScore/
├── frontend/     # React Native (Expo) mobile app
├── backend/      # Node.js/Express API server
└── README.md
```

## Frontend

React Native mobile application built with Expo.

### Tech Stack
- React Native with Expo
- TypeScript
- Firebase Authentication
- Expo Router for navigation

### Getting Started

```bash
cd frontend
yarn install
npx expo start
```

## Backend

Node.js REST API server.

### Tech Stack
- Node.js with Express
- TypeScript
- Prisma ORM
- PostgreSQL
- Redis for caching
- Socket.io for real-time features
- Cloudinary for image storage

### Getting Started

```bash
cd backend
npm install
npm run dev
```

### Environment Variables

Create a `.env` file in the backend directory with the following variables:

```env
DATABASE_URL=
REDIS_URL=
FIREBASE_PROJECT_ID=
FIREBASE_PRIVATE_KEY=
FIREBASE_CLIENT_EMAIL=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
SENTRY_DSN=
```

## License

MIT License
