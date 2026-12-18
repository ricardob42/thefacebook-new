export interface Entry {
  id: string;
  title: string;
  date: string;
  body: string;
  createdAt: number;
}

export interface BackupFile {
  format: 'thefacebook-backup';
  version: 1;
  exportedAt: string;
  posts: Entry[];
}
