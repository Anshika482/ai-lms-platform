import { useEffect, useState } from 'react';
import { BookOpen, Clock, File, FileText, Link2, PlayCircle, Presentation } from 'lucide-react';
import { fetchStudentProgress } from '../../api/studentCourseApi.js';
import { fetchStudentCourseMaterials } from '../../api/studentMaterialApi.js';
import {
  Badge,
  EmptyState,
  IconRow,
  PageHeader,
  SkeletonRows,
  StatStrip,
  StudentPageContainer,
  Toolbar,
} from '../../components/student/StudentUI.jsx';

const pickMaterialIcon = (fileType = '') => {
  const t = fileType.toLowerCase();
  if (t.includes('pdf') || t.includes('doc')) return FileText;
  if (t.includes('video') || t.includes('mp4')) return PlayCircle;
  if (t.includes('ppt') || t.includes('slide')) return Presentation;
  if (t.includes('link') || t.includes('url')) return Link2;
  return File;
};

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

  const selectedCourse = courses.find((c) => c.courseId === selectedCourseId);
  const recentCount = materials.filter((m) => {
    if (!m.createdAt) return false;
    return Date.now() - new Date(m.createdAt).getTime() <= 7 * 24 * 60 * 60 * 1000;
  }).length;

  return (
    <StudentPageContainer>
      <PageHeader
        title="Study Materials"
        subtitle="Learning materials for your enrolled courses"
      />

      <StatStrip
        stats={[
          { label: 'Total files', value: materials.length, icon: FileText },
          { label: 'Courses covered', value: courses.length, icon: BookOpen },
          { label: 'Recently added', value: recentCount, icon: Clock },
        ]}
      />

      {courses.length > 0 && (
        <Toolbar>
          <select
            aria-label="Filter by course"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="rounded-[12px] border border-[var(--color-border)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--color-text)] outline-none focus:border-[#E87963]"
          >
            {courses.map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.course?.title || 'Untitled Course'}
              </option>
            ))}
          </select>
        </Toolbar>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonRows count={3} />
      ) : materials.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No study materials available"
          hint="Materials uploaded by your instructor will appear here."
        />
      ) : (
        <div className="space-y-3">
          {materials.map((m, idx) => {
            const chips = [];
            if (selectedCourse?.course?.title) chips.push(selectedCourse.course.title);
            if (m.fileSize) chips.push(`${Math.max(1, Math.round(m.fileSize / 1024))} KB`);
            if (m.createdAt) chips.push(new Date(m.createdAt).toLocaleDateString());

            return (
              <IconRow
                key={m.id || m._id || idx}
                index={idx}
                icon={pickMaterialIcon(m.fileType)}
                title={m.title || m.originalName || 'Study Material'}
                description={m.description}
                chips={chips}
                badge={m.fileType ? <Badge>{m.fileType.toUpperCase()}</Badge> : null}
                actionLabel={m.fileUrl ? 'Open' : undefined}
                onAction={m.fileUrl ? () => window.open(m.fileUrl, '_blank', 'noopener,noreferrer') : undefined}
              />
            );
          })}
        </div>
      )}
    </StudentPageContainer>
  );
}
