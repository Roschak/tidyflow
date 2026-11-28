import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { env } from "../env";
import { IQueueService, JobPayload } from "./types";

export class BullMQQueueService implements IQueueService {
  private queue: Queue;
  private connection: IORedis;

  constructor() {
    this.connection = new IORedis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
      enableOfflineQueue: false,
    });
    this.connection.on("error", (err) => {
      console.warn("[BullMQ] Redis connection issue:", err.message);
    });
    this.queue = new Queue("tidyflow-jobs", { connection: this.connection });
  }

  async enqueue(job: JobPayload): Promise<void> {
    await this.queue.add(job.type, job, {
      jobId: job.jobId,
      removeOnComplete: true,
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
    });
  }

  async processJobs(handler: (job: JobPayload) => Promise<void>): Promise<void> {
    new Worker(
      "tidyflow-jobs",
      async (bullJob) => {
        await handler(bullJob.data as JobPayload);
      },
      { connection: this.connection }
    );
  }
}

/**
 * Direct In-Memory queue for testing / offline environments
 */
export class DirectQueueService implements IQueueService {
  private handler: ((job: JobPayload) => Promise<void>) | null = null;

  async enqueue(job: JobPayload): Promise<void> {
    if (this.handler) {
      setTimeout(async () => {
        try {
          await this.handler!(job);
        } catch (err) {
          console.error("Direct queue execution failed:", err);
        }
      }, 0);
    }
  }

  async processJobs(handler: (job: JobPayload) => Promise<void>): Promise<void> {
    this.handler = handler;
  }
}

let queueInstance: IQueueService | null = null;

export function getQueueService(): IQueueService {
  if (queueInstance) return queueInstance;

  if (process.env.NODE_ENV === "test" || !env.REDIS_URL || env.REDIS_URL.includes("localhost:6379")) {
    queueInstance = new DirectQueueService();
  } else {
    try {
      queueInstance = new BullMQQueueService();
    } catch {
      queueInstance = new DirectQueueService();
    }
  }

  return queueInstance;
}

export * from "./types";
