import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { ArrowLeft, Send, BookOpen, Sparkles, Network } from 'lucide-react';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import KnowledgeGraphView from '../components/KnowledgeGraphView';

export default function DocumentViewer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [document, setDocument] = useState(null);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showGraph, setShowGraph] = useState(false);

  useEffect(() => {
    fetchDocument();
  }, [id]);

  const fetchDocument = async () => {
    try {
      const response = await axios.get(`${API}/documents/${id}`);
      setDocument(response.data);
    } catch (error) {
      toast.error('Failed to load document');
      navigate(-1);
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    const userMessage = { role: 'user', content: question };
    setMessages([...messages, userMessage]);
    setQuestion('');
    setLoading(true);

    try {
      const response = await axios.post(`${API}/chat/ask`, {
        document_id: id,
        message: question
      });
      
      const aiMessage = {
        role: 'assistant',
        content: response.data.response,
        citations: response.data.citations
      };
      
      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      toast.error('Failed to get response');
    } finally {
      setLoading(false);
    }
  };

  if (!document) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-12" data-testid="document-viewer">
      {/* Header */}
      <div className="glass border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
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
              <h1 className="text-xl font-bold text-white">{document.title}</h1>
              <p className="text-sm text-slate-400">By {document.teacher_name}</p>
            </div>
          </div>
          <Button
            onClick={() => setShowGraph(!showGraph)}
            variant="outline"
            className="border-slate-700 hover:border-purple-500"
            data-testid="toggle-graph-button"
          >
            <Network className="h-4 w-4 mr-2" />
            {showGraph ? 'Hide' : 'Show'} Knowledge Graph
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        {showGraph ? (
          <Card className="glass mb-8">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Network className="h-5 w-5 mr-2 text-purple-400" />
                Knowledge Graph
              </CardTitle>
            </CardHeader>
            <CardContent>
              <KnowledgeGraphView documentId={id} />
            </CardContent>
          </Card>
        ) : null}

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Document Content */}
          {/* <Card className="glass h-[600px] overflow-hidden flex flex-col">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <BookOpen className="h-5 w-5 mr-2 text-purple-400" />
                Document Content
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto">
              <div className="prose prose-invert prose-sm max-w-none">
                <div className="text-slate-300 whitespace-pre-wrap">
                  {document.content.substring(0, 5000)}
                  {document.content.length > 5000 && '...'}
                </div>
              </div>
            </CardContent>
          </Card> */}
          <Card className="glass flex flex-col">
  <CardHeader>
    <CardTitle className="text-white flex items-center">
      <BookOpen className="h-5 w-5 mr-2 text-purple-400" />
      Document Content
    </CardTitle>
  </CardHeader>

  <CardContent className="overflow-y-auto max-h-[80vh]">
    <div className="prose prose-invert max-w-none">
      <div className="text-slate-300 whitespace-pre-wrap break-words">
        {document?.content}
      </div>
    </div>
  </CardContent>
</Card>

          {/* Chat Interface */}
          <Card className="glass h-[600px] flex flex-col" data-testid="chat-interface">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Sparkles className="h-5 w-5 mr-2 text-blue-400" />
                Ask Questions
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto mb-4 space-y-4" data-testid="chat-messages">
                {messages.length === 0 ? (
                  <div className="text-center text-slate-500 py-12">
                    <Sparkles className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Ask a question about this document</p>
                  </div>
                ) : (
                  messages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl ${
                        msg.role === 'user'
                          ? 'bg-purple-600/20 ml-8'
                          : 'bg-slate-800/50 mr-8'
                      }`}
                      data-testid={`chat-message-${idx}`}
                    >
                      <div className="text-sm text-slate-400 mb-1">
                        {msg.role === 'user' ? 'You' : 'AI Assistant'}
                      </div>
                      <div className="text-white">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="mt-2 text-xs text-slate-500">
                          Citations: {msg.citations.join(', ')}
                        </div>
                      )}
                    </div>
                  ))
                )}
                {loading && (
                  <div className="p-4 rounded-xl bg-slate-800/50 mr-8">
                    <div className="text-sm text-slate-400 mb-1">AI Assistant</div>
                    <div className="text-white">Thinking...</div>
                  </div>
                )}
              </div>

              {/* Input */}
              <form onSubmit={handleAsk} className="flex gap-2">
                <Input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask a question about this document..."
                  className="bg-slate-800/50 border-slate-700 text-white"
                  disabled={loading}
                  data-testid="question-input"
                />
                <Button
                  type="submit"
                  disabled={loading || !question.trim()}
                  className="bg-purple-600 hover:bg-purple-700"
                  data-testid="send-question-button"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
