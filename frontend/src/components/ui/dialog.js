import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from '@/lib/utils';
function Dialog({ open, onOpenChange, children }) {
    if (!open)
        return null;
    return (_jsxs("div", { className: "fixed inset-0 z-50 flex items-center justify-center", children: [_jsx("div", { className: "fixed inset-0 bg-black/50 backdrop-blur-sm", onClick: () => onOpenChange(false) }), _jsx("div", { className: "relative z-50 w-full max-w-lg mx-4", children: children })] }));
}
function DialogContent({ className, children, ...props }) {
    return (_jsx("div", { className: cn('bg-background rounded-lg border shadow-lg p-6', className), ...props, children: children }));
}
function DialogHeader({ className, ...props }) {
    return _jsx("div", { className: cn('flex flex-col space-y-1.5', className), ...props });
}
function DialogTitle({ className, ...props }) {
    return _jsx("h2", { className: cn('text-lg font-semibold', className), ...props });
}
function DialogDescription({ className, ...props }) {
    return _jsx("p", { className: cn('text-sm text-muted-foreground', className), ...props });
}
function DialogFooter({ className, ...props }) {
    return _jsx("div", { className: cn('flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 mt-4', className), ...props });
}
export { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter };
