import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion } from 'framer-motion';
import { Upload, Scan, Download, CheckCircle } from 'lucide-react';
const steps = [
    {
        icon: Upload,
        step: '01',
        title: 'Create Project',
        description: 'Start by creating a new inventory project. Add locations like rooms, warehouses, or sections.',
    },
    {
        icon: Scan,
        step: '02',
        title: 'Upload Images',
        description: 'Upload images from your camera or device. Our AI will analyze and detect objects.',
    },
    {
        icon: CheckCircle,
        step: '03',
        title: 'Review Results',
        description: 'Review detected objects, make corrections if needed, and validate the inventory data.',
    },
    {
        icon: Download,
        step: '04',
        title: 'Export Reports',
        description: 'Generate Excel reports with one click. Share with your team or stakeholders.',
    },
];
export function HowItWorksSection() {
    return (_jsx("section", { id: "how-it-works", className: "py-20 px-4 bg-muted/30", children: _jsxs("div", { className: "max-w-7xl mx-auto", children: [_jsxs("div", { className: "text-center mb-16", children: [_jsx("h2", { className: "text-4xl font-bold mb-4", children: "How It Works" }), _jsx("p", { className: "text-xl text-muted-foreground max-w-2xl mx-auto", children: "Get started in minutes with our simple 4-step process" })] }), _jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8", children: steps.map((item, index) => (_jsxs(motion.div, { initial: { opacity: 0, y: 20 }, whileInView: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay: index * 0.2 }, className: "relative", children: [_jsxs("div", { className: "text-center", children: [_jsx("div", { className: "w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-2xl font-bold mx-auto mb-4", children: item.step }), _jsx("div", { className: "w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mx-auto mb-4", children: _jsx(item.icon, { className: "h-6 w-6 text-primary" }) }), _jsx("h3", { className: "text-xl font-semibold mb-2", children: item.title }), _jsx("p", { className: "text-muted-foreground", children: item.description })] }), index < steps.length - 1 && (_jsx("div", { className: "hidden lg:block absolute top-8 left-[60%] w-[80%] border-t-2 border-dashed border-primary/30" }))] }, index))) })] }) }));
}
