const evaluationService = require('../src/services/evaluationService');

describe('evaluateAttempt', () => {
  it('scores answers with one query for the exam questions and options', async () => {
    const connection = {
      query: jest.fn()
        .mockResolvedValueOnce([[{ attempt_id: 12, exam_id: 5 }]])
        .mockResolvedValueOnce([[{ total_marks: 10 }]])
        .mockResolvedValueOnce([[
          { question_id: 1, marks: 3, answered_option_id: 7, correct_option_id: 7 },
          { question_id: 2, marks: 4, answered_option_id: 8, correct_option_id: 9 },
          { question_id: 3, marks: 3, answered_option_id: null, correct_option_id: 10 },
        ]]),
    };

    await expect(evaluationService.evaluateAttempt(12, connection)).resolves.toEqual({
      score: 3,
      totalMarks: 10,
      percentage: 30,
    });
    expect(connection.query).toHaveBeenCalledTimes(3);
    expect(connection.query.mock.calls[2][1]).toEqual([12, 5]);
  });

  it('reports a missing exam instead of dereferencing an empty result', async () => {
    const connection = {
      query: jest.fn()
        .mockResolvedValueOnce([[{ attempt_id: 12, exam_id: 5 }]])
        .mockResolvedValueOnce([[]]),
    };

    await expect(evaluationService.evaluateAttempt(12, connection)).rejects.toThrow('Exam not found');
  });

  it('returns a zero percentage when the exam has no marks', async () => {
    const connection = {
      query: jest.fn()
        .mockResolvedValueOnce([[{ attempt_id: 12, exam_id: 5 }]])
        .mockResolvedValueOnce([[{ total_marks: 0 }]])
        .mockResolvedValueOnce([[]]),
    };

    await expect(evaluationService.evaluateAttempt(12, connection)).resolves.toEqual({
      score: 0,
      totalMarks: 0,
      percentage: 0,
    });
  });
});
