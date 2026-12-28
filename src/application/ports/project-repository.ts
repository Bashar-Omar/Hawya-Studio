import type { ProjectId, ProjectMetadata, ProjectSnapshot } from "@/domain/project/hawya-project";

export interface ProjectListItem {
  id: ProjectId;
  metadata: ProjectMetadata;
  palette?: readonly string[];
}

/** Compare and update only the backup metadata of the revision we actually archived. */
export interface BackupTracking {
  readWriteToken(id: ProjectId): Promise<string | undefined>;
  recordBackup(id: ProjectId, token: string, timestamp: string): Promise<boolean>;
}

export interface ProjectRepository {
  save(snapshot: ProjectSnapshot): Promise<void>;
  get(projectId: ProjectId): Promise<ProjectSnapshot | undefined>;
  listMetadata(): Promise<ProjectListItem[]>;
  delete(projectId: ProjectId): Promise<void>;
}
