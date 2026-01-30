import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Staff } from '../../../types';

interface Props {
    id: string;
    staff: Staff;
    assignment: any;
}

export const DraggableStaffCard: React.FC<Props> = ({ id, staff, assignment }) => {
    const { attributes, listeners, setNodeRef, transform } = useDraggable({
        id: id,
        data: {
            staffId: staff.id,
            currentShift: assignment?.turno_raw
        }
    });

    const style = {
        transform: CSS.Translate.toString(transform),
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...listeners}
            {...attributes}
            className="touch-none cursor-grab active:cursor-grabbing"
        >
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 flex items-center gap-4 group hover:border-blue-400 transition-colors">
                <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-600 font-black">
                    {staff.nombre[0]}
                </div>
                <div className="flex-1">
                    <h4 className="font-black text-sm uppercase dark:text-white">{staff.nombre}</h4>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">{staff.rol}</p>
                </div>
                <div className="text-right">
                    <span className="block text-xs font-black dark:text-blue-400">{assignment.turno_raw}</span>
                    <span className="text-[8px] font-black text-emerald-500 uppercase">ASIGNADO</span>
                </div>
            </div>
        </div>
    );
};
