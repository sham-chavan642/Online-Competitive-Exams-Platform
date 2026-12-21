exports.evaluateAttempt = async (attemptId, connection) => {
    const [attempts] = await connection.query('SELECT * FROM attempt WHERE attempt_id = ?', [attemptId]);
    const attempt = attempts[0];
    
    if (!attempt) throw new Error('Attempt not found');
    
    const [examDetails] = await connection.query('SELECT total_marks FROM exam WHERE exam_id = ?', [attempt.exam_id]);
    const exam = examDetails[0];
    if (!exam) throw new Error('Exam not found');
    const totalMarks = Number(exam.total_marks);

    const [questions] = await connection.query(`
        SELECT q.question_id, q.marks, a.option_id AS answered_option_id,
            (
                SELECT qo.option_id
                FROM question_option qo
                WHERE qo.question_id = q.question_id AND qo.is_correct = 1
                LIMIT 1
            ) AS correct_option_id
        FROM question q
        LEFT JOIN answer a ON a.question_id = q.question_id AND a.attempt_id = ?
        WHERE q.exam_id = ?
    `, [attemptId, attempt.exam_id]);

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
