import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, useAuth } from '../App';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { ArrowLeft, TrendingUp, Target, Brain, BookOpen, Award, Calendar } from 'lucide-react';
import { toast } from 'sonner';

export default function ProgressTracker() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [progressData, setProgressData] = useState(null);
  const [studentInfo, setStudentInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProgress();
  }, [studentId]);

  const fetchProgress = async () => {
    try {
      const response = await axios.get(`${API}/progress/${studentId}`);
      setProgressData(response.data);
      
      // If viewing another student (teacher view), fetch their info
      if (user.id !== studentId) {
        // In a real app, you'd fetch this from an API
        setStudentInfo({ name: 'Student', email: '' });
      }
    } catch (error) {
      toast.error('Failed to load progress');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  const { progress, submissions } = progressData;
  const avgScore = progress.quizzes_taken > 0 
    ? Math.round(progress.total_score / progress.quizzes_taken) 
    : 0;

  return (
    <div className="min-h-screen pb-12" data-testid="progress-tracker">
      {/* Header */}
      <div className="glass border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-4">
          <Button
            onClick={() => navigate(-1)}
            variant="ghost"
            size="icon"
            className="text-slate-400 hover:text-white"
            data-testid="back-button"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-white">Learning Progress</h1>
            <p className="text-sm text-slate-400">
              {studentInfo ? studentInfo.name : user.name}
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Stats Overview */}
        <div className="grid md:grid-cols-4 gap-6 mb-12">
          <StatCard
            icon={<Target className="h-6 w-6" />}
            label="Quizzes Taken"
            value={progress.quizzes_taken || 0}
            color="purple"
          />
          <StatCard
            icon={<Award className="h-6 w-6" />}
            label="Average Score"
            value={avgScore}
            suffix="%"
            color="blue"
          />
          <StatCard
            icon={<Brain className="h-6 w-6" />}
            label="Questions Asked"
            value={progress.questions_asked || 0}
            color="cyan"
          />
          <StatCard
            icon={<BookOpen className="h-6 w-6" />}
            label="Documents Accessed"
            value={progress.documents_accessed || 0}
            color="green"
          />
        </div>

        {/* Performance Chart */}
        <Card className="glass mb-8">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <TrendingUp className="h-5 w-5 mr-2 text-purple-400" />
              Overall Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-slate-400">Average Quiz Score</span>
                  <span className="text-sm font-bold text-white">{avgScore}%</span>
                </div>
                <Progress value={avgScore} className="h-3" />
              </div>
              
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-slate-400">Engagement Level</span>
                  <span className="text-sm font-bold text-white">
                    {progress.questions_asked > 10 ? 'High' : progress.questions_asked > 5 ? 'Medium' : 'Low'}
                  </span>
                </div>
                <Progress 
                  value={Math.min((progress.questions_asked / 20) * 100, 100)} 
                  className="h-3" 
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quiz History */}
        <Card className="glass">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Calendar className="h-5 w-5 mr-2 text-blue-400" />
              Quiz History
            </CardTitle>
            <CardDescription className="text-slate-400">
              Recent quiz submissions and scores
            </CardDescription>
          </CardHeader>
          <CardContent>
            {submissions.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No quiz submissions yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {submissions.map((submission) => (
                  <div
                    key={submission.id}
                    className="p-4 rounded-xl bg-slate-800/30 border border-slate-700 hover:border-slate-600 transition-colors"
                    data-testid={`submission-${submission.id}`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-white mb-1">
                          Quiz: {submission.quiz_id.substring(0, 8)}...
                        </div>
                        <div className="text-sm text-slate-400">
                          {new Date(submission.submitted_at).toLocaleString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`text-2xl font-bold ${
                          submission.score >= 80 ? 'text-green-400' :
                          submission.score >= 60 ? 'text-blue-400' :
                          submission.score >= 40 ? 'text-orange-400' :
                          'text-red-400'
                        }`}>
                          {Math.round(submission.score)}%
                        </div>
                        <div className="text-xs text-slate-500">
                          {Math.round((submission.score / 100) * submission.answers.length)} / {submission.answers.length} correct
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color, suffix = '' }) {
  const colorClasses = {
    purple: 'bg-purple-600/20 text-purple-400',
    blue: 'bg-blue-600/20 text-blue-400',
    cyan: 'bg-cyan-600/20 text-cyan-400',
    green: 'bg-green-600/20 text-green-400'
  };

  return (
    <Card className="glass">
      <CardContent className="pt-6">
        <div className={`inline-flex p-3 rounded-xl ${colorClasses[color]} mb-4`}>
          {icon}
        </div>
        <div className="text-3xl font-bold text-white mb-1">
          {value}{suffix}
        </div>
        <div className="text-sm text-slate-400">{label}</div>
      </CardContent>
    </Card>
  );
}
