"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ArrowLeft, Upload, Download, Search, CheckCircle2, AlertCircle, RefreshCw,
  FolderArchive, Trash2, Archive, ShieldAlert, Sparkles, Filter, FileText, Check
} from "lucide-react";
import { ExportType } from "@/domain/types";

interface WorkspaceDetail {
  id: string;
  name: string;
  description: string | null;
  categories: Array<{ id: string; name: string; slug: string; color: string; description?: string | null; _count: { classifications: number } }>;
  _count: { fileItems: number; sourceArchives: number; exportJobs: number };
}

interface FileItem {
  id: string;
  originalName: string;
  originalPath: string;
  extension: string;
  mimeType: string;
  size: number;
  lifecycleState: string;
  classifications: Array<{
    id: string;
    categoryId: string;
    confidenceScore: number;
    aiReason: string | null;
    summary: string | null;
    reviewed: boolean;
    category: { id: string; name: string; color: string };
  }>;
  fileTags: Array<{ tag: { name: string } }>;
}

interface ExportItem {
  id: string;
  name: string;
  exportType: string;
  status: string;
  createdAt: string;
  outputFilePath: string | null;
  lifecycle: { state: string; userAction: string | null } | null;
  _count: { manifestItems: number };
}

interface StorageSummary {
  activeFileCount: number;
  activeBytes: number;
  archivedFileCount: number;
  archivedBytes: number;
  cleanedWorkingCopyCount: number;
  cleanedBytes: number;
  retainedSourceArchivesCount: number;
  originalArchiveBytes: number;
  recentAudits: Array<{ id: string; action: string; itemCount: number; result: string; createdAt: string }>;
}

export default function WorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: workspaceId } = use(params);

  const [workspace, setWorkspace] = useState<WorkspaceDetail | null>(null);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [exports, setExports] = useState<ExportItem[]>([]);
  const [storageSummary, setStorageSummary] = useState<StorageSummary | null>(null);
  const [activeTab, setActiveTab] = useState<"library" | "categories" | "review" | "exports" | "storage">("library");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [lifecycleFilter, setLifecycleFilter] = useState("ACTIVE");

  // Modals
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [selectedExportForAction, setSelectedExportForAction] = useState<ExportItem | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Export creation state
  const [exportName, setExportName] = useState("");
  const [exportCategoryId, setExportCategoryId] = useState("");
  const [exporting, setExporting] = useState(false);

  // Cleanup confirmation state
  const [confirmCleanupCheck, setConfirmCleanupCheck] = useState(false);
  const [executingAction, setExecutingAction] = useState(false);

  useEffect(() => {
    loadAll();
  }, [workspaceId]);

  useEffect(() => {
    loadFiles();
  }, [workspaceId, selectedCategory, searchQuery, lifecycleFilter]);

  async function loadAll() {
    loadWorkspace();
    loadFiles();
    loadExports();
    loadStorageSummary();
  }

  async function loadWorkspace() {
    const res = await fetch(`/api/workspaces/${workspaceId}`);
    if (res.ok) setWorkspace(await res.json());
  }

  async function loadFiles() {
    let url = `/api/workspaces/${workspaceId}/files?lifecycle=${lifecycleFilter}`;
    if (selectedCategory) url += `&categoryId=${selectedCategory}`;
    if (searchQuery) url += `&search=${encodeURIComponent(searchQuery)}`;
    const res = await fetch(url);
    if (res.ok) setFiles(await res.json());
  }

  async function loadExports() {
    const res = await fetch(`/api/workspaces/${workspaceId}/exports`);
    if (res.ok) setExports(await res.json());
  }

  async function loadStorageSummary() {
    const res = await fetch(`/api/workspaces/${workspaceId}/storage-summary`);
    if (res.ok) setStorageSummary(await res.json());
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!uploadFile) return;
    setUploading(true);
    setUploadError(null);

    const formData = new FormData();
    formData.append("file", uploadFile);

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/uploads`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Upload failed");
      } else {
        setIsUploadOpen(false);
        setUploadFile(null);
        loadAll();
      }
    } catch (err: any) {
      setUploadError(err.message || "Network error");
    } finally {
      setUploading(false);
    }
  }

  async function handleCreateExport(e: React.FormEvent) {
    e.preventDefault();
    if (!exportName.trim()) return;
    setExporting(true);

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/exports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: exportName,
          exportType: exportCategoryId ? ExportType.CATEGORY : ExportType.WORKSPACE,
          categoryId: exportCategoryId || undefined,
        }),
      });
      if (res.ok) {
        setIsExportOpen(false);
        setExportName("");
        setExportCategoryId("");
        loadExports();
        setActiveTab("exports");
      }
    } finally {
      setExporting(false);
    }
  }

  async function handleDownload(exportId: string) {
    const res = await fetch(`/api/workspaces/${workspaceId}/exports/${exportId}?action=download`);
    if (res.ok) {
      const data = await res.json();
      // Prompt user with download link or window open
      window.open(data.downloadUrl, "_blank");
      loadExports();
    }
  }

  async function handleLifecycleAction(action: "KEEP" | "ARCHIVE" | "CLEANUP") {
    if (!selectedExportForAction) return;
    setExecutingAction(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/exports/${selectedExportForAction.id}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          confirmCleanup: action === "CLEANUP" ? confirmCleanupCheck : undefined,
        }),
      });
      if (res.ok) {
        setSelectedExportForAction(null);
        setConfirmCleanupCheck(false);
        loadAll();
      }
    } finally {
      setExecutingAction(false);
    }
  }

  async function handleApproveClassification(fileItemId: string, categoryId: string) {
    await fetch(`/api/workspaces/${workspaceId}/classifications`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileItemId, categoryId, reviewed: true }),
    });
    loadFiles();
  }

  function formatBytes(bytes: number): string {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  }

  if (!workspace) {
    return <div className="text-center py-20 text-slate-500">Loading workspace...</div>;
  }

  const reviewQueue = files.filter(
    (f) => f.classifications.length > 0 && !f.classifications[0].reviewed
  );

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <Link href="/" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Workspaces
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-slate-900">{workspace.name}</h1>
            <span className="text-xs bg-slate-100 text-slate-700 font-medium px-2.5 py-0.5 rounded-full">
              {workspace._count.fileItems} total files
            </span>
          </div>
          <p className="text-xs text-slate-500">{workspace.description || "No description provided."}</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsUploadOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow transition flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            Upload ZIP Archive
          </button>
          <button
            onClick={() => setIsExportOpen(true)}
            className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-xs px-4 py-2.5 rounded-xl shadow-sm transition flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            Export Package
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-6 text-sm font-semibold">
        <button
          onClick={() => setActiveTab("library")}
          className={`pb-3 transition relative flex items-center gap-2 ${
            activeTab === "library" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <FileText className="w-4 h-4" />
          File Library ({files.length})
        </button>

        <button
          onClick={() => setActiveTab("categories")}
          className={`pb-3 transition relative flex items-center gap-2 ${
            activeTab === "categories" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Filter className="w-4 h-4" />
          Categories ({workspace.categories.length})
        </button>

        <button
          onClick={() => setActiveTab("review")}
          className={`pb-3 transition relative flex items-center gap-2 ${
            activeTab === "review" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Sparkles className="w-4 h-4 text-purple-600" />
          Review Queue {reviewQueue.length > 0 && <span className="text-xs bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded-full font-bold">{reviewQueue.length}</span>}
        </button>

        <button
          onClick={() => setActiveTab("exports")}
          className={`pb-3 transition relative flex items-center gap-2 ${
            activeTab === "exports" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Download className="w-4 h-4 text-emerald-600" />
          Exports ({exports.length})
        </button>

        <button
          onClick={() => setActiveTab("storage")}
          className={`pb-3 transition relative flex items-center gap-2 ${
            activeTab === "storage" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Archive className="w-4 h-4" />
          Storage & Lifecycle
        </button>
      </div>

      {/* Tab: File Library */}
      {activeTab === "library" && (
        <div className="space-y-4">
          {/* Search and Filters Bar */}
          <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl border border-slate-200">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search by filename, tag, or extension..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Categories</option>
              {workspace.categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <select
              value={lifecycleFilter}
              onChange={(e) => setLifecycleFilter(e.target.value)}
              className="text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ACTIVE">Active Files</option>
              <option value="ARCHIVED">Archived Files</option>
              <option value="REMOVED_FROM_ACTIVE_WORKSPACE">Cleaned Working Copies</option>
            </select>
          </div>

          {/* Files Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            {files.length === 0 ? (
              <div className="text-center py-16 text-slate-400 text-xs">
                No files found matching the criteria. Upload a ZIP archive to get started.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-3">File Name</th>
                      <th className="px-6 py-3">Category</th>
                      <th className="px-6 py-3">Confidence</th>
                      <th className="px-6 py-3">Tags</th>
                      <th className="px-6 py-3">Size</th>
                      <th className="px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {files.map((file) => {
                      const classification = file.classifications[0];
                      return (
                        <tr key={file.id} className="hover:bg-slate-50/80 transition">
                          <td className="px-6 py-4">
                            <div className="font-semibold text-slate-900">{file.originalName}</div>
                            <div className="text-slate-400 text-[10px] truncate max-w-xs">{file.originalPath}</div>
                          </td>
                          <td className="px-6 py-4">
                            {classification?.category ? (
                              <span
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium"
                                style={{
                                  backgroundColor: `${classification.category.color}15`,
                                  color: classification.category.color,
                                }}
                              >
                                {classification.category.name}
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">Uncategorized</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            {classification ? (
                              <span className={`font-semibold ${classification.confidenceScore >= 0.85 ? "text-emerald-600" : "text-amber-600"}`}>
                                {(classification.confidenceScore * 100).toFixed(0)}%
                              </span>
                            ) : "-"}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1">
                              {file.fileTags.map(({ tag }) => (
                                <span key={tag.name} className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px]">
                                  #{tag.name}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-slate-500">{formatBytes(file.size)}</td>
                          <td className="px-6 py-4">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                              {file.lifecycleState}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Categories */}
      {activeTab === "categories" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {workspace.categories.map((cat) => (
            <div
              key={cat.id}
              onClick={() => {
                setSelectedCategory(cat.id);
                setActiveTab("library");
              }}
              className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:shadow-md transition cursor-pointer hover:border-indigo-300"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                  {cat._count.classifications} files
                </span>
              </div>
              <h3 className="font-bold text-slate-900 text-sm">{cat.name}</h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{cat.description || "Category collection"}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tab: Review Queue */}
      {activeTab === "review" && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-900 text-xs flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">AI Recommends, You Control:</span> The AI has flagged these files for your manual approval due to ambiguous contents, low confidence score, or initial draft classification.
            </div>
          </div>

          <div className="space-y-3">
            {reviewQueue.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-xs text-slate-400">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                All files have been reviewed and approved!
              </div>
            ) : (
              reviewQueue.map((file) => {
                const c = file.classifications[0];
                return (
                  <div key={file.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="space-y-1">
                      <div className="font-bold text-slate-900 text-sm">{file.originalName}</div>
                      <div className="text-xs text-slate-500">{c.summary || c.aiReason || "No AI explanation available"}</div>
                      <div className="flex items-center gap-2 text-xs pt-1">
                        <span className="text-slate-400">Recommended:</span>
                        <span className="font-semibold text-indigo-600">{c.category.name}</span>
                        <span className="text-amber-600 font-bold">({(c.confidenceScore * 100).toFixed(0)}% confidence)</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleApproveClassification(file.id, c.categoryId)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-3 py-2 rounded-lg transition flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Tab: Exports */}
      {activeTab === "exports" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-900">Generated Export Packages</h2>
            <button
              onClick={() => setIsExportOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2 rounded-lg transition"
            >
              New Export
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            {exports.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">No export packages generated yet.</div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                  <tr>
                    <th className="px-6 py-3">Package Name</th>
                    <th className="px-6 py-3">Type</th>
                    <th className="px-6 py-3">Files Included</th>
                    <th className="px-6 py-3">Lifecycle State</th>
                    <th className="px-6 py-3">Created</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {exports.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50 transition">
                      <td className="px-6 py-4 font-bold text-slate-900 flex items-center gap-2">
                        <FolderArchive className="w-4 h-4 text-indigo-600" />
                        {exp.name}
                      </td>
                      <td className="px-6 py-4 text-slate-600">{exp.exportType}</td>
                      <td className="px-6 py-4 font-medium">{exp._count.manifestItems} files</td>
                      <td className="px-6 py-4">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                          {exp.lifecycle?.state || "NOT_EXPORTED"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-400">{new Date(exp.createdAt).toLocaleDateString()}</td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => handleDownload(exp.id)}
                          className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-xs px-3 py-1.5 rounded transition inline-flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download
                        </button>
                        <button
                          onClick={() => setSelectedExportForAction(exp)}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs px-3 py-1.5 rounded transition"
                        >
                          Post-Export Choice
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Tab: Storage & Lifecycle Dashboard */}
      {activeTab === "storage" && storageSummary && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="text-xs text-slate-400 uppercase font-bold">Retained Source Archives</div>
              <div className="text-2xl font-black text-slate-900 mt-2">{storageSummary.retainedSourceArchivesCount}</div>
              <div className="text-xs text-slate-500 mt-1">{formatBytes(storageSummary.originalArchiveBytes)} preserved</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="text-xs text-indigo-600 uppercase font-bold">Active Working Copies</div>
              <div className="text-2xl font-black text-indigo-600 mt-2">{storageSummary.activeFileCount}</div>
              <div className="text-xs text-slate-500 mt-1">{formatBytes(storageSummary.activeBytes)} storage</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="text-xs text-purple-600 uppercase font-bold">Archived Storage</div>
              <div className="text-2xl font-black text-purple-600 mt-2">{storageSummary.archivedFileCount}</div>
              <div className="text-xs text-slate-500 mt-1">{formatBytes(storageSummary.archivedBytes)} recoverable</div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="text-xs text-emerald-600 uppercase font-bold">Storage Cleaned</div>
              <div className="text-2xl font-black text-emerald-600 mt-2">{storageSummary.cleanedWorkingCopyCount}</div>
              <div className="text-xs text-slate-500 mt-1">{formatBytes(storageSummary.cleanedBytes)} space reclaimed</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Recent Cleanup & Archive Audits</h3>
            {storageSummary.recentAudits.length === 0 ? (
              <div className="text-xs text-slate-400 py-6 text-center">No lifecycle audits recorded yet.</div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {storageSummary.recentAudits.map((audit) => (
                  <div key={audit.id} className="py-3 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-slate-800">{audit.action}</span>
                      <span className="text-slate-400 ml-2">({audit.itemCount} items)</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded text-[10px]">
                        {audit.result}
                      </span>
                      <span className="text-slate-400">{new Date(audit.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {isUploadOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h2 className="text-lg font-bold text-slate-900">Upload ZIP Archive</h2>
            <p className="text-xs text-slate-500 mt-1">
              Select a ZIP file to extract, inventory, and automatically categorize with AI.
            </p>

            {uploadError && (
              <div className="mt-3 bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            <form onSubmit={handleUpload} className="mt-4 space-y-4">
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-indigo-400 transition cursor-pointer">
                <input
                  type="file"
                  accept=".zip"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="w-full text-xs"
                />
                <p className="text-[11px] text-slate-400 mt-2">
                  Protected with Zip-Slip path traversal defense and anti-zip bomb quotas.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || !uploadFile}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow disabled:opacity-50 transition"
                >
                  {uploading ? "Analyzing & Extracting..." : "Upload & Analyze"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Export Modal */}
      {isExportOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h2 className="text-lg font-bold text-slate-900">Export Tidy ZIP Package</h2>
            <p className="text-xs text-slate-500 mt-1">Package organized files into a clean archive without touching original files.</p>

            <form onSubmit={handleCreateExport} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ZIP Archive Name</label>
                <input
                  type="text"
                  required
                  value={exportName}
                  onChange={(e) => setExportName(e.target.value)}
                  placeholder="e.g. Novel_Collection.zip"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category Scope (Optional)</label>
                <select
                  value={exportCategoryId}
                  onChange={(e) => setExportCategoryId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Full Workspace (All Categories)</option>
                  {workspace.categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsExportOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={exporting || !exportName.trim()}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow disabled:opacity-50 transition"
                >
                  {exporting ? "Generating ZIP..." : "Generate Export"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Post-Export Lifecycle Action Modal (Keep / Archive / Cleanup) */}
      {selectedExportForAction && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h2 className="text-lg font-bold text-slate-900">Post-Export Lifecycle Choice</h2>
            <p className="text-xs text-slate-500 mt-1">
              Export ready: <span className="font-semibold text-slate-800">{selectedExportForAction.name}</span> ({selectedExportForAction._count.manifestItems} files).
            </p>

            <div className="mt-4 space-y-3">
              <div className="border border-slate-200 rounded-xl p-4 hover:border-indigo-400 transition">
                <div className="font-bold text-xs text-slate-900">1. Keep in Active Workspace</div>
                <div className="text-[11px] text-slate-500 mt-0.5">No changes. Files remain searchable and visible in active category view.</div>
                <button
                  onClick={() => handleLifecycleAction("KEEP")}
                  disabled={executingAction}
                  className="mt-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold px-3 py-1.5 rounded transition"
                >
                  Keep in Workspace
                </button>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 hover:border-purple-400 transition">
                <div className="font-bold text-xs text-purple-900">2. Mark Downloaded & Archive</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Removes exported items from active view, but preserves them as recoverable in the archive view.</div>
                <button
                  onClick={() => handleLifecycleAction("ARCHIVE")}
                  disabled={executingAction}
                  className="mt-2 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold px-3 py-1.5 rounded transition"
                >
                  Mark Downloaded & Archive
                </button>
              </div>

              <div className="border border-red-200 bg-red-50/30 rounded-xl p-4">
                <div className="font-bold text-xs text-red-900 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-red-600" />
                  3. Confirmed Cleanup of Working Copies
                </div>
                <ul className="text-[11px] text-red-700 mt-1 space-y-0.5 list-disc pl-4">
                  <li>Applies ONLY to exact manifest items ({selectedExportForAction._count.manifestItems} files).</li>
                  <li>Derived text and search index entries will be removed.</li>
                  <li>Original uploaded ZIP will remain untouched.</li>
                  <li>This action cannot be undone.</li>
                </ul>

                <label className="flex items-center gap-2 mt-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmCleanupCheck}
                    onChange={(e) => setConfirmCleanupCheck(e.target.checked)}
                    className="rounded text-red-600 focus:ring-red-500"
                  />
                  <span className="text-[11px] font-semibold text-red-900">I confirm removal of exported working copies</span>
                </label>

                <button
                  onClick={() => handleLifecycleAction("CLEANUP")}
                  disabled={executingAction || !confirmCleanupCheck}
                  className="mt-3 bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-1.5 rounded transition disabled:opacity-50"
                >
                  Confirm Cleanup Working Copies
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="button"
                onClick={() => setSelectedExportForAction(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
