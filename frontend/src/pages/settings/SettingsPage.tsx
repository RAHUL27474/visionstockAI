import { motion } from 'framer-motion';
import { User, Bell, Shield, Palette, Globe } from 'lucide-react';

const settingsSections = [
  { icon: User, title: 'Profile', description: 'Manage your account information' },
  { icon: Bell, title: 'Notifications', description: 'Configure notification preferences' },
  { icon: Shield, title: 'Security', description: 'Password and authentication settings' },
  { icon: Palette, title: 'Appearance', description: 'Customize the look and feel' },
  { icon: Globe, title: 'Language', description: 'Set your language and region' },
];

export function SettingsPage() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Settings</h1>
        <p className="text-muted-foreground">Manage your account and preferences</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {settingsSections.map((section, index) => (
          <motion.div
            key={section.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="p-6 rounded-xl border bg-card hover:shadow-lg transition-shadow cursor-pointer"
          >
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
              <section.icon className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">{section.title}</h3>
            <p className="text-sm text-muted-foreground">{section.description}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}