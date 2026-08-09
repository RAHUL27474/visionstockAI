import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { Play, ArrowRight } from 'lucide-react';

export function DemoSection() {
  const navigate = useNavigate();
  return (
    <section id="demo" className="py-20 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">See It In Action</h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Watch how VisionStock AI transforms inventory management
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          className="relative rounded-2xl overflow-hidden shadow-2xl bg-card border"
        >
          <div className="aspect-video bg-gradient-to-br from-primary/20 to-background flex items-center justify-center">
            <div className="text-center">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4 cursor-pointer hover:bg-primary/20 transition-colors">
                <Play className="h-10 w-10 text-primary ml-1" />
              </div>
              <p className="text-lg font-medium">Watch Demo Video</p>
              <p className="text-sm text-muted-foreground">See how easy inventory management can be</p>
            </div>
          </div>
        </motion.div>

        <div className="mt-12 text-center">
          <Button size="lg" className="gap-2" onClick={() => navigate('/register')}>
            Try It Yourself
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}