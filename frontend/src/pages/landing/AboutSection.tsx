import { motion } from 'framer-motion';
import { Sparkles, Target, Eye, Heart, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function AboutSection() {
  const navigate = useNavigate();
  return (
    <section id="about" className="py-20 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">About VisionStock AI</h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Revolutionizing inventory management with cutting-edge AI technology
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-16">
          <div>
            <h3 className="text-3xl font-bold mb-4">Our Mission</h3>
            <p className="text-lg text-muted-foreground mb-6">
              To simplify and automate inventory management using artificial intelligence. We believe that every business,
              regardless of size, should have access to powerful, easy-to-use inventory management tools.
            </p>
            <p className="text-lg text-muted-foreground">
              VisionStock AI combines state-of-the-art computer vision with intuitive design to deliver an unparalleled
              inventory management experience. Save time, reduce errors, and make better decisions with AI-powered insights.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-6 rounded-2xl bg-card border text-center">
              <Target className="h-12 w-12 text-primary mx-auto mb-3" />
              <h4 className="font-semibold mb-1">Accuracy</h4>
              <p className="text-sm text-muted-foreground">99%+ detection accuracy</p>
            </div>
            <div className="p-6 rounded-2xl bg-card border text-center">
              <Zap className="h-12 w-12 text-primary mx-auto mb-3" />
              <h4 className="font-semibold mb-1">Speed</h4>
              <p className="text-sm text-muted-foreground">Process in seconds</p>
            </div>
            <div className="p-6 rounded-2xl bg-card border text-center">
              <Heart className="h-12 w-12 text-primary mx-auto mb-3" />
              <h4 className="font-semibold mb-1">Easy to Use</h4>
              <p className="text-sm text-muted-foreground">No training needed</p>
            </div>
            <div className="p-6 rounded-2xl bg-card border text-center">
              <Eye className="h-12 w-12 text-primary mx-auto mb-3" />
              <h4 className="font-semibold mb-1">Scalable</h4>
              <p className="text-sm text-muted-foreground">Grow without limits</p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-primary/10 to-blue-600/10 rounded-3xl p-12 text-center">
          <Sparkles className="h-16 w-16 text-primary mx-auto mb-6" />
          <h3 className="text-3xl font-bold mb-4">Ready to Transform Your Inventory Management?</h3>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join hundreds of businesses already using VisionStock AI to streamline their inventory processes.
          </p>
          <button
            onClick={() => navigate('/register')}
            className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 h-12 px-8 py-2 text-lg"
          >
            Get Started Free
          </button>
        </div>
      </div>
    </section>
  );
}
