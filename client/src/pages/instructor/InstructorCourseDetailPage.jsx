import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Cpu, FileText, RefreshCw, Trash2, Upload } from 'lucide-react';
import { fetchCourseById } from '../../api/courseApi.js';
import {
  deleteMaterial,
  fetchCourseMaterials,
  fetchProcessingStatus,
  processMaterial,
  uploadMaterial,
} from '../../api/materialApi.js';

const MAX_BYTES = 20 * 1024 * 1024;

export default function InstructorCourseDetailPage() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [courseRes, matRes] = await Promise.all([
        fetchCourseById(id),
        fetchCourseMaterials(id),
      ]);
      setCourse(courseRes.course);
      setMaterials(matRes.materials || []);
    } catch (err) {
      setError(err.message || 'Failed to load course details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'docx'].includes(ext)) {
      setError('Only PDF and DOCX files are supported.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('File size exceeds the 20 MB limit.');
      return;
    }

    setUploading(true);
    setError('');
    try {
      await uploadMaterial(id, file);
      await loadData();
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleProcess = async (materialId) => {
    setProcessingId(materialId);
    setError('');
    try {
      await processMaterial(materialId);
      await loadData();
    } catch (err) {
      setError(err.message || 'Processing failed');
    } finally {
      setProcessingId(null);
    }
  };

  const handleRefreshStatus = async (materialId) => {
    try {
      const data = await fetchProcessingStatus(materialId);
      setMaterials((prev) =>
        prev.map((m) =>
          m.id === materialId ? { ...m, processingStatus: data.processingStatus } : m
        )
      );
    } catch (err) {
      setError(err.message || 'Failed to refresh status');
    }
  };

  const handleDelete = async (material) => {
    if (!window.confirm(`Delete "${material.originalFileName}"?`)) return;
    setError('');
    try {
      await deleteMaterial(material.id);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete material');
    }
  };

  if (loading) {
    return <div className="text-sm text-[var(--color-text-muted)]">Loading course...</div>;
  }

  if (!course) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || 'Course not found'}
        </div>
        <Link to="/instructor/courses" className="text-sm font-medium text-[var(--color-accent)]">
          &larr; Back to Courses
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/instructor/courses"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Courses</span>
      </Link>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">{course.title}</h2>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">
              {course.description || 'No description provided.'}
            </p>
            <p className="mt-2 text-xs text-[var(--color-text-muted)]">
              {course.category || 'Uncategorized'} &middot; {course.difficulty}
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
              course.status === 'published'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
            }`}
          >
            {course.status}
          </span>
        </div>
      </section>

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold">Learning Materials</h3>
            <p className="text-xs text-[var(--color-text-muted)]">
              PDF or DOCX up to 20 MB
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
            <Upload className="h-4 w-4" />
            <span>{uploading ? 'Uploading...' : 'Upload Material'}</span>
            <input
              type="file"
              accept=".pdf,.docx"
              disabled={uploading}
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        {materials.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">
            No materials uploaded for this course yet.
          </p>
        ) : (
          <div className="divide-y divide-[var(--color-border)]">
            {materials.map((mat) => (
              <div key={mat.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{mat.originalFileName}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {(mat.fileSize / 1024).toFixed(1)} KB &middot; Status:{' '}
                      <span className="font-medium capitalize">{mat.processingStatus}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={processingId === mat.id}
                    onClick={() => handleProcess(mat.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium hover:border-[var(--color-accent)] disabled:opacity-50"
                  >
                    <Cpu className="h-3.5 w-3.5" />
                    <span>{processingId === mat.id ? 'Processing...' : 'Process'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRefreshStatus(mat.id)}
                    aria-label="Refresh status"
                    className="rounded-lg border border-[var(--color-border)] p-1.5 text-xs hover:border-[var(--color-accent)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(mat)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
