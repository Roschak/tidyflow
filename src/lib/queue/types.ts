import { JobType } from "@/domain/types";

export interface JobPayload {
  jobId: string;
  workspaceId: string;
  type: JobType;
  data: Record<string, unknown>;
}

export interface IQueueService {
  enqueue(job: JobPayload): Promise<void>;
  processJobs(handler: (job: JobPayload) => Promise<void>): Promise<void>;
}
