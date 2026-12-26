# FocusPortal

A study companion for students and developers: ask and answer questions, keep study files in cloud folders and stay up to date, all from one Android app.

## Features

- **Q&A:** questions with tags and images, answers, voting, accepted answers, and newest, top and unanswered feeds
- **Files:** folders, uploads and search, with a per-user storage limit
- **Social:** public profiles and following
- **Activity:** dashboard counts and in-app notifications
- **Sign-in:** Google, with the app's own access and refresh token sessions

## Architecture

```text
 Android app (Expo)        Website (Next.js)
         |                        |
         | HTTPS /api             | APK download, privacy policy
         v                        v
   API (Express)             Static pages
         |
         +-- MongoDB      data
         +-- Cloudinary   images
         +-- Tigris       files
         +-- Arcjet       abuse protection
```

## Tech stack

| Part    | Stack                                                                           |
| ------- | ------------------------------------------------------------------------------- |
| Mobile  | React Native, Expo, expo-router, NativeWind, React Native Reusables, TypeScript |
| API     | Node.js, Express, TypeScript, MongoDB (Mongoose)                                |
| Website | Next.js 16, React 19, Tailwind CSS v4, Base UI                                  |

## Repository layout

```text
mobile/    Android app
server/    REST API
web/       Website
```

## Getting started

Requires Node.js 20.19 or newer, pnpm for the app and API, a MongoDB database and an Android phone or emulator.

### 1. API

```bash
cd server
pnpm install
cp .env.example .env
pnpm dev
```

| Variable                                                               | Purpose             |
| ---------------------------------------------------------------------- | ------------------- |
| `PORT`                                                                 | API port            |
| `MONGODB_URI`, `DB_NAME`                                               | Database connection |
| `ACCESS_TOKEN_SECRET`, `ACCESS_TOKEN_EXPIRY`                           | Access tokens       |
| `REFRESH_TOKEN_SECRET`, `REFRESH_TOKEN_EXPIRY`                         | Refresh tokens      |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Image storage       |
| `CLIENT_URL`                                                           | Allowed web origin  |

Google sign-in, Tigris and Arcjet need their own keys too. Use the names in your `.env.example`.

### 2. Mobile app

```bash
cd mobile
pnpm install
pnpm expo run:android
```

Set the API base URL and Google client ID in the app's environment file. On a physical phone, `localhost` points to the phone itself, so use your computer's LAN IP or the deployed API.

Build for release with EAS:

```bash
eas build -p android --profile preview      # APK for testers (set buildType to apk)
eas build -p android --profile production   # AAB for Play Store
```

### 3. Website

```bash
cd web
npm install
cp .env.example .env.local
npm run dev
```

| Variable                    | Purpose                             |
| --------------------------- | ----------------------------------- |
| `NEXT_PUBLIC_APK_URL`       | Link to the signed APK              |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Support address on the privacy page |

## API overview

All paths start with `/api`.

| Area          | Endpoints                                                                                       |
| ------------- | ----------------------------------------------------------------------------------------------- |
| Auth          | `/auth/google`, `/auth/refresh`, `/auth/logout`                                                 |
| Users         | `/users/me`, `/users/profile`, `/users/profile/:username`                                       |
| Follow        | `/users/:username/follow`, `/followers`, `/following`                                           |
| Questions     | `/questions`, `/questions/:id`, `/questions/:id/vote`                                           |
| Answers       | `/questions/:id/answers`, `/questions/:id/accepted-answer`, `/answers/:id`, `/answers/:id/vote` |
| Notifications | `/notifications`, `/unread-count`, `/read-all`, `/:id/read`                                     |
| Admin         | `/admin/users`, `/admin/users/:id`                                                              |

## Deployment

- **API:** Vercel. Add the environment variables in the project settings.
- **Website:** Vercel, with `web` as the Root Directory.
- **App:** APK through the website for testing, AAB through Google Play for release.

## Security

- Never commit `.env` files.
- Keep secrets out of the app and out of `NEXT_PUBLIC_` variables, since both can be read by users.

## Roadmap

- [ ] Account deletion in the app and through a web link
- [ ] Play Store release
