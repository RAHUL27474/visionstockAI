import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from '@/lib/utils';
export function Spinner({ size = 'md', className }) {
    const sizeClasses = {
        sm: 'h-4 w-4',
        md: 'h-8 w-8',
        lg: 'h-12 w-12',
    };
    return (_jsx("div", { className: cn('flex items-center justify-center', className), children: _jsx("div", { className: cn('animate-spin rounded-full border-2 border-primary border-t-transparent', sizeClasses[size]) }) }));
}
export function LoadingSkeleton({ className }) {
    return (_jsx("div", { className: cn('animate-pulse rounded-md bg-muted', className) }));
}
export function CardSkeleton() {
    return (_jsxs("div", { className: "rounded-xl border bg-card p-6 space-y-4", children: [_jsx(LoadingSkeleton, { className: "h-4 w-3/4" }), _jsx(LoadingSkeleton, { className: "h-3 w-full" }), _jsx(LoadingSkeleton, { className: "h-3 w-5/6" })] }));
}
export function DashboardSkeleton() {
    return (_jsxs("div", { className: "space-y-6", children: [_jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4", children: Array.from({ length: 4 }).map((_, i) => (_jsx(CardSkeleton, {}, i))) }), _jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-6", children: [_jsx(CardSkeleton, {}), _jsx(CardSkeleton, {})] })] }));
}
