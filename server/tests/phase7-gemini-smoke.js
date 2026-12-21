import env from '../src/config/env.js';
import { generateQuestionsFromChunks } from '../src/services/aiService.js';

const isValidQuestion = (q) =>
  Boolean(
    q &&
      typeof q.questionText === 'string' &&
      q.questionText.trim().length > 0 &&
      q.questionType === 'mcq' &&
      Array.isArray(q.options) &&
      q.options.length >= 2 &&
      q.correctAnswer !== undefined &&
      q.correctAnswer !== null &&
      q.sourceChunk
  );

const run = async () => {
  console.log('API key loaded:', Boolean(env.geminiApiKey));
  console.log('Configured model:', env.geminiModel);

  try {
    const questions = await generateQuestionsFromChunks({
      chunks: [
        {
          _id: '507f1f77bcf86cd799439011',
          pageNumber: 1,
          text: 'Photosynthesis is the process by which green plants use sunlight, water, and carbon dioxide to produce glucose and oxygen. Chlorophyll in plant leaves absorbs light energy.',
        },
      ],
      questionCount: 2,
      difficulty: 'easy',
      questionType: 'mcq',
    });

    const structureValid =
      Array.isArray(questions) &&
      questions.length === 2 &&
      questions.every(isValidQuestion);

    console.log('Request succeeded: true');
    console.log('Generated questions:', questions.length);
    console.log('Question structure valid:', structureValid);

    if (!structureValid) {
      process.exit(1);
    }
    process.exit(0);
  } catch (error) {
    console.log('Request succeeded: false');
    console.log('Error:', error.message);
    process.exit(1);
  }
};

run();
