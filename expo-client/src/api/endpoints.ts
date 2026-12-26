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
  files: {
    count: '/api/files/count', // GET
    inFolder: (folderId: string) => `/api/files/folders/${e(folderId)}/files`, // GET
  },
  folders: {
    allWithPaths: '/api/folders/all/with-paths', // GET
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
    root: '/api/questions', // GET ?sort=&tag=&q=&author=&unanswered=&feed=&sinceHours=&cursor=&limit=, POST (multipart)
    myStats: '/api/questions/my-stats', // GET
    byId: (id: string) => `/api/questions/${e(id)}`, // GET, PATCH (multipart), DELETE
    vote: (id: string) => `/api/questions/${e(id)}/vote`, // PUT { value: 1 | -1 }, DELETE
    answers: (id: string) => `/api/questions/${e(id)}/answers`, // GET ?cursor=&limit=, POST { body }
    acceptedAnswer: (id: string) => `/api/questions/${e(id)}/accepted-answer`, // PUT { answerId }, DELETE
  },
  answers: {
    mine: '/api/answers/mine', // GET ?cursor=&limit=
    byId: (id: string) => `/api/answers/${e(id)}`, // PATCH { body }, DELETE
    vote: (id: string) => `/api/answers/${e(id)}/vote`, // PUT { value: 1 | -1 }, DELETE
  },
} as const;
