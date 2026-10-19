// Every backend path in one place, all mounted under /api.
const e = encodeURIComponent;

export const ENDPOINTS = {
  auth: {
    google: '/api/auth/google', // POST
    refresh: '/api/auth/refresh', // POST
    logout: '/api/auth/logout', // POST
  },
  admin: {
    users: '/api/admin/users', // GET ?limit=&cursor=
    user: (id: string) => `/api/admin/users/${e(id)}`, // GET
  },
  users: {
    me: '/api/users/me', // GET
    profile: (username: string) => `/api/users/profile/${e(username)}`, // GET (public)
    updateProfile: '/api/users/profile', // PUT
    upload: '/api/users/upload', // POST (multipart image)
    followers: (username: string) => `/api/users/${e(username)}/followers`, // GET
    following: (username: string) => `/api/users/${e(username)}/following`, // GET
    follow: (username: string) => `/api/users/${e(username)}/follow`, // GET status, POST follow, DELETE unfollow
  },
  notifications: {
    list: '/api/notifications', // GET
    unreadCount: '/api/notifications/unread-count', // GET
    readAll: '/api/notifications/read-all', // PATCH
    read: (id: string) => `/api/notifications/${e(id)}/read`, // PATCH
    remove: (id: string) => `/api/notifications/${e(id)}`, // DELETE
  },
  questions: {
    root: '/api/questions', // GET list, POST create (multipart images)
    byId: (id: string) => `/api/questions/${e(id)}`, // GET, PATCH, DELETE
    vote: (id: string) => `/api/questions/${e(id)}/vote`, // PUT, DELETE
    answers: (id: string) => `/api/questions/${e(id)}/answers`, // GET, POST
    acceptedAnswer: (id: string) => `/api/questions/${e(id)}/accepted-answer`, // PUT, DELETE
  },
  // NOTE: the `/answers` mount path is unconfirmed; check routes.ts before using
  answers: {
    byId: (id: string) => `/api/answers/${e(id)}`, // PATCH, DELETE
    vote: (id: string) => `/api/answers/${e(id)}/vote`, // PUT, DELETE
  },
} as const;
