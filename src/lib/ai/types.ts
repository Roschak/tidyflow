import { AIClassificationResult } from "@/domain/schemas";

export interface ClassificationInput {
  fileId: string;
  filename: string;
  extension: string;
  size: number;
  extractedTextSample?: string;
  allowedCategories: { id: string; name: string; slug: string; description?: string }[];
}

export interface IAIProvider {
  classifyFile(input: ClassificationInput): Promise<AIClassificationResult>;
}
