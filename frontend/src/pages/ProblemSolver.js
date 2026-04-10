import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Textarea } from '../components/ui/textarea';
import { ArrowLeft, Brain, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';

export default function ProblemSolver() {
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const [solution, setSolution] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSolve = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    setLoading(true);
    setSolution('');

    try {
      const response = await axios.post(`${API}/solve-problem`, { question });
      setSolution(response.data.solution);
    } catch (error) {
      toast.error('Failed to solve problem');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pb-12" data-testid="problem-solver">
      {/* Header */}
      <div className="glass border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-4">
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
            <h1 className="text-xl font-bold text-white">AI Problem Solver</h1>
            <p className="text-sm text-slate-400">Get step-by-step solutions to your problems</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Input */}
          <Card className="glass h-fit">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Brain className="h-5 w-5 mr-2 text-purple-400" />
                Your Problem
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSolve} className="space-y-4">
                <Textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Enter your problem or question here...\n\nExample: Solve the quadratic equation x^2 + 5x + 6 = 0"
                  className="min-h-[300px] bg-slate-800/50 border-slate-700 text-white"
                  disabled={loading}
                  data-testid="problem-input"
                />
                <Button
                  type="submit"
                  disabled={loading || !question.trim()}
                  className="w-full bg-purple-600 hover:bg-purple-700"
                  data-testid="solve-button"
                >
                  {loading ? (
                    <>Solving...</>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Solve Problem
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Solution */}
          <Card className="glass min-h-[400px]" data-testid="solution-card">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Sparkles className="h-5 w-5 mr-2 text-blue-400" />
                Solution
              </CardTitle>
            </CardHeader>
            <CardContent>
              {solution ? (
                <div className="prose prose-invert prose-sm max-w-none" data-testid="solution-content">
                  <ReactMarkdown>{solution}</ReactMarkdown>
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">
                  {loading ? (
                    <div className="space-y-4">
                      <Brain className="h-12 w-12 mx-auto animate-pulse" />
                      <p>Analyzing your problem...</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <Sparkles className="h-12 w-12 mx-auto opacity-50" />
                      <p>Enter a problem to get a solution</p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
