import { AIClassificationResult } from "@/domain/schemas";
import { ClassificationInput, IAIProvider } from "./types";

export class MockAIProvider implements IAIProvider {
  async classifyFile(input: ClassificationInput): Promise<AIClassificationResult> {
    const ext = input.extension.toLowerCase();
    const name = input.filename.toLowerCase();
    const sample = (input.extractedTextSample || "").toLowerCase();

    // 1. Novel & Writing
    if (
      name.includes("chapter") ||
      name.includes("novel") ||
      name.includes("draft") ||
      name.includes("story") ||
      sample.includes("once upon a time") ||
      sample.includes("character") ||
      sample.includes("protagonist") ||
      sample.includes("dialogue")
    ) {
      return {
        categoryId: this.findCategoryId(input, "novel-writing"),
        subcategory: "draft-chapter",
        tags: ["fiction", "writing", "draft", "story"],
        confidence: 0.92,
        reason: "Filename and document structure indicate creative writing or novel chapter.",
        summary: `Creative writing draft or chapter: ${input.filename}`,
      };
    }

    // 2. Academic & Research
    if (
      name.includes("paper") ||
      name.includes("thesis") ||
      name.includes("journal") ||
      name.includes("research") ||
      name.includes("abstract") ||
      sample.includes("methodology") ||
      sample.includes("abstract") ||
      sample.includes("references") ||
      sample.includes("doi:")
    ) {
      return {
        categoryId: this.findCategoryId(input, "academic-research"),
        subcategory: "research-paper",
        tags: ["academic", "research", "paper", "scientific"],
        confidence: 0.89,
        reason: "Academic markers such as abstract, methodology, or scientific references detected.",
        summary: `Academic research or study document: ${input.filename}`,
      };
    }

    // 3. Software & Development
    const codeExtensions = [
      ".cs", ".ts", ".tsx", ".js", ".jsx", ".py", ".rs", ".go", ".cpp", ".c",
      ".java", ".html", ".css", ".json", ".yaml", ".yml", ".sql", ".sh"
    ];
    if (
      codeExtensions.includes(ext) ||
      name.includes("docker") ||
      name.includes("config") ||
      sample.includes("function") ||
      sample.includes("class ") ||
      sample.includes("import ") ||
      sample.includes("export ")
    ) {
      return {
        categoryId: this.findCategoryId(input, "software-development"),
        subcategory: "source-code",
        tags: ["code", "development", "software", ext.replace(".", "")],
        confidence: 0.95,
        reason: "Recognized programming language extension or source code syntax.",
        summary: `Source code or configuration asset: ${input.filename}`,
      };
    }

    // 4. Business & Finance
    if (
      name.includes("invoice") ||
      name.includes("receipt") ||
      name.includes("finance") ||
      name.includes("tax") ||
      name.includes("budget") ||
      sample.includes("total amount") ||
      sample.includes("invoice number") ||
      sample.includes("payment terms")
    ) {
      return {
        categoryId: this.findCategoryId(input, "business-finance"),
        subcategory: "financial-record",
        tags: ["invoice", "finance", "business", "billing"],
        confidence: 0.91,
        reason: "Financial terms, billing structures, or invoice keywords identified.",
        summary: `Business or financial record: ${input.filename}`,
      };
    }

    // 5. Learning & Education
    if (
      name.includes("lecture") ||
      name.includes("course") ||
      name.includes("tutorial") ||
      name.includes("slide") ||
      name.includes("homework") ||
      sample.includes("syllabus") ||
      sample.includes("assignment")
    ) {
      return {
        categoryId: this.findCategoryId(input, "learning-education"),
        subcategory: "course-material",
        tags: ["education", "course", "learning", "tutorial"],
        confidence: 0.87,
        reason: "Course, educational syllabus, or learning material keywords identified.",
        summary: `Educational or course material: ${input.filename}`,
      };
    }

    // 6. Personal Documents
    if (
      name.includes("resume") ||
      name.includes("cv") ||
      name.includes("passport") ||
      name.includes("certificate") ||
      name.includes("identity")
    ) {
      return {
        categoryId: this.findCategoryId(input, "personal-documents"),
        subcategory: "identity-career",
        tags: ["personal", "document", "resume"],
        confidence: 0.9,
        reason: "Personal career or identification document pattern.",
        summary: `Personal record or resume: ${input.filename}`,
      };
    }

    // 7. Media & Assets
    const mediaExtensions = [".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".mp3", ".wav", ".mp4", ".mov"];
    if (mediaExtensions.includes(ext)) {
      return {
        categoryId: this.findCategoryId(input, "media-assets"),
        subcategory: "digital-asset",
        tags: ["media", "asset", ext.replace(".", "")],
        confidence: 0.94,
        reason: "Digital media file format detected.",
        summary: `Media or visual asset: ${input.filename}`,
      };
    }

    // 8. Fallback: Uncategorized / Needs Review
    return {
      categoryId: this.findCategoryId(input, "uncategorized"),
      tags: ["uncategorized"],
      confidence: 0.45,
      reason: "No distinct pattern matched. Flagged for user review.",
      summary: `Unclassified file requiring manual inspection: ${input.filename}`,
    };
  }

  private findCategoryId(input: ClassificationInput, slug: string): string {
    const match = input.allowedCategories.find((c) => c.slug === slug);
    return match ? match.id : input.allowedCategories[0]?.id || "uncategorized";
  }
}
