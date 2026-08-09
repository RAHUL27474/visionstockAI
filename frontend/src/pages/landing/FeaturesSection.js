import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from 'framer-motion';
import { Camera, MapPin, FileSpreadsheet, Shield, Zap, Users } from 'lucide-react';
const features = [
    {
        icon: Camera,
        title: 'Smart Image Analysis',
        description: 'Upload multiple images and let AI detect, count, and classify objects automatically.',
    },
    {
        icon: MapPin,
        title: 'Multi-Location Support',
        description: 'Organize inventory by locations. Create unlimited locations per project.',
    },
    {
        icon: FileSpreadsheet,
        title: 'Excel Export',
        description: 'Generate comprehensive Excel reports with one click. Always up-to-date.',
    },
    {
        icon: Shield,
        title: 'Secure & Private',
        description: 'Enterprise-grade security with JWT authentication and data encryption.',
    },
    {
        icon: Zap,
        title: 'Lightning Fast',
        description: 'Optimized performance with instant results and real-time updates.',
    },
    {
        icon: Users,
        title: 'Team Collaboration',
        description: 'Share projects with team members. Role-based access coming soon.',
    },
];
export function FeaturesSection() {
    return (_jsxs("section", { id: "features", className: "relative overflow-hidden py-24 px-4", children: [_jsx("div", { className: "absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.16),transparent_30%)]" }), _jsxs("div", { className: "relative mx-auto max-w-7xl", children: [_jsxs("div", { className: "text-center mb-16", children: [_jsx("p", { className: "text-sm font-semibold uppercase tracking-[0.3em] text-sky-300/80", children: "Key capabilities" }), _jsx("h2", { className: "mt-4 text-4xl font-bold text-white sm:text-5xl", children: "Built for modern inventory teams" }), _jsx("p", { className: "mt-4 text-xl text-slate-300 max-w-2xl mx-auto", children: "Keep every location aligned with AI-driven detection, collaboration, and reporting tools made for high-volume operations." })] }), _jsx("div", { className: "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3", children: features.map((feature, index) => (_jsxs(motion.div, { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.2 }, transition: { duration: 0.55, delay: index * 0.08 }, className: "group overflow-hidden rounded-[2rem] border border-slate-800/80 bg-slate-950/90 p-8 shadow-2xl shadow-black/30 transition-all hover:-translate-y-1 hover:border-sky-500/30", children: [_jsx("div", { className: "mb-6 inline-flex h-14 w-14 items-center justify-center rounded-3xl bg-sky-500/10 text-sky-300 shadow-lg shadow-sky-500/10 transition-all group-hover:bg-sky-500/15", children: _jsx(feature.icon, { className: "h-7 w-7" }) }), _jsx("h3", { className: "text-2xl font-semibold text-white mb-3", children: feature.title }), _jsx("p", { className: "text-slate-400 leading-7", children: feature.description })] }, index))) })] })] }));
}
