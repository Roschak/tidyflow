"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FolderPlus, Layers, FileText, Download, ShieldCheck, Sparkles, ArrowRight } from "lucide-react";

interface Workspace {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  _count: {
    fileItems: number;
    exportJobs: number;
  };
}

export default function Dashboard() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  async function fetchWorkspaces() {
    try {
      const res = await fetch("/api/workspaces");
      if (res.ok) {
        const data = await res.json();
        setWorkspaces(data);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      if (res.ok) {
        setName("");
        setDescription("");
        setIsModalOpen(false);
        fetchWorkspaces();
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-indigo-900 to-indigo-700 rounded-2xl p-8 text-white shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/30 text-indigo-200 mb-3">
            <Sparkles className="w-3.5 h-3.5" /> From messy archives to organized workspaces
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Organize Mixed ZIP Archives with AI</h1>
          <p className="mt-2 text-indigo-100 max-w-2xl text-sm leading-relaxed">
            Upload messy ZIP files, let AI inventory and categorize contents into Writing, Research, Source Code, and Business, review suggestions, and generate tidy packages with a safe post-export cleanup lifecycle.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-white text-indigo-900 hover:bg-indigo-50 font-semibold px-5 py-3 rounded-xl shadow transition flex items-center gap-2 text-sm whitespace-nowrap"
        >
          <FolderPlus className="w-4 h-4 text-indigo-600" />
          Create Workspace
        </button>
      </div>

      {/* Feature Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-start gap-4">
          <div className="bg-indigo-50 p-3 rounded-lg text-indigo-600">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 text-sm">Zip-Slip & Quota Defense</h3>
            <p className="text-xs text-slate-500 mt-1">Prevents path traversal, decompression bombs, and never executes archive contents.</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-start gap-4">
          <div className="bg-purple-50 p-3 rounded-lg text-purple-600">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 text-sm">AI Recommends, User Controls</h3>
            <p className="text-xs text-slate-500 mt-1">Classifies files with confidence scores; low-confidence items enter the review queue.</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-start gap-4">
          <div className="bg-emerald-50 p-3 rounded-lg text-emerald-600">
            <Download className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 text-sm">Post-Export Lifecycle</h3>
            <p className="text-xs text-slate-500 mt-1">Keep, archive, or confirmed cleanup of working copies while retaining original ZIP uploads.</p>
          </div>
        </div>
      </div>

      {/* Workspaces List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-600" />
            Your Workspaces
          </h2>
          <span className="text-xs text-slate-500">{workspaces.length} workspace(s) total</span>
        </div>

        {loading ? (
          <div className="text-center py-12 text-sm text-slate-400">Loading workspaces...</div>
        ) : workspaces.length === 0 ? (
          <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center">
            <FolderPlus className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-800">No workspaces yet</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Create your first workspace to start uploading and organizing messy ZIP files.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs px-4 py-2 rounded-lg transition"
            >
              Create Workspace
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workspaces.map((ws) => (
              <Link
                key={ws.id}
                href={`/workspaces/${ws.id}`}
                className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:shadow-md hover:border-indigo-300 transition group flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-bold text-slate-900 group-hover:text-indigo-600 transition flex items-center justify-between">
                    <span>{ws.name}</span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition" />
                  </h3>
                  <p className="text-xs text-slate-500 mt-2 line-clamp-2">
                    {ws.description || "No description provided."}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1 font-medium text-slate-700">
                      <FileText className="w-3.5 h-3.5 text-indigo-500" />
                      {ws._count.fileItems} files
                    </span>
                    <span className="flex items-center gap-1 font-medium text-slate-700">
                      <Download className="w-3.5 h-3.5 text-emerald-500" />
                      {ws._count.exportJobs} exports
                    </span>
                  </div>
                  <span>{new Date(ws.createdAt).toLocaleDateString()}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Create Workspace Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95">
            <h2 className="text-lg font-bold text-slate-900">Create New Workspace</h2>
            <p className="text-xs text-slate-500 mt-1">A logical boundary for imported ZIPs and file classifications.</p>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Workspace Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. My Old Hard Drive Project"
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description (Optional)</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Notes about the archives in this workspace..."
                  rows={3}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !name.trim()}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow disabled:opacity-50 transition"
                >
                  {creating ? "Creating..." : "Create Workspace"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
