import React from 'react';
import { useDroppable } from '@dnd-kit/core';

interface Props {
    id: string;
    title: string;
    icon?: React.ReactNode;
    children: React.ReactNode;
    className?: string; // Allow custom styling for the container
}

export const DroppableShiftZone: React.FC<Props> = ({ id, title, icon, children, className }) => {
    const { isOver, setNodeRef } = useDroppable({
        id: id,
    });

    const baseClasses = "space-y-4 p-4 rounded-2xl transition-colors border-2 border-dashed";
    const activeClasses = isOver ? "bg-blue-50 border-blue-400 dark:bg-blue-900/20" : "border-transparent";

    return (
        <div ref={setNodeRef} className={`${baseClasses} ${activeClasses} ${className || ''}`}>
            <div className="flex items-center justify-between pointer-events-none"> {/* Header is not droppable area per se but visual */}
                <h3 className="font-black uppercase italic tracking-tighter text-slate-900 dark:text-white flex items-center gap-2">
                    {icon} {title}
                </h3>
            </div>
            <div className="grid grid-cols-1 gap-3 min-h-[100px]">
                {children}
            </div>
        </div>
    );
};
