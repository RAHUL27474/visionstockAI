import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Camera, BarChart3, Download, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

const stats = [
  { label: 'Projects Created', value: '750+' },
  { label: 'Locations Tracked', value: '1,200+' },
  { label: 'Reports Generated', value: '18K+' },
];

export function HeroSection() {
  const navigate = useNavigate();
  return (
    <section className="relative overflow-hidden pt-28 pb-24">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.18),transparent_20%),radial-gradient(circle_at_20%_20%,rgba(192,132,252,0.14),transparent_22%),radial-gradient(circle_at_80%_10%,rgba(59,130,246,0.08),transparent_28%)]" />
      <div className="relative mx-auto max-w-7xl px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center"
        >
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary shadow-sm shadow-primary/10 mb-6">
              <Sparkles className="h-4 w-4" />
              AI-powered inventory intelligence
            </div>
            <h1 className="text-5xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl">
              Turn inventory into intelligence with VisionStock AI
            </h1>
            <p className="mt-6 text-lg leading-8 text-slate-300">
              Automate inventory tracking with computer vision, collaborative workflows, and one-click Excel reporting.
              Get accurate results faster, without manual counting.
            </p>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Button size="lg" variant="gradient" className="gap-2" onClick={() => navigate('/register')}>
                Start Free Trial
                <Zap className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" className="gap-2" onClick={() => window.location.href = '/#demo'}>
                Watch Demo
                <Camera className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-3">
              {stats.map((stat) => (
                <div key={stat.label} className="rounded-3xl border border-slate-800/70 bg-slate-950/80 p-5 shadow-xl shadow-black/20">
                  <p className="text-3xl font-semibold text-white">{stat.value}</p>
                  <p className="mt-2 text-sm text-slate-400">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="relative rounded-[2rem] border border-slate-800/70 bg-slate-950/85 p-6 shadow-2xl shadow-black/30 backdrop-blur-xl"
          >
            <div className="absolute -left-10 top-10 h-24 w-24 rounded-full bg-primary/20 blur-3xl" />
            <div className="absolute -right-10 bottom-10 h-24 w-24 rounded-full bg-blue-500/20 blur-3xl" />
            <div className="rounded-[1.75rem] border border-slate-700/70 bg-slate-900/90 p-6">
              <div className="mb-6 flex items-center justify-between text-sm text-slate-300">
                <span className="font-medium text-white">Project: Warehouse Scan</span>
                <span className="rounded-full bg-slate-800 px-3 py-1 text-xs uppercase tracking-[0.25em] text-slate-400">Live</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-3 rounded-3xl bg-[#020617] p-5 shadow-inner shadow-slate-950/30">
                  <p className="text-sm uppercase tracking-[0.24em] text-slate-500">Processed Images</p>
                  <p className="text-4xl font-semibold text-white">128</p>
                </div>
                <div className="space-y-3 rounded-3xl bg-[#020617] p-5 shadow-inner shadow-slate-950/30">
                  <p className="text-sm uppercase tracking-[0.24em] text-slate-500">Detected Items</p>
                  <p className="text-4xl font-semibold text-white">2,846</p>
                </div>
              </div>
              <div className="mt-8 rounded-3xl border border-slate-700/70 bg-slate-900 p-4">
                <div className="flex items-center justify-between text-sm text-slate-400">
                  <span>Accuracy</span>
                  <span>99.3%</span>
                </div>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full w-[98%] rounded-full bg-gradient-to-r from-primary to-blue-500" />
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}