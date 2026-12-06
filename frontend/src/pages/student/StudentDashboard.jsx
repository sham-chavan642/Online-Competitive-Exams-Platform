import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import useStudent from '../../hooks/useStudent';
import useResults from '../../hooks/useResults';
import AppLayout from '../../components/AppLayout';
import StatCard from '../../components/StatCard';
import ExamCard from '../../components/ExamCard';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import './StudentDashboard.css';
import {
  FileText,
  CheckCircle2,
  Award,
  ArrowRight,
  TrendingUp,
  Sparkles,
  Trophy,
} from 'lucide-react';

const StudentDashboard = () => {
  const { user } = useAuth();
  const { getAvailableExams, availableExams, loading: examsLoading, error: examsError } = useStudent();
  const { getMyResults, myResults, loading: resultsLoading, error: resultsError } = useResults();
  const navigate = useNavigate();
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    getAvailableExams().catch(() => {});
    getMyResults().catch(() => {});
  }, [getAvailableExams, getMyResults, retryCount]);

  const retryDashboard = () => setRetryCount((count) => count + 1);

  const loading = examsLoading || resultsLoading;
  const error = examsError || resultsError;

  const examsList = availableExams || [];
  const resultsList = myResults || [];

  const completedCount = resultsList.length;
  const passedCount = resultsList.filter(
    (r) => r.result_status === 'PASS' || r.status === 'PASS'
  ).length;

  const avgScore = completedCount > 0
    ? (
        resultsList.reduce(
          (acc, curr) => acc + (parseFloat(curr.percentage) || 0),
          0
        ) / completedCount
      ).toFixed(1)
    : 0;

  return (
    <AppLayout title="Student Dashboard">
      <div className="student-dashboard">
        <section className="dashboard-welcome">
          <div className="dashboard-welcome-copy">
            <div className="dashboard-eyebrow">
              <Sparkles size={14} />
              <span>Candidate Examination Portal</span>
            </div>
            <h2 className="dashboard-welcome-title">
              Welcome back, {user?.name || 'Candidate'}!
            </h2>
            <p className="dashboard-welcome-description">
              {examsError
                ? 'Your exam list could not be loaded. Please try again.'
                : <>You have <strong>{examsList.length} active exams</strong> ready for evaluation. Test your knowledge, monitor real-time rankings, and review scorecards.</>}
            </p>
          </div>

          <button className="btn dashboard-explore-button" onClick={() => navigate('/student/exams')}>
            <span>Explore Exams</span>
            <ArrowRight size={16} />
          </button>
        </section>

        <ErrorMessage message={error} />

        <div className="grid grid-cols-4 gap-4 mb-8 dashboard-stats">
        <StatCard
          title="Available Exams"
          value={examsLoading || examsError ? '—' : examsList.length}
          subtitle="Ready to attempt"
          icon={FileText}
          color="primary"
        />

        <StatCard
          title="Tests Completed"
          value={resultsLoading || resultsError ? '—' : completedCount}
          subtitle="Evaluation finalized"
          icon={CheckCircle2}
          color="success"
        />

        <StatCard
          title="Average Score"
          value={resultsLoading || resultsError ? '—' : `${avgScore}%`}
          subtitle="Across all attempts"
          icon={TrendingUp}
          color="warning"
        />

        <StatCard
          title="Exams Passed"
          value={resultsLoading || resultsError ? '—' : passedCount}
          subtitle={
            resultsLoading
              ? 'Loading results...'
              : resultsError
                ? 'Results unavailable'
                : `${completedCount > 0 ? ((passedCount / completedCount) * 100).toFixed(0) : 0}% passing rate`
          }
          icon={Award}
          color="primary"
        />
      </div>

        <div className="grid grid-cols-1 gap-8 mb-8 dashboard-content">
          <section className="dashboard-section">
            <div className="flex justify-between items-center mb-4 dashboard-section-header">
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Recommended Exams</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                Active tests available for your enrolled topics
              </p>
            </div>
            {examsList.length > 0 && (
              <button
                className="btn btn-outline btn-sm"
                onClick={() => navigate('/student/exams')}
              >
                <span>View All ({examsList.length})</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>

          {examsError ? (
            <EmptyState
              icon={FileText}
              title="Exams couldn't be loaded"
              description="Check your connection and try again."
              actionText="Try again"
              onAction={retryDashboard}
            />
          ) : loading && examsList.length === 0 ? (
            <Loading text="Loading available examinations..." />
          ) : examsList.length > 0 ? (
            <div className="grid grid-cols-3 gap-4 dashboard-exam-grid">
              {examsList.slice(0, 3).map((exam) => (
                <ExamCard
                  key={exam.exam_id || exam.id}
                  exam={{
                    ...exam,
                    title: exam.exam_name || exam.title,
                    status: 'AVAILABLE',
                  }}
                  actionText="View Details & Start"
                  onAction={() => navigate(`/student/exams/${exam.exam_id || exam.id}`)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              title="No active exams available"
              description="You have completed all scheduled exams, or there are no active examination windows right now."
              actionText="View Past Results"
              onAction={() => navigate('/student/results')}
            />
          )}
          </section>

          <section className="dashboard-section">
            <div className="flex justify-between items-center mb-4 dashboard-section-header">
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Recent Examination Results</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                Your latest scored performances and completion certificates
              </p>
            </div>
            {resultsList.length > 0 && (
              <button
                className="btn btn-outline btn-sm"
                onClick={() => navigate('/student/results')}
              >
                <span>Full History</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>

          {resultsError ? (
            <EmptyState
              icon={Award}
              title="Results couldn't be loaded"
              description="Check your connection and try again."
              actionText="Try again"
              onAction={retryDashboard}
            />
          ) : resultsList.length > 0 ? (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Examination</th>
                    <th>Score</th>
                    <th>Percentage</th>
                    <th>Evaluation Status</th>
                    <th>Submitted On</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {resultsList.slice(0, 4).map((res) => {
                    const isPass = res.result_status === 'PASS' || res.status === 'PASS';
                    const examTitle = res.exam_name || res.exam?.exam_name || 'Competitive Test';
                    const percentage = parseFloat(res.percentage || 0).toFixed(1);
                    const submittedAt = res.generated_at || res.created_at;
                    const submittedDate = submittedAt ? new Date(submittedAt) : null;

                    return (
                      <tr key={res.result_id || res.id}>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{examTitle}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Attempt #{res.attempt_id}</div>
                        </td>
                        <td className="tabular-nums" style={{ fontWeight: 600 }}>
                          {res.score}
                        </td>
                        <td className="tabular-nums" style={{ fontWeight: 700, color: isPass ? 'var(--status-success)' : 'var(--status-error)' }}>
                          {percentage}%
                        </td>
                        <td>
                          <span className={`badge ${isPass ? 'badge-success' : 'badge-error'}`}>
                            {isPass ? 'PASS' : 'FAIL'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                          {submittedDate && !Number.isNaN(submittedDate.getTime())
                            ? submittedDate.toLocaleDateString()
                            : 'N/A'}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="flex justify-end gap-2">
                            <button
                              className="btn btn-outline btn-sm"
                              onClick={() => navigate(`/student/results/${res.result_id || res.id}`)}
                            >
                              Scorecard
                            </button>
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => navigate(`/student/ranking/${res.exam_id}`)}
                            >
                              <Trophy size={13} />
                              <span>Rankings</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={Award}
              title="No completed attempts yet"
              description="Take your first examination to see performance metrics, score breakdown, and leaderboards."
              actionText="Browse Available Exams"
              onAction={() => navigate('/student/exams')}
            />
          )}
          </section>
        </div>
      </div>
    </AppLayout>
  );
};

export default StudentDashboard;
