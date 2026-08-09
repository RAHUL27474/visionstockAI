import { jsx as _jsx } from "react/jsx-runtime";
import * as React from 'react';
import { cn } from '@/lib/utils';
const TabsContext = React.createContext(undefined);
const Tabs = ({ defaultValue = '', value: valueProp, onValueChange, children, className }) => {
    const isControlled = valueProp !== undefined;
    const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue || '');
    const value = isControlled ? valueProp : uncontrolledValue;
    const handleValueChange = (v) => {
        if (!isControlled)
            setUncontrolledValue(v);
        onValueChange?.(v);
    };
    return (_jsx(TabsContext.Provider, { value: { value, onValueChange: handleValueChange }, children: _jsx("div", { className: cn('flex flex-col gap-4', className), children: children }) }));
};
Tabs.displayName = 'Tabs';
const TabsList = React.forwardRef(({ className, ...props }, ref) => (_jsx("div", { ref: ref, className: cn('inline-flex items-center justify-center rounded-md bg-muted p-1 text-muted-foreground', className), ...props })));
TabsList.displayName = 'TabsList';
const TabsTrigger = React.forwardRef(({ className, value, children, ...props }, ref) => {
    const ctx = React.useContext(TabsContext);
    const isActive = ctx?.value === value;
    return (_jsx("button", { ref: ref, value: value, className: cn('inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50', isActive
            ? 'bg-background text-foreground shadow-sm'
            : 'hover:bg-accent hover:text-accent-foreground'), onClick: () => ctx?.onValueChange(value), ...props, children: children }));
});
TabsTrigger.displayName = 'TabsTrigger';
const TabsContent = React.forwardRef(({ className, value, children, ...props }, ref) => {
    const ctx = React.useContext(TabsContext);
    const isActive = ctx?.value === value;
    return (_jsx("div", { ref: ref, className: cn('mt-2', !isActive && 'hidden'), ...props, children: children }));
});
TabsContent.displayName = 'TabsContent';
export { Tabs, TabsList, TabsTrigger, TabsContent };
