import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, useAuth } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { toast } from 'sonner';
import { GraduationCap, BookOpen, Sparkles } from 'lucide-react';

export default function AuthPage() {
  const { role } = useParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const payload = isLogin 
        ? { email: formData.email, password: formData.password }
        : { ...formData, role };
      
      const response = await axios.post(`${API}${endpoint}`, payload);
      
      login(response.data.token, response.data.user);
      toast.success(isLogin ? 'Welcome back!' : 'Account created successfully!');
      navigate(role === 'teacher' ? '/teacher' : '/student');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const isTeacher = role === 'teacher';

  return (
    <div className="min-h-screen flex items-center justify-center px-6 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 z-0">
        <div className={`absolute top-20 left-10 w-96 h-96 ${isTeacher ? 'bg-blue-600/20' : 'bg-purple-600/20'} rounded-full blur-3xl animate-pulse`} />
        <div className={`absolute bottom-20 right-10 w-96 h-96 ${isTeacher ? 'bg-cyan-600/20' : 'bg-pink-600/20'} rounded-full blur-3xl animate-pulse`} style={{ animationDelay: '1s' }} />
      </div>

      <Card className="w-full max-w-md glass border-slate-700 relative z-10" data-testid="auth-card">
        <CardHeader className="text-center pb-2">
          <div className="flex justify-center mb-4">
            <div className={`p-4 rounded-2xl ${isTeacher ? 'bg-blue-600/20' : 'bg-purple-600/20'}`}>
              {isTeacher ? (
                <BookOpen className={`h-8 w-8 ${isTeacher ? 'text-blue-400' : 'text-purple-400'}`} />
              ) : (
                <GraduationCap className={`h-8 w-8 ${isTeacher ? 'text-blue-400' : 'text-purple-400'}`} />
              )}
            </div>
          </div>
          <CardTitle className="text-3xl font-bold text-white">
            {isTeacher ? 'Teacher Portal' : 'Student Portal'}
          </CardTitle>
          <CardDescription className="text-slate-400">
            {isLogin ? 'Sign in to your account' : 'Create a new account'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={isLogin ? 'login' : 'register'} onValueChange={(v) => setIsLogin(v === 'login')}>
            <TabsList className="grid w-full grid-cols-2 mb-6 bg-slate-800/50">
              <TabsTrigger value="login" className="data-[state=active]:bg-purple-600" data-testid="login-tab">Login</TabsTrigger>
              <TabsTrigger value="register" className="data-[state=active]:bg-purple-600" data-testid="register-tab">Register</TabsTrigger>
            </TabsList>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-slate-200">Full Name</Label>
                  <Input
                    id="name"
                    data-testid="name-input"
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required={!isLogin}
                    className="bg-slate-800/50 border-slate-700 focus:border-purple-500 text-white"
                  />
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-200">Email</Label>
                <Input
                  id="email"
                  type="email"
                  data-testid="email-input"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="bg-slate-800/50 border-slate-700 focus:border-purple-500 text-white"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-200">Password</Label>
                <Input
                  id="password"
                  type="password"
                  data-testid="password-input"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  className="bg-slate-800/50 border-slate-700 focus:border-purple-500 text-white"
                />
              </div>
              
              <Button
                type="submit"
                data-testid="auth-submit-button"
                className="w-full bg-purple-600 hover:bg-purple-700 text-white py-6 rounded-lg glow transition-all duration-300"
                disabled={loading}
              >
                {loading ? (
                  <span>Loading...</span>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    {isLogin ? 'Sign In' : 'Create Account'}
                  </>
                )}
              </Button>
            </form>
          </Tabs>

          <div className="mt-6 text-center">
            <a href="/" className="text-sm text-slate-400 hover:text-purple-400 transition-colors">
              Back to home
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}