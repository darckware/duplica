export interface ChangelogSection {
  title: string;
  items: string[];
}

export interface ChangelogRelease {
  version: string;
  date: string;
  sections: ChangelogSection[];
}

export interface SystemVersionInfo {
  applicationVersion: string;
  gitSha: string;
  databaseRevision: string;
  changelog?: ChangelogRelease[];
}
