import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { fetchInstructorCourses } from '../../api/courseApi.js';
import { fetchCourseMaterials } from '../../api/materialApi.js';
import { generateQuestions } from '../../api/generationApi.js';

export default function InstructorGenerationPage() {
  const [courses, setCourses] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [materialId, setMaterialId] = useState('');
  const [questionType, setQuestionType] = useState('mcq');
  const [difficulty, setDifficulty] = useState('medium');
  const [questionCount, setQuestionCount] = useState(5);
  const [topic, setTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    fetchInstructorCourses({ page: 1, limit: 50 })
      .then((d) => {
        const list = d.courses || [];
        setCourses(list);
        if (list.length > 0) setCourseId(list[0]._id);
      })
      .catch((err) => setError(err.message || 'Failed to load courses'));
  }, []);

  useEffect(() => {
    if (!courseId) return;
    setMaterialId('');
    fetchCourseMaterials(courseId)
      .then((d) => {
        const completed = (d.materials || []).filter((m) => m.processingStatus === 'completed');
        setMaterials(completed);
        if (completed.length > 0) setMaterialId(completed[0].id);
      })
      .catch((err) => setError(err.message || 'Failed to load materials'));
  }, [courseId]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!courseId || !materialId) {
      setError('Select a course and a processed material first.');
      return;
    }
    setGenerating(true);
    setError('');
    setResult(null);
    try {
      const data = await generateQuestions({
        courseId,
        materialId,
        questionCount: Number(questionCount),
        difficulty,
        questionType,
        ...(topic.trim() ? { topic: topic.trim() } : {}),
      });
      setResult(data);
    } catch (err) {
      setError(err.message || 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">AI Question Generation</h2>
        <p className="text-sm text-[var(--color-text-muted)]">
          Generate draft quiz questions from processed PDF and DOCX materials
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleGenerate}
        className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium mb-1">Course</label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            >
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Processed Material</label>
            <select
              value={materialId}
              onChange={(e) => setMaterialId(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            >
              {materials.length === 0 ? (
                <option value="">No processed materials available</option>
              ) : (
                materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.originalFileName}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium mb-1">Question Type</label>
            <select
              value={questionType}
              onChange={(e) => setQuestionType(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            >
              <option value="mcq">MCQ</option>
              <option value="true_false">True / False</option>
              <option value="short_answer">Short Answer</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Count (1–20)</label>
            <input
              type="number"
              min={1}
              max={20}
              value={questionCount}
              onChange={(e) => setQuestionCount(e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Topic (optional)</label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., Neural Networks"
            className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--bg-page)] px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={generating || !materialId}
          className="inline-flex items-center gap-2 rounded-lg bg-[#E87963] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          <span>{generating ? 'Generating...' : 'Generate Questions'}</span>
        </button>
      </form>

      {result && (
        <section className="rounded-xl border border-[var(--color-border)] bg-[var(--bg-card)] p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">
              Generated {result.generatedCount} Question(s)
            </h3>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
              Pending Review in Question Bank
            </span>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {result.questions.map((q) => (
              <div key={q.id} className="py-3 space-y-1">
                <p className="text-sm font-medium">{q.questionText}</p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Type: {q.questionType} &middot; Difficulty: {q.difficulty} &middot; Status:{' '}
                  {q.approvalStatus}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
