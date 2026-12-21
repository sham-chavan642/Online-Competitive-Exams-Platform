exports.evaluateAttempt = async (attemptId, connection) => {
    const [attempts] = await connection.query('SELECT * FROM attempt WHERE attempt_id = ?', [attemptId]);
    const attempt = attempts[0];
    
    if (!attempt) throw new Error('Attempt not found');
    
    const [examDetails] = await connection.query('SELECT total_marks FROM exam WHERE exam_id = ?', [attempt.exam_id]);
    const exam = examDetails[0];
    if (!exam) throw new Error('Exam not found');
    const totalMarks = Number(exam.total_marks);

    // Fetch all questions and their correct options
    const [questions] = await connection.query('SELECT * FROM question WHERE exam_id = ?', [attempt.exam_id]);
    
    // Fetch all student's answers
    const [answers] = await connection.query('SELECT * FROM answer WHERE attempt_id = ?', [attemptId]);
    
    let score = 0;
    for (const question of questions) {
        if (
            question.correct_option_id != null &&
            question.answered_option_id === question.correct_option_id
        ) {
            score += Number(question.marks);
        }
    }

    const percentage = totalMarks > 0 ? (score / totalMarks) * 100 : 0;

    return {
        score,
        totalMarks,
        percentage
    };
};

exports.finalizeAttempt = async (attempt, connection, autoSubmitted = false) => {
    const evaluation = await exports.evaluateAttempt(attempt.attempt_id, connection);
    const resultStatus = evaluation.percentage >= 50 ? 'PASS' : 'FAIL';

    await connection.query(
        'UPDATE attempt SET status = ?, submitted_at = NOW(), score = ?, auto_submitted = ? WHERE attempt_id = ?',
        ['SUBMITTED', evaluation.score, autoSubmitted ? 1 : 0, attempt.attempt_id]
    );

    const [insertResult] = await connection.query(
        'INSERT INTO result (attempt_id, student_id, exam_id, score, percentage, result_status, generated_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
        [attempt.attempt_id, attempt.student_id, attempt.exam_id, evaluation.score, evaluation.percentage, resultStatus]
    );

    return {
        score: evaluation.score,
        total_marks: evaluation.totalMarks,
        percentage: evaluation.percentage.toFixed(2),
        result_status: resultStatus,
        result_id: insertResult.insertId
    };
};
