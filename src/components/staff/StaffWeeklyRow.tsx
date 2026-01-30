interface StaffWeeklyRowProps {
    staff: Staff;
    weekDays: string[];
    assignments: StaffAssignment[];
    onEditShift: (staffId: number, staffName: string, date: string, assig: StaffAssignment | undefined) => void;
}

const StaffWeeklyRow = React.memo(({ staff, weekDays, assignments, onEditShift }: StaffWeeklyRowProps) => {
    return (
        <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
            <td className="p-4 sticky left-0 z-10 bg-white dark:bg-slate-900 border-r dark:border-slate-800 min-w-[200px] border-b dark:border-slate-800">
                <div className="font-black text-[11px] uppercase dark:text-white leading-tight">{staff.nombre}</div>
            </td>
            <td className="p-4 sticky left-[200px] z-10 bg-white dark:bg-slate-900 border-r dark:border-slate-800 min-w-[120px] border-b dark:border-slate-800">
                <div className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">{staff.rol}</div>
            </td>
            {weekDays.map(day => {
                const assig = assignments.find(a => a.staffId === staff.id && a.fecha === day);

                let colorClass = 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800';
                if (assig) {
                    if (assig.tipo_ausencia === 'VACACIONES') {
                        colorClass = 'bg-teal-100 border-teal-200 text-teal-800';
                    } else if (assig.tipo_ausencia === 'LICENCIA') {
                        colorClass = 'bg-purple-100 border-purple-200 text-purple-800';
                    } else if (assig.tipo_ausencia === 'SUSPENSION') {
                        colorClass = 'bg-red-100 border-red-200 text-red-800';
                    } else if (assig.tipo_ausencia === 'ENFERMEDAD') {
                        colorClass = 'bg-pink-100 border-pink-200 text-pink-800';
                    } else if (assig.es_franco) {
                        colorClass = 'bg-slate-200 border-slate-300 text-slate-600';
                    } else {
                        const hour = parseInt(assig.turno_raw.split(':')[0]);
                        if (hour >= 6 && hour < 14) {
                            colorClass = 'bg-yellow-100 border-yellow-200 text-yellow-800';
                        } else {
                            colorClass = 'bg-blue-100 border-blue-200 text-blue-800';
                        }
                    }
                }

                return (
                    <td key={day} className="p-0 text-center border-b dark:border-slate-800">
                        <div
                            onClick={() => onEditShift(staff.id, staff.nombre, day, assig)}
                            className={`p-3 min-h-[50px] flex flex-col items-center justify-center font-black text-[10px] cursor-pointer hover:ring-2 hover:ring-blue-500 transition-all ${colorClass}`}
                            title="Click para editar"
                        >
                            {assig ? (
                                <>
                                    <span>
                                        {assig.tipo_ausencia === 'VACACIONES' ? '🏖️ VAC' :
                                            assig.tipo_ausencia === 'LICENCIA' ? '📋 LIC' :
                                                assig.tipo_ausencia === 'SUSPENSION' ? '⚠️ SUSP' :
                                                    assig.tipo_ausencia === 'ENFERMEDAD' ? '🏥 ENF' :
                                                        assig.es_franco ? 'FRANCO' : assig.turno_raw}
                                    </span>
                                    {assig.comentario && (
                                        <span className="text-[8px] text-blue-500 truncate max-w-[80px]">📝 {assig.comentario}</span>
                                    )}
                                </>
                            ) : (
                                <span className="text-slate-300">+</span>
                            )}
                        </div>
                    </td>
                );
            })}
        </tr>
    );
});
