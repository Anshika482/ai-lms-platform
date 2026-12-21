import { useCallback, useEffect, useState } from 'react';
import { Cpu, FileText, Trash2, Upload } from 'lucide-react';
import { fetchInstructorCourses } from '../../api/courseApi.js';
import {
  deleteMaterial,
  fetchCourseMaterials,
  processMaterial,
  uploadMaterial,
} from '../../api/materialApi.js';

const MAX_BYTES = 20 * 1024 * 1024;

export default function InstructorMaterialsPage() {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    const loadCourses = async () => {
      try {
        const data = await fetchInstructorCourses({ page: 1, limit: 50 });
        const list = data.courses || [];
        setCourses(list);
        if (list.length > 0) {
          setSelectedCourseId(list[0]._id);
        } else {
          setLoading(false);
        }
      } catch (err) {
        setError(err.message || 'Failed to load courses');
        setLoading(false);
      }
    };
    loadCourses();
  }, []);

  const loadMaterials = useCallback(async (courseId) => {
    if (!courseId) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchCourseMaterials(courseId);
      setMaterials(data.materials || []);
    } catch (err) {
      setError(err.message || 'Failed to load materials');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedCourseId) {
      loadMaterials(selectedCourseId);
    }
  }, [selectedCourseId, loadMaterials]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedCourseId) return;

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
      await uploadMaterial(selectedCourseId, file);
      await loadMaterials(selectedCourseId);
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleProcess = async (id) => {
    setProcessingId(id);
    setError('');
    try {
      await processMaterial(id);
      await loadMaterials(selectedCourseId);
    } catch (err) {
      setError(err.message || 'Processing failed');
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async (mat) => {
    if (!window.confirm(`Delete "${mat.originalFileName}"?`)) return;
    setError('');
    try {
      await deleteMaterial(mat.id);
      await loadMaterials(selectedCourseId);
    } catch (err) {
      setError(err.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Learning Materials</h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Upload PDF or DOCX files (max 20 MB) and process them for AI generation
          </p>
        </div>

        {selectedCourseId && (
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
            <Upload className="h-4 w-4" />
            <span>{uploading ? 'Uploading...' : 'Upload Material'}</span>
            <input
              type="file"
              accept=".pdf,.docx"
              disabled={uploading}
              onChange={handleUpload}
              className="hidden"
            />
          </label>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {courses.length > 0 && (
        <div className="max-w-sm">
          <label htmlFor="course-select" className="block text-sm font-medium mb-1.5">
            Select Course
          </label>
          <select
            id="course-select"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-card)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
          >
            {courses.map((c) => (
              <option key={c._id} value={c._id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[var(--color-text-muted)]">Loading materials...</div>
      ) : courses.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          Create a course first before uploading materials.
        </div>
      ) : materials.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          No materials uploaded for this course yet.
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] divide-y divide-[var(--color-border)] shadow-sm">
          {materials.map((mat) => (
            <div key={mat.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{mat.originalFileName}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {(mat.fileSize / 1024).toFixed(1)} KB &middot;{' '}
                    <span className="capitalize font-medium">{mat.processingStatus}</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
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
    </div>
  );
}
