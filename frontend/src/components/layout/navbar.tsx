import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Menu } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Navbar() {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/30 backdrop-blur-xl bg-background/95 shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 lg:py-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-1 -ml-1 hover:bg-accent rounded"
            aria-label="Toggle menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/" className="text-lg lg:text-xl font-extrabold tracking-tight text-white">
            VisionStock AI
          </Link>
        </div>

        <div className={cn('hidden lg:flex items-center gap-8 text-sm text-slate-300')}>
          <Link to="/" className="transition hover:text-white">Home</Link>
          <Link to="/projects" className="transition hover:text-white">Projects</Link>
          <Link to="/dashboard" className="transition hover:text-white">Dashboard</Link>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden absolute top-full left-0 right-0 bg-background border-b border-slate-800/30 shadow-lg py-3 px-4 space-y-2">
            <Link to="/" className="block text-sm text-slate-300 hover:text-white py-2" onClick={() => setMobileMenuOpen(false)}>Home</Link>
            <Link to="/projects" className="block text-sm text-slate-300 hover:text-white py-2" onClick={() => setMobileMenuOpen(false)}>Projects</Link>
            <Link to="/dashboard" className="block text-sm text-slate-300 hover:text-white py-2" onClick={() => setMobileMenuOpen(false)}>Dashboard</Link>
          </div>
        )}

        <div className="flex items-center gap-2 lg:gap-3">
          <Link to="/login" className="text-xs lg:text-sm text-slate-300 transition hover:text-white">
            Login
          </Link>
          <Button size="sm" variant="gradient" onClick={() => navigate('/register')}>
            Get Started
          </Button>
        </div>
      </div>
    </header>
  );
}
