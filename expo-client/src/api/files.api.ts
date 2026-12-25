export type FileType = 'pdf' | 'docx' | 'xlsx' | 'md' | 'txt' | 'image';
export type Folder = {
  _id: string;
  folderName: string;
  parentFolder: string | null;
  updatedAt: string;
};
export type FileItem = {
  _id: string;
  fileName: string;
  type: FileType;
  mimeType: string;
  size: number;
  folder: string | null;
  editable: boolean;
  createdAt: string;
  updatedAt: string;
};
export type FolderContents = {
  folder: Folder | null;
  subFolders: Folder[];
  files: FileItem[];
  usage: { usedBytes: number; quotaBytes: number };
};
export type PathStep = { id: string; name: string };
export type FolderWithPath = {
  id: string;
  name: string;
  parentFolder: string | null;
  path: string;
  pathArray: PathStep[];
};

// Accepts the value with or without a trailing slash or "/api".
const BASE_URL = `${(process.env.EXPO_PUBLIC_API_URL ?? 'https://focus-portal-app.vercel.app')
  .replace(/\/+$/, '')
  .replace(/\/api$/, '')}/api`;

type Auth = {
  getAccessToken: () => Promise<string | null>;
  /** Refreshes the session and returns the new access token, or null if signed out. */
  refreshAccessToken: () => Promise<string | null>;
};

let auth: Auth | null = null;
let refreshing: Promise<string | null> | null = null;

/** Call once at app start, before any files screen renders. */
export function configureFilesApi(next: Auth) {
  auth = next;
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  if (!auth) throw new Error('configureFilesApi() was not called');

  const send = (token: string | null) =>
    fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  let res = await send(await auth.getAccessToken());
  if (res.status === 401) {
    // Share one refresh between requests that fail at the same time.
    refreshing ??= auth.refreshAccessToken().finally(() => (refreshing = null));
    const token = await refreshing;
    if (token) res = await send(token);
  }

  const json = await res.json().catch(() => null);
  if (!res.ok || !json) throw new Error(json?.message ?? `Request failed (${res.status})`);
  return json.data as T;
}

export const folderApi = {
  contents: (folderId: string | null) =>
    request<FolderContents>(folderId ? `/folders/${folderId}` : '/folders/root'),
  create: (folderName: string, parentFolder: string | null) =>
    request<Folder>('/folders/create', 'POST', { folderName, parentFolder }),
  allWithPaths: () => request<FolderWithPath[]>('/folders/all/with-paths'),
  path: (id: string) => request<PathStep[]>(`/folders/${id}/path`),
  rename: (id: string, folderName: string) =>
    request<Folder>(`/folders/${id}/edit`, 'PATCH', { folderName }),
  move: (id: string, newParentId: string | null) =>
    request<Folder>(`/folders/${id}/move`, 'PUT', { newParentId }),
  remove: (id: string) => request<null>(`/folders/${id}/delete`, 'DELETE'),
};

export const fileApi = {
  createUpload: (input: {
    fileName: string;
    mimeType: string;
    size: number;
    folder: string | null;
  }) => request<{ fileId: string; uploadUrl: string }>('/files/upload-url', 'POST', input),
  completeUpload: (id: string) => request<FileItem>(`/files/${id}/complete`, 'POST'),
  create: (fileName: string, type: 'md' | 'txt' | 'xlsx', folder: string | null) =>
    request<FileItem>('/files/create', 'POST', { fileName, type, folder }),
  listInFolder: (folderId: string | null) =>
    request<{ count: number; files: FileItem[] }>(`/files/folder/${folderId ?? 'root'}/files`),
  get: (id: string) => request<FileItem>(`/files/${id}`),
  content: (id: string) => request<{ file: FileItem; content: string }>(`/files/${id}/content`),
  edit: (id: string, content: string) =>
    request<FileItem>(`/files/${id}/edit`, 'PATCH', { content }),
  move: (id: string, folderId: string | null) =>
    request<FileItem>(`/files/${id}/move`, 'PATCH', { folderId }),
  rename: (id: string, fileName: string) =>
    request<FileItem>(`/files/${id}/rename`, 'PATCH', { fileName }),
  remove: (id: string) => request<null>(`/files/delete/${id}`, 'DELETE'),
  viewUrl: (id: string) => request<{ url: string }>(`/files/${id}/view`),
  downloadUrl: (id: string) => request<{ url: string }>(`/files/${id}/download`),
};
