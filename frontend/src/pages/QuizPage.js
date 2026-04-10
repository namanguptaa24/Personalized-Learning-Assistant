import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, useAuth } from '../App';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Label } from '../components/ui/label';
import { Progress } from '../components/ui/progress';
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function QuizPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [quiz, setQuiz] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    fetchQuiz();
  }, [id]);

  const fetchQuiz = async () => {
    try {
      const response = await axios.get(`${API}/quiz/${id}`);
      setQuiz(response.data);
      setAnswers(new Array(response.data.questions.length).fill(null));
    } catch (error) {
      toast.error('Failed to load quiz');
      navigate(-1);
    }
  };

  const handleAnswer = (answer) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestion] = answer;
    setAnswers(newAnswers);
  };

  const handleNext = () => {
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleSubmit = async () => {
    if (answers.some(a => a === null)) {
      toast.error('Please answer all questions');
      return;
    }

    try {
      const submissionData = {
        quiz_id: id,
        answers: answers.map((ans, idx) => ({
          question_index: idx,
          selected_answer: ans
        }))
      };

      const response = await axios.post(`${API}/quiz/submit`, submissionData);
      setResult(response.data);
      setSubmitted(true);
      toast.success('Quiz submitted successfully!');
    } catch (error) {
      toast.error('Failed to submit quiz');
    }
  };

  if (!quiz) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (submitted && result) {
    return (
      <div className="min-h-screen pb-12" data-testid="quiz-result">
        <div className="glass border-b border-slate-800">
          <div className="max-w-4xl mx-auto px-6 py-4 flex items-center gap-4">
            <Button
              onClick={() => navigate(-1)}
              variant="ghost"
              size="icon"
              className="text-slate-400 hover:text-white"
              data-testid="back-button"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-xl font-bold text-white">Quiz Results</h1>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-6 py-12">
          <Card className="glass">
            <CardHeader className="text-center pb-8">
              <div className="mb-6">
                {result.score >= 70 ? (
                  <CheckCircle className="h-20 w-20 text-green-400 mx-auto" />
                ) : (
                  <XCircle className="h-20 w-20 text-orange-400 mx-auto" />
                )}
              </div>
              <CardTitle className="text-4xl text-white mb-2">
                {Math.round(result.score)}%
              </CardTitle>
              <CardDescription className="text-lg text-slate-400">
                {result.score >= 70 ? 'Great job!' : 'Keep practicing!'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-4 bg-slate-800/30 rounded-lg">
                  <span className="text-slate-300">Correct Answers</span>
                  <span className="text-2xl font-bold text-green-400">
                    {Math.round((result.score / 100) * quiz.questions.length)} / {quiz.questions.length}
                  </span>
                </div>
                <Button
                  onClick={() => navigate(-1)}
                  className="w-full bg-purple-600 hover:bg-purple-700"
                  data-testid="return-button"
                >
                  Return to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const question = quiz.questions[currentQuestion];
  const progress = ((currentQuestion + 1) / quiz.questions.length) * 100;

  return (
    <div className="min-h-screen pb-12" data-testid="quiz-page">
      {/* Header */}
      <div className="glass border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center gap-4 mb-4">
            <Button
              onClick={() => navigate(-1)}
              variant="ghost"
              size="icon"
              className="text-slate-400 hover:text-white"
              data-testid="back-button"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex-1">
              <h1 className="text-xl font-bold text-white">{quiz.title}</h1>
              <p className="text-sm text-slate-400">{quiz.description}</p>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-slate-400">
              <span>Question {currentQuestion + 1} of {quiz.questions.length}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </div>
      </div>

      {/* Question */}
      <div className="max-w-4xl mx-auto px-6 py-12">
        <Card className="glass">
          <CardHeader>
            <CardTitle className="text-2xl text-white" data-testid="question-text">
              {question.question}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <RadioGroup
              value={answers[currentQuestion]?.toString()}
              onValueChange={(value) => handleAnswer(parseInt(value))}
              data-testid="answer-options"
            >
              {question.options.map((option, idx) => (
                <div
                  key={idx}
                  className={`flex items-center space-x-3 p-4 rounded-xl border transition-all ${
                    answers[currentQuestion] === idx
                      ? 'border-purple-500 bg-purple-600/10'
                      : 'border-slate-700 hover:border-slate-600'
                  }`}
                  data-testid={`option-${idx}`}
                >
                  <RadioGroupItem value={idx.toString()} id={`option-${idx}`} />
                  <Label
                    htmlFor={`option-${idx}`}
                    className="flex-1 text-white cursor-pointer"
                  >
                    {option}
                  </Label>
                </div>
              ))}
            </RadioGroup>

            {/* Navigation */}
            <div className="flex justify-between pt-4">
              <Button
                onClick={handlePrevious}
                disabled={currentQuestion === 0}
                variant="outline"
                className="border-slate-700"
                data-testid="previous-button"
              >
                Previous
              </Button>
              
              {currentQuestion === quiz.questions.length - 1 ? (
                <Button
                  onClick={handleSubmit}
                  disabled={answers[currentQuestion] === null}
                  className="bg-green-600 hover:bg-green-700"
                  data-testid="submit-button"
                >
                  Submit Quiz
                </Button>
              ) : (
                <Button
                  onClick={handleNext}
                  disabled={answers[currentQuestion] === null}
                  className="bg-purple-600 hover:bg-purple-700"
                  data-testid="next-button"
                >
                  Next
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
