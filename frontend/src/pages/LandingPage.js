import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Brain, Target, GraduationCap, FlaskConical, Sparkles } from 'lucide-react';
import { Button } from '../components/ui/button';

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="relative min-h-screen flex items-center justify-center px-6 overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 z-0">
          <div className="absolute top-20 left-10 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        </div>

        <div className="relative z-10 max-w-7xl w-full">
          <div className="text-center mb-16">
            <div className="inline-block mb-6 px-6 py-2 glass rounded-full">
              <span className="text-purple-400 text-sm font-medium">AI-Powered Learning Platform</span>
            </div>
            <h1 className="text-6xl sm:text-7xl lg:text-8xl font-bold mb-6 leading-tight" data-testid="landing-hero-title">
              Welcome to
              <br />
              <span className="text-gradient">Personalized Learning Assistant For Students</span>
            </h1>
            <p className="text-xl text-slate-400 max-w-3xl mx-auto mb-12" data-testid="landing-hero-subtitle">
              Transform your learning experience with AI-powered document analysis, 
              intelligent problem solving, and personalized learning paths.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/auth/student">
                <Button 
                  size="lg" 
                  className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-6 text-lg rounded-full glow transition-all duration-300 hover:scale-105"
                  data-testid="student-auth-button"
                >
                  <GraduationCap className="mr-2 h-5 w-5" />
                  Student Login
                </Button>
              </Link>
              <Link to="/auth/teacher">
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-slate-700 hover:border-purple-500 hover:text-purple-400 px-8 py-6 text-lg rounded-full transition-all duration-300"
                  data-testid="teacher-auth-button"
                >
                  <BookOpen className="mr-2 h-5 w-5" />
                  Teacher Portal
                </Button>
              </Link>
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-6 mt-20">
            <FeatureCard
              icon={<BookOpen className="h-8 w-8" />}
              title="Document Q&A"
              description="Upload textbooks and manuals. Get instant AI-powered answers with precise citations."
            />
            <FeatureCard
              icon={<Brain className="h-8 w-8" />}
              title="Smart Problem Solving"
              description="Step-by-step solutions with detailed reasoning and multiple approaches."
            />
            <FeatureCard
              icon={<Target className="h-8 w-8" />}
              title="Practice Generator"
              description="AI-generated quizzes tailored to your learning materials and progress."
            />
            <FeatureCard
              icon={<GraduationCap className="h-8 w-8" />}
              title="Guided Learning"
              description="Personalized learning paths with adaptive explanations and visualizations."
            />
            <FeatureCard
              icon={<FlaskConical className="h-8 w-8" />}
              title="Deep Research"
              description="Systematic topic exploration with web search and literature synthesis."
            />
            <FeatureCard
              icon={<Sparkles className="h-8 w-8" />}
              title="Knowledge Graphs"
              description="Visual concept mapping to understand relationships and connections."
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description }) {
  return (
    <div className="glass rounded-2xl p-6 hover:border-purple-500/50 transition-all duration-300 hover:-translate-y-1 group">
      <div className="text-purple-400 mb-4 group-hover:text-purple-300 transition-colors">
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-2 text-white">{title}</h3>
      <p className="text-slate-400 text-sm leading-relaxed">{description}</p>
    </div>
  );
}