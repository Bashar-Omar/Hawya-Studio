import type { ProjectRepository } from "@/application/ports/project-repository";
import type { SetupDraftRepository } from "@/application/ports/setup-draft-repository";
import type { ProjectId, ProjectMetadata } from "@/domain/project/hawya-project";
import type { ProjectSetupDraft } from "@/domain/project/setup-draft";

export interface ProjectLibraryItem {
  id: ProjectId;
  metadata: ProjectMetadata;
  palette: readonly string[];
  setupDraft?: ProjectSetupDraft;
  backupRecommended: boolean;
}

function activity({ updatedAt, lastOpenedAt }: ProjectMetadata) {
  return Math.max(Date.parse(updatedAt), Date.parse(lastOpenedAt ?? updatedAt));
}

export class ProjectLibraryQuery {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly setupDrafts: SetupDraftRepository,
  ) {}

  async execute(): Promise<ProjectLibraryItem[]> {
    const [projects, drafts] = await Promise.all([
      this.projects.listMetadata(),
      this.setupDrafts.list(),
    ]);
    const draftByProject = new Map(drafts.map((draft) => [draft.projectId, draft]));
    return projects
      .map(({ id, metadata, palette }) => {
        const setupDraft = draftByProject.get(id);
        return {
          id,
          metadata,
          palette: palette ?? [],
          ...(setupDraft ? { setupDraft } : {}),
          backupRecommended: !metadata.lastBackupAt || metadata.updatedAt > metadata.lastBackupAt,
        };
      })
      .sort((left, right) => {
        return activity(right.metadata) - activity(left.metadata);
      });
  }
}
