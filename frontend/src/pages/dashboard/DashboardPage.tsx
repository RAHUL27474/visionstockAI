import { useState } from 'react';
import { motion } from 'framer-motion';
import { FolderOpen, MapPin, Scan, TrendingUp, Plus, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import { useDashboardStats, useRecentProjects } from '@/hooks/useAuth';
import { DashboardSkeleton } from '@/components/ui/loading';
import { CreateProjectModal } from '@/components/projects/CreateProjectModal';
import { cn } from '@/lib/utils';

const statsConfig = [
  { label: 'Total Projects', key: 'total_projects', icon: FolderOpen, color: 'text-blue-500' },
  { label: 'Locations', key: 'total_locations', icon: MapPin, color: 'text-green-500' },
  { label: 'Scans', key: 'total_scans', icon: Scan, color: 'text-purple-500' },
  { label: 'Objects Detected', key: 'total_objects_detected', icon: TrendingUp, color: 'text-orange-500' },
];

export function DashboardPage() {
  const { user } = useAuth();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: recentProjects = [], isLoading: projectsLoading } = useRecentProjects();

  if (statsLoading || projectsLoading) {
    return <DashboardSkeleton />;
  }

  const handleCreateProject = () => {
    setIsCreateModalOpen(true);
  };

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">
          Welcome back, {user?.name?.split(' ')[0] || 'User'}!
        </h1>
        <p className="text-muted-foreground">Here's what's happening with your inventory projects.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsConfig.map((stat, index) => (
          <motion.div
            key={stat.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className={cn('p-3 rounded-lg bg-primary/10', stat.color)}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
              <p className="text-3xl font-bold mb-1">
                {stats ? (stats[stat.key as keyof typeof stats] as number) : 0}
              </p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold">Recent Projects</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/projects">View All <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          </div>
          <div className="space-y-4">
            {recentProjects.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No projects yet. Create your first project!</p>
            ) : (
              recentProjects.map((project) => (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className="block p-4 rounded-lg border hover:bg-accent transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <FolderOpen className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-medium">{project.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {project.completed_locations}/{project.total_locations} locations
                        </p>
                      </div>
                    </div>
                    <span className={cn(
                      'text-xs px-2 py-1 rounded-full',
                      project.status === 'completed' ? 'bg-green-500/10 text-green-500' :
                      project.status === 'in_progress' ? 'bg-blue-500/10 text-blue-500' :
                      'bg-yellow-500/10 text-yellow-500'
                    )}>
                      {project.status.replace('_', ' ')}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-6">Quick Actions</h2>
          <div className="space-y-3">
            <Button className="w-full justify-start gap-2" variant="outline" onClick={handleCreateProject}>
              <Plus className="h-4 w-4" />
              Create New Project
            </Button>
            <Button variant="outline" className="w-full justify-start gap-2" disabled>
              <Scan className="h-4 w-4" />
              Start New Scan
            </Button>
            <Button variant="outline" className="w-full justify-start gap-2" disabled>
              <TrendingUp className="h-4 w-4" />
              View Analytics
            </Button>
          </div>
        </Card>
      </div>

      <CreateProjectModal open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen} />
    </div>
  );
}
