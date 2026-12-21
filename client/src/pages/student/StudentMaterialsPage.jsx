import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { fetchStudentProgress } from '../../api/studentCourseApi.js';
import { fetchStudentCourseMaterials } from '../../api/studentMaterialApi.js';

export default function StudentMaterialsPage() {
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStudentProgress()
      .then((d) => {
        const list = d.progress || [];
        setCourses(list);
        if (list.length > 0) {
          setSelectedCourseId(list[0].courseId);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        setError(err.message || 'Failed to load enrolled courses');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!selectedCourseId) return;
    setLoading(true);
    setError('');
    fetchStudentCourseMaterials(selectedCourseId)
      .then((d) => setMaterials(d.materials || []))
      .catch((err) => setError(err.message || 'Failed to load materials'))
      .finally(() => setLoading(false));
  }, [selectedCourseId]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">My Materials</h2>
        <p className="text-sm text-[var(--color-text-muted)]">
          Learning materials for your enrolled courses
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {courses.length > 0 && (
        <div className="max-w-sm">
          <label htmlFor="student-course-select" className="block text-sm font-medium mb-1.5">
            Select Enrolled Course
          </label>
          <select
            id="student-course-select"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-card)] px-3 py-2 text-sm"
          >
            {courses.map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.courseTitle}
              </option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[var(--color-text-muted)]">Loading materials...</div>
      ) : courses.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          Enroll in a course to access learning materials.
        </div>
      ) : materials.length === 0 ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-8 text-center text-sm text-[var(--color-text-muted)]">
          No materials available for this course yet.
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
                    {(mat.fileSize / 1024).toFixed(1)} KB &middot; Status:{' '}
                    <span className="capitalize font-medium">{mat.processingStatus}</span>
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 dark:bg-white/10 px-2.5 py-0.5 text-xs font-medium capitalize">
                {mat.processingStatus === 'completed' ? 'Ready' : mat.processingStatus}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
