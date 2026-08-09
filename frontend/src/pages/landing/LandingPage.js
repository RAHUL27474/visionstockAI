import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Navbar } from '@/components/layout/navbar';
import { HeroSection } from './HeroSection';
import { FeaturesSection } from './FeaturesSection';
import { HowItWorksSection } from './HowItWorksSection';
import { DemoSection } from './DemoSection';
import { FAQSection } from './FAQSection';
import { AboutSection } from './AboutSection';
import { ContactSection } from './ContactSection';
import { Footer } from './Footer';
export function LandingPage() {
    return (_jsxs("div", { className: "min-h-screen bg-background", children: [_jsx(Navbar, {}), _jsx(HeroSection, {}), _jsx(FeaturesSection, {}), _jsx(HowItWorksSection, {}), _jsx(DemoSection, {}), _jsx(FAQSection, {}), _jsx(AboutSection, {}), _jsx(ContactSection, {}), _jsx(Footer, {})] }));
}
