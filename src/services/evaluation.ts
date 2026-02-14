import { IQuestion, ITestResult } from '../types';
import { Types } from 'mongoose';

export const evaluateTest = (questions: IQuestion[], answers: { questionId: string; answer: string }[]): number => {
  let score = 0;

  answers.forEach((answer) => {
    const question = questions.find((q) => q._id?.toString() === answer.questionId);
    if (!question) return;

    if (question.type === 'mcq' && question.correctAnswer === answer.answer) {
      score += 1;
    }
  });

  return score;
};
