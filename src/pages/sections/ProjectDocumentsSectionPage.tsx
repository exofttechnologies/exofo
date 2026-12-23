import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Folder,
  Upload,
  FileText,
  Download,
  Trash2,
  X,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { projectService } from '../../services/projectService';
import { Project, ProjectDocument } from '../../types';
import { AppPopupModal } from '../../components/AppPopupModal';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB (fits within backend 15 MB JSON limit as base64)

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export const ProjectDocumentsSectionPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [pageError, setPageError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Upload modal state
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [docName, setDocName] = useState('');
  const [docCategory, setDocCategory] = useState<ProjectDocument['category']>('SRS Documents');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Delete confirmation modal state
  const [docToDelete, setDocToDelete] = useState<ProjectDocument | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (!projectId) return;
      setLoading(true);
      setPageError(null);
      try {
        const data = await projectService.getProjectById(projectId);
        if (data) setProject(data);
      } catch (err: any) {
        setPageError(err.message || 'Failed to load project documents.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [projectId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const categories = [
    'All',
    'SRS Documents',
    'Design Files',
    'Development Files',
    'Client Documents',
    'General Documents',
  ];

  const handleFileSelection = (file: File | null) => {
    if (!file) return;
    setUploadError(null);
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError('File is too large. Please upload a file up to 10 MB.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    if (!docName.trim()) {
      setDocName(file.name);
    }
  };

  const resetUploadModal = () => {
    setDocName('');
    setSelectedFile(null);
    setUploadError(null);
    setIsDragging(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setIsUploadOpen(false);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    const finalName = docName.trim() || selectedFile?.name || '';
    if (!finalName) {
      setUploadError('Please enter a document name or select a file.');
      return;
    }

    try {
      setIsUploading(true);
      setUploadError(null);

      let fileUrl: string | undefined;
      if (selectedFile) {
        fileUrl = await readFileAsDataUrl(selectedFile);
      }

      const extensionSource = selectedFile?.name || finalName;
      const ext = extensionSource.includes('.')
        ? extensionSource.split('.').pop()?.toUpperCase() || 'FILE'
        : 'FILE';

      const newDoc: ProjectDocument = {
        id: `doc-${Date.now()}`,
        name: finalName,
        category: docCategory,
        size: selectedFile ? formatFileSize(selectedFile.size) : '—',
        uploadDate: new Date().toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
        uploadedBy: localStorage.getItem('exofo_user_name') || 'Admin',
        fileType: ext,
        ...(fileUrl ? { url: fileUrl } : {}),
      };

      const existingDocs = project.documents || [];
      const updatedDocs = [newDoc, ...existingDocs];
      const updatedProject = await projectService.updateProject(project.id, {
        documents: updatedDocs,
      });

      setProject(updatedProject);
      resetUploadModal();
      showToast(`Uploaded "${finalName}" successfully.`);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to upload document. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = (doc: ProjectDocument) => {
    if (!doc.url) {
      setPageError(`"${doc.name}" does not have an attached file to download.`);
      return;
    }
    const link = document.createElement('a');
    link.href = doc.url;
    link.download = doc.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConfirmDelete = async () => {
    if (!project || !docToDelete) return;
    try {
      setIsDeleting(true);
      setDeleteError(null);
      const updatedDocs = (project.documents || []).filter((d) => d.id !== docToDelete.id);
      const updatedProject = await projectService.updateProject(project.id, {
        documents: updatedDocs,
      });
      setProject(updatedProject);
      showToast(`Deleted "${docToDelete.name}".`);
      setDocToDelete(null);
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete document.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500 font-semibold">Loading documents...</div>;
  if (!project) return null;

  const documents = project.documents || [];
  const filteredDocs = activeCategory === 'All'
    ? documents
    : documents.filter((d) => d.category === activeCategory);

  return (
    <div className="w-full pb-28">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-[calc(env(safe-area-inset-top,0px)+1rem)] inset-x-4 sm:left-auto sm:right-6 sm:max-w-md z-50 animate-fadeIn">
          <div className="flex items-center gap-2.5 px-4 sm:px-5 py-3 rounded-2xl bg-slate-900 text-white shadow-xl font-bold text-xs sm:text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span className="break-words min-w-0">{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          onClick={() => navigate(`/projects/${project.id}`)}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-600 hover:text-black px-3.5 py-1.5 rounded-full bg-white/80 border border-slate-200/80 shadow-2xs transition-all hover:scale-105 active:scale-95"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
          <span>Back to Project Sections</span>
        </button>

        <button
          onClick={() => {
            setUploadError(null);
            setIsUploadOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-all hover:scale-105 active:scale-95"
        >
          <Upload className="w-4 h-4 stroke-[2.5]" />
          <span>Upload Document</span>
        </button>
      </div>

      <div className="mb-6">
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#1261E8] to-[#0645B5] text-white flex items-center justify-center">
            <Folder className="w-4 h-4" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Project Documents ({documents.length})
          </h1>
        </div>
        <p className="text-xs sm:text-sm font-medium text-slate-500">
          SRS specifications, design assets, and client signed agreements for {project.name}.
        </p>
      </div>

      {/* Page Error */}
      {pageError && (
        <div className="mb-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-semibold flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
            <span>{pageError}</span>
          </div>
          <button onClick={() => setPageError(null)} className="text-rose-500 hover:text-rose-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mb-6 pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
              activeCategory === cat
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredDocs.length === 0 ? (
          <div className="md:col-span-2 glass-surface rounded-[26px] p-10 text-center">
            <Folder className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-800">No Documents in this Category</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">Click &quot;Upload Document&quot; to add files.</p>
          </div>
        ) : (
          filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="glass-surface stat-card-hover rounded-[24px] p-5 flex items-center justify-between gap-3 border border-white/80 min-w-0"
            >
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className="w-12 h-12 rounded-[16px] bg-blue-50 text-black flex items-center justify-center flex-shrink-0 font-black text-xs border border-blue-100">
                  <FileText className="w-6 h-6 stroke-[1.8]" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-[10.5px] font-bold text-black uppercase tracking-wider block truncate">
                    {doc.category}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 truncate leading-tight mt-0.5">
                    {doc.name}
                  </h4>
                  <p className="text-xs text-slate-400 font-medium mt-1 truncate">
                    {doc.size} • Uploaded {doc.uploadDate}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownload(doc)}
                  title={doc.url ? 'Download File' : 'No file attached'}
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-blue-600 hover:text-white flex items-center justify-center text-slate-600 transition-colors shadow-2xs"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setDocToDelete(doc);
                  }}
                  title="Delete File"
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-rose-50 hover:text-rose-600 flex items-center justify-center text-slate-400 transition-colors shadow-2xs"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Upload Modal */}
      {isUploadOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 animate-fadeIn"
          onClick={() => !isUploading && resetUploadModal()}
        >
          <div
            className="w-full max-w-md bg-white rounded-[28px] shadow-2xl border border-white/80 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-[#F8FAFF]">
              <h3 className="font-extrabold text-slate-900 text-lg">Upload Project Document</h3>
              <button
                type="button"
                onClick={resetUploadModal}
                disabled={isUploading}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpload} className="p-6 space-y-4">
              {uploadError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Document File Name</label>
                <input
                  type="text"
                  placeholder="e.g. SRS_Payment_Security_v1.pdf"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                <select
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value as any)}
                  className="w-full h-11 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  <option value="SRS Documents">SRS Documents</option>
                  <option value="Design Files">Design Files</option>
                  <option value="Development Files">Development Files</option>
                  <option value="Client Documents">Client Documents</option>
                  <option value="General Documents">General Documents</option>
                </select>
              </div>

              {/* Real File Picker + Drag & Drop Zone */}
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.json,.sql,.fig,.zip,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => handleFileSelection(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleFileSelection(e.dataTransfer.files?.[0] || null);
                  }}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-blue-500 bg-blue-50'
                      : selectedFile
                      ? 'border-emerald-400 bg-emerald-50/50'
                      : 'border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50/30'
                  }`}
                >
                  {selectedFile ? (
                    <>
                      <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-800 truncate">{selectedFile.name}</p>
                      <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                        {formatFileSize(selectedFile.size)} • Click to replace
                      </p>
                    </>
                  ) : (
                    <>
                      <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-700">Drag &amp; drop file or click to select</p>
                      <p className="text-[11px] text-slate-400 mt-1">PDF, DOCX, FIG, SQL, PNG, JPG up to 10 MB</p>
                    </>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={resetUploadModal}
                  disabled={isUploading}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 shadow-sm disabled:opacity-50"
                >
                  {isUploading ? 'Uploading...' : 'Upload File'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Document Confirmation Modal */}
      <AppPopupModal
        isOpen={Boolean(docToDelete)}
        onClose={() => !isDeleting && setDocToDelete(null)}
        variant="danger"
        illustration="trash"
        title="Delete Document?"
        description={
          docToDelete ? (
            <>
              Permanently remove{' '}
              <span className="font-semibold text-slate-800">{docToDelete.name}</span>{' '}
              from this project?
            </>
          ) : null
        }
        primaryLabel={isDeleting ? 'Deleting...' : 'Delete Document'}
        onPrimary={handleConfirmDelete}
        primaryLoading={isDeleting}
        secondaryLabel="Cancel"
        onSecondary={() => setDocToDelete(null)}
        error={deleteError}
      />
    </div>
  );
};
