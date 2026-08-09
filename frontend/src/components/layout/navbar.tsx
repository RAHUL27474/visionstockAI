import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export function Navbar() {
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/30 backdrop-blur-xl bg-background/95 shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
        <Link to="/" className="text-xl font-extrabold tracking-tight text-white">
          VisionStock AI
        </Link>

        <div className="hidden items-center gap-8 lg:flex text-sm text-slate-300">
          <Link to="/" className="transition hover:text-white">Home</Link>
          <Link to="/projects" className="transition hover:text-white">Projects</Link>
          <Link to="/dashboard" className="transition hover:text-white">Dashboard</Link>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/login" className="text-sm text-slate-300 transition hover:text-white">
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
