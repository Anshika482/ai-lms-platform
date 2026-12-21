export const gradeSnapshotAnswer = (snapshot, submittedAnswer) => {
  if (submittedAnswer === undefined || submittedAnswer === null) {
    return {
      isCorrect: false,
      marksAwarded: 0,
      gradedBy: snapshot.questionType === 'short_answer' ? 'instructor' : 'auto',
    };
  }

  if (snapshot.questionType === 'mcq') {
    const isCorrect = String(submittedAnswer).trim() === String(snapshot.correctAnswer).trim();
    return {
      isCorrect,
      marksAwarded: isCorrect ? snapshot.marks : 0,
      gradedBy: 'auto',
    };
  }

  if (snapshot.questionType === 'true_false') {
    const isCorrect = submittedAnswer === snapshot.correctAnswer;
    return {
      isCorrect,
      marksAwarded: isCorrect ? snapshot.marks : 0,
      gradedBy: 'auto',
    };
  }

  // Subjective short_answer requires manual instructor review
  return {
    isCorrect: null,
    marksAwarded: 0,
    gradedBy: 'instructor',
  };
};
