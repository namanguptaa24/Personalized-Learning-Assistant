import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API, useAuth } from '../App';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { BookOpen, Brain, Target, TrendingUp, LogOut, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [docsRes, quizzesRes, progressRes] = await Promise.all([
        axios.get(`${API}/documents`),
        axios.get(`${API}/quiz/all`),
        axios.get(`${API}/progress/${user.id}`)
      ]);
      
      setDocuments(docsRes.data);
      setQuizzes(quizzesRes.data);
      setProgress(progressRes.data.progress);
    } catch (error) {
      toast.error('Failed to load data');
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

  return (
    <div className="min-h-screen pb-12" data-testid="student-dashboard">
      {/* Header */}
      <div className="glass border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-purple-600/20 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Learning Assistant</h1>
              <p className="text-sm text-slate-400">{user.name}</p>
            </div>
          </div>
          <Button
            onClick={logout}
            variant="ghost"
            className="text-slate-400 hover:text-white"
            data-testid="logout-button"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-12">
          <StatCard
            icon={<BookOpen className="h-6 w-6" />}
            label="Documents Accessed"
            value={progress?.documents_accessed || 0}
            color="purple"
          />
          <StatCard
            icon={<Target className="h-6 w-6" />}
            label="Quizzes Taken"
            value={progress?.quizzes_taken || 0}
            color="blue"
          />
          <StatCard
            icon={<Brain className="h-6 w-6" />}
            label="Questions Asked"
            value={progress?.questions_asked || 0}
            color="cyan"
          />
          <StatCard
            icon={<TrendingUp className="h-6 w-6" />}
            label="Avg Score"
            value={progress?.quizzes_taken > 0 ? Math.round(progress.total_score / progress.quizzes_taken) : 0}
            color="green"
            suffix="%"
          />
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <Link to="/solve">
            <Card className="glass border-purple-500/30 hover:border-purple-500 transition-all duration-300 hover:-translate-y-1 cursor-pointer" data-testid="problem-solver-card">
              <CardHeader>
                <CardTitle className="flex items-center text-white">
                  <Brain className="h-5 w-5 mr-2 text-purple-400" />
                  Problem Solver
                </CardTitle>
                <CardDescription className="text-slate-400">
                  Get step-by-step solutions to your questions
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link to={`/progress/${user.id}`}>
            <Card className="glass border-blue-500/30 hover:border-blue-500 transition-all duration-300 hover:-translate-y-1 cursor-pointer" data-testid="progress-tracker-card">
              <CardHeader>
                <CardTitle className="flex items-center text-white">
                  <TrendingUp className="h-5 w-5 mr-2 text-blue-400" />
                  Progress Tracker
                </CardTitle>
                <CardDescription className="text-slate-400">
                  View your detailed learning progress
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>

        {/* Available Documents */}
        <div className="mb-12">
          <h2 className="text-3xl font-bold text-white mb-6">Available Documents</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {documents.length === 0 ? (
              <Card className="glass col-span-full">
                <CardContent className="py-12 text-center">
                  <BookOpen className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">No documents available yet</p>
                </CardContent>
              </Card>
            ) : (
              documents.map((doc) => (
                <Link key={doc.id} to={`/document/${doc.id}`}>
                  <Card className="glass hover:border-purple-500/50 transition-all duration-300 hover:-translate-y-1 h-full" data-testid={`document-card-${doc.id}`}>
                    <CardHeader>
                      <CardTitle className="text-white text-lg">{doc.title}</CardTitle>
                      <CardDescription className="text-slate-400 text-sm">
                        By {doc.teacher_name}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-500 uppercase">{doc.file_type}</span>
                        <Button size="sm" variant="ghost" className="text-purple-400 hover:text-purple-300">
                          View →
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Available Quizzes */}
        <div>
          <h2 className="text-3xl font-bold text-white mb-6">Available Quizzes</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.length === 0 ? (
              <Card className="glass col-span-full">
                <CardContent className="py-12 text-center">
                  <Target className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">No quizzes available yet</p>
                </CardContent>
              </Card>
            ) : (
              quizzes.map((quiz) => (
                <Link key={quiz.id} to={`/quiz/${quiz.id}`}>
                  <Card className="glass hover:border-blue-500/50 transition-all duration-300 hover:-translate-y-1 h-full" data-testid={`quiz-card-${quiz.id}`}>
                    <CardHeader>
                      <CardTitle className="text-white text-lg">{quiz.title}</CardTitle>
                      <CardDescription className="text-slate-400 text-sm">
                        {quiz.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-500">{quiz.questions.length} Questions</span>
                        <Button size="sm" variant="ghost" className="text-blue-400 hover:text-blue-300">
                          Take Quiz →
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))
            )}
          </div>
        </div>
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
