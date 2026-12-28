import type { Clock } from "@/application/ports/clock";
import type { BackupTracking } from "@/application/ports/project-repository";
import type { ProjectId } from "@/domain/project/hawya-project";
import type { ExportProjectArchiveUseCase } from "@/application/use-cases/export-project-archive";

export class ExportProjectBackupUseCase {
  constructor(
    private readonly exporter: ExportProjectArchiveUseCase,
    private readonly projects: BackupTracking,
    private readonly clock: Clock,
  ) {}

  async execute(projectId: ProjectId, download: (bytes: Uint8Array) => void) {
    const token = await this.projects.readWriteToken(projectId);
    const result = await this.exporter.execute(projectId);
    if (!result.ok) {
      return result;
    }

    download(result.value);
    if (token !== undefined) {
      await this.projects.recordBackup(projectId, token, this.clock.now());
    }
    return result;
  }
}
