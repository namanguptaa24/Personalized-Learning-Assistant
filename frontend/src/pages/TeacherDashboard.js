import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { API, useAuth } from '../App';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Upload, FileText, Target, Users, LogOut, Sparkles, Plus } from 'lucide-react';
import { toast } from 'sonner';

export default function TeacherDashboard() {
  const { user, logout } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [studentsProgress, setStudentsProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [docsRes, quizzesRes, progressRes] = await Promise.all([
        axios.get(`${API}/documents`),
        axios.get(`${API}/quiz/all`),
        axios.get(`${API}/progress/students/all`)
      ]);
      
      setDocuments(docsRes.data);
      setQuizzes(quizzesRes.data);
      setStudentsProgress(progressRes.data);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    try {
      await axios.post(`${API}/documents/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Document uploaded successfully');
      setUploadOpen(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Upload failed');
    }
  };

  const handleGenerateQuiz = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    const data = {
      title: formData.get('title'),
      description: formData.get('description'),
      document_id: formData.get('document_id') || null,
      num_questions: parseInt(formData.get('num_questions'))
    };

    try {
      await axios.post(`${API}/quiz/generate`, data);
      toast.success('Quiz generated successfully');
      setQuizOpen(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Quiz generation failed');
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
    <div className="min-h-screen pb-12" data-testid="teacher-dashboard">
      {/* Header */}
      <div className="glass border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-blue-600/20 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-blue-400" />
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
        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
            <DialogTrigger asChild>
              <Card className="glass border-purple-500/30 hover:border-purple-500 transition-all duration-300 hover:-translate-y-1 cursor-pointer" data-testid="upload-document-card">
                <CardHeader>
                  <CardTitle className="flex items-center text-white">
                    <Upload className="h-5 w-5 mr-2 text-purple-400" />
                    Upload Document
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Add new learning materials for students
                  </CardDescription>
                </CardHeader>
              </Card>
            </DialogTrigger>
            <DialogContent className="bg-slate-900 border-slate-700 text-white">
              <DialogHeader>
                <DialogTitle>Upload Document</DialogTitle>
                <DialogDescription className="text-slate-400">
                  Upload PDF or DOCX files for students to access
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleUpload} className="space-y-4">
                <div>
                  <Label htmlFor="file">Document File</Label>
                  <Input
                    id="file"
                    name="file"
                    type="file"
                    accept=".pdf,.docx"
                    required
                    className="bg-slate-800 border-slate-700"
                    data-testid="file-input"
                  />
                </div>
                <div>
                  <Label htmlFor="title">Title (optional)</Label>
                  <Input
                    id="title"
                    name="title"
                    placeholder="Document title"
                    className="bg-slate-800 border-slate-700"
                    data-testid="title-input"
                  />
                </div>
                <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700" data-testid="upload-submit-button">
                  Upload
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={quizOpen} onOpenChange={setQuizOpen}>
            <DialogTrigger asChild>
              <Card className="glass border-blue-500/30 hover:border-blue-500 transition-all duration-300 hover:-translate-y-1 cursor-pointer" data-testid="create-quiz-card">
                <CardHeader>
                  <CardTitle className="flex items-center text-white">
                    <Target className="h-5 w-5 mr-2 text-blue-400" />
                    Generate Quiz
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Create AI-powered quizzes from documents
                  </CardDescription>
                </CardHeader>
              </Card>
            </DialogTrigger>
            <DialogContent className="bg-slate-900 border-slate-700 text-white">
              <DialogHeader>
                <DialogTitle>Generate Quiz</DialogTitle>
                <DialogDescription className="text-slate-400">
                  Create a quiz based on your documents
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleGenerateQuiz} className="space-y-4">
                <div>
                  <Label htmlFor="quiz-title">Quiz Title</Label>
                  <Input
                    id="quiz-title"
                    name="title"
                    placeholder="Chapter 1 Quiz"
                    required
                    className="bg-slate-800 border-slate-700"
                    data-testid="quiz-title-input"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    placeholder="Quiz description"
                    required
                    className="bg-slate-800 border-slate-700"
                    data-testid="quiz-description-input"
                  />
                </div>
                <div>
                  <Label htmlFor="document">Based on Document (optional)</Label>
                  <Select name="document_id">
                    <SelectTrigger className="bg-slate-800 border-slate-700" data-testid="document-select">
                      <SelectValue placeholder="Select document" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      {documents.map(doc => (
                        <SelectItem key={doc.id} value={doc.id}>{doc.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="num_questions">Number of Questions</Label>
                  <Input
                    id="num_questions"
                    name="num_questions"
                    type="number"
                    min="3"
                    max="20"
                    defaultValue="5"
                    required
                    className="bg-slate-800 border-slate-700"
                    data-testid="num-questions-input"
                  />
                </div>
                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" data-testid="quiz-submit-button">
                  Generate Quiz
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* My Documents */}
        <div className="mb-12">
          <h2 className="text-3xl font-bold text-white mb-6">My Documents</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {documents.filter(d => d.teacher_id === user.id).length === 0 ? (
              <Card className="glass col-span-full">
                <CardContent className="py-12 text-center">
                  <FileText className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">No documents uploaded yet</p>
                </CardContent>
              </Card>
            ) : (
              documents.filter(d => d.teacher_id === user.id).map((doc) => (
                <Link key={doc.id} to={`/document/${doc.id}`}>
                  <Card className="glass hover:border-purple-500/50 transition-all duration-300 hover:-translate-y-1 h-full">
                    <CardHeader>
                      <CardTitle className="text-white text-lg">{doc.title}</CardTitle>
                      <CardDescription className="text-slate-400 text-sm">
                        {new Date(doc.uploaded_at).toLocaleDateString()}
                      </CardDescription>
                    </CardHeader>
                  </Card>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Student Progress */}
        <div>
          <h2 className="text-3xl font-bold text-white mb-6">Student Progress</h2>
          <div className="grid gap-4">
            {studentsProgress.length === 0 ? (
              <Card className="glass">
                <CardContent className="py-12 text-center">
                  <Users className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">No student data available</p>
                </CardContent>
              </Card>
            ) : (
              studentsProgress.map(({ student, progress }) => (
                <Link key={student.id} to={`/progress/${student.id}`}>
                  <Card className="glass hover:border-blue-500/50 transition-all duration-300">
                    <CardContent className="py-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold text-white">{student.name}</h3>
                          <p className="text-sm text-slate-400">{student.email}</p>
                        </div>
                        <div className="flex gap-6 text-center">
                          <div>
                            <div className="text-2xl font-bold text-blue-400">{progress.quizzes_taken || 0}</div>
                            <div className="text-xs text-slate-500">Quizzes</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-purple-400">{progress.questions_asked || 0}</div>
                            <div className="text-xs text-slate-500">Questions</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-green-400">
                              {progress.quizzes_taken > 0 ? Math.round(progress.total_score / progress.quizzes_taken) : 0}%
                            </div>
                            <div className="text-xs text-slate-500">Avg Score</div>
                          </div>
                        </div>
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
