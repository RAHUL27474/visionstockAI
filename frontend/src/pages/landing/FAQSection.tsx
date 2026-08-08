import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

const faqs = [
  {
    question: 'What is VisionStock AI?',
    answer: 'VisionStock AI is an intelligent inventory management platform that uses computer vision and AI to automatically detect, count, and categorize objects in your inventory. It helps businesses save time and reduce errors in inventory management.',
  },
  {
    question: 'How does the AI detection work?',
    answer: 'Our AI uses advanced computer vision models (YOLO) to analyze uploaded images. It detects objects, counts them, and provides confidence scores. You can review and correct results before finalizing your inventory.',
  },
  {
    question: 'Can I manage multiple projects?',
    answer: 'Yes! You can create unlimited independent projects. Each project has its own locations, inventory, reports, and settings. Projects never share data, giving you complete isolation.',
  },
  {
    question: 'What file formats are supported?',
    answer: 'Currently, we support image uploads (JPG, PNG, etc.) for AI analysis. Reports are generated in Excel format (.xlsx) which is compatible with Microsoft Excel, Google Sheets, and other spreadsheet applications.',
  },
  {
    question: 'Is my data secure?',
    answer: 'Absolutely. We use industry-standard encryption, JWT authentication, and secure data storage. Your inventory data is private and protected with enterprise-grade security measures.',
  },
  {
    question: 'Can I export my inventory data?',
    answer: 'Yes, every project can generate Excel reports with one click. The reports include all detected objects, counts, confidence scores, and timestamps. You can download and share these reports anytime.',
  },
];

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="py-20 px-4 bg-muted/30">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">Frequently Asked Questions</h2>
          <p className="text-xl text-muted-foreground">
            Everything you need to know about VisionStock AI
          </p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="bg-card border rounded-lg overflow-hidden"
            >
              <button
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                className="w-full px-6 py-4 text-left flex items-center justify-between hover:bg-accent/50 transition-colors"
              >
                <span className="font-semibold pr-4">{faq.question}</span>
                <ChevronDown
                  className={`h-5 w-5 flex-shrink-0 transition-transform ${
                    openIndex === index ? 'transform rotate-180' : ''
                  }`}
                />
              </button>
              {openIndex === index && (
                <div className="px-6 pb-4 text-muted-foreground">
                  {faq.answer}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}