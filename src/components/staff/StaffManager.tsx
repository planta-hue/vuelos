import React, { useState, useMemo } from 'react';
import { Staff, StaffAssignment, Flight, DayClassification, ShiftPreference } from '../../types';
import { StaffingEngine } from '../../engines/StaffingEngine';
import { saveStaffData } from '../../localApiService';
import {
    Users,
    Plus,
    Clock,
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    Printer,
    X,
    User,
    Sun,
    Moon,
    ArrowRightLeft,
    Sparkles,
    Check
} from 'lucide-react';
import { toast } from 'sonner';
import { DndContext } from '@dnd-kit/core';
import { DraggableStaffCard } from './dnd/DraggableStaffCard';
import { DroppableShiftZone } from './dnd/DroppableShiftZone';

import { useData } from '../../context/DataContext';

interface StaffWeeklyRowProps {
    staff: Staff;
    weekDays: string[];
    assignments: StaffAssignment[];
    onEditShift: (staffId: number, staffName: string, date: string, assig: StaffAssignment | undefined) => void;
    onEditProfile: (staff: Staff) => void;
}

const StaffWeeklyRow = React.memo(({ staff, weekDays, assignments, onEditShift, onEditProfile }: StaffWeeklyRowProps) => {
    return (
        <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
            <td className="p-4 sticky left-0 z-10 bg-white dark:bg-slate-900 border-r dark:border-slate-800 min-w-[200px] border-b dark:border-slate-800">
                <div
                    onClick={() => onEditProfile(staff)}
                    className="cursor-pointer hover:text-blue-500 transition-colors flex items-center gap-1 group"
                >
                    <div className="font-black text-[11px] uppercase dark:text-white leading-tight group-hover:underline">{staff.nombre}</div>
                    {staff.shift_preference === ShiftPreference.NIGHT_ONLY && <span title="Turno Noche" className="text-[10px]">🌙</span>}
                    {staff.shift_preference === ShiftPreference.DAY_ONLY && <span title="Turno Mañana" className="text-[10px]">☀️</span>}
                    {staff.is_franquero && <span title="Franquero" className="text-[8px] bg-slate-200 px-1 rounded ml-1">FR</span>}
                </div>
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

                    if (assig.is_suggested) {
                        colorClass += ' ring-2 ring-purple-500 ring-offset-1 border-purple-500 border-dashed';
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

const StaffManager: React.FC = () => {
    const {
        staffList,
        setStaffList,
        assignments,
        setAssignments,
        flights,
        selectedDate,
        setSelectedDate
    } = useData();
    const [staffSubTab, setStaffSubTab] = useState<'shifts' | 'weekly'>('shifts');
    const [editingShift, setEditingShift] = useState<{
        staffId: number;
        staffName: string;
        fecha: string;
        horaIn: string;
        horaOut: string;
        esFranco: boolean;
        tipoAusencia: 'FRANCO' | 'VACACIONES' | 'LICENCIA' | 'SUSPENSION' | 'ENFERMEDAD' | null;
        comentario: string;
    } | null>(null);

    // Estado para Editar Perfil (Preferencias)
    const [editingStaffProfile, setEditingStaffProfile] = useState<Staff | null>(null);

    // Estado para Propuesta (Draft Mode)
    const [draftAssignments, setDraftAssignments] = useState<StaffAssignment[] | null>(null);

    // Helper: Get week days from a starting date
    const weekDays = useMemo(() => {
        const date = new Date(selectedDate + "T00:00:00"); // Forzar hora local 00:00
        const day = date.getDay(); // 0 (Dom) a 6 (Sab)
        const diff = date.getDate() - (day === 0 ? 6 : day - 1); // Ajuste para que el lunes sea el día 1
        const monday = new Date(date.setDate(diff));

        return Array.from({ length: 7 }, (_, i) => {
            const d = new Date(monday);
            d.setDate(monday.getDate() + i);
            return d.toISOString().split('T')[0];
        });
    }, [selectedDate]);

    // Usar assignments o el draft si existe
    const effectiveAssignments = draftAssignments || assignments;

    // Motor de Horarios: Análisis Diario
    const dailyAnalysis = useMemo(() => {
        return weekDays.reduce((acc, day) => {
            acc[day] = StaffingEngine.generateDailyPlan(day, flights, effectiveAssignments);
            return acc;
        }, {} as Record<string, ReturnType<typeof StaffingEngine.generateDailyPlan>>);
    }, [weekDays, flights, effectiveAssignments]);

    const weeklySummary = useMemo(() => {
        const summary: Record<string, { flights: number; am: number; night: number; franco: number }> = {};
        weekDays.forEach(day => {
            const flightCount = flights.filter(f => f.fecha === day).length;
            const dayAssigs = effectiveAssignments.filter(a => a.fecha === day);

            const amCount = dayAssigs.filter(a => {
                if (a.es_franco) return false;
                const hour = parseInt(a.turno_raw.split(':')[0]);
                return hour >= 6 && hour < 14;
            }).length;

            const nightCount = dayAssigs.filter(a => {
                if (a.es_franco) return false;
                const hour = parseInt(a.turno_raw.split(':')[0]);
                return hour >= 22 || hour < 6;
            }).length;

            const francoCount = dayAssigs.filter(a => a.es_franco).length;

            summary[day] = { flights: flightCount, am: amCount, night: nightCount, franco: francoCount };
        });
        return summary;
    }, [weekDays, flights, effectiveAssignments]);

    const staffByShift = useMemo(() => {
        const currentAssignments = effectiveAssignments.filter(a => a.fecha === selectedDate);

        const getShiftStatus = (turno: string) => {
            if (!turno) return 'N/A';
            const hour = parseInt(turno.split(':')[0]);
            if (hour >= 6 && hour < 14) return 'AM';
            if (hour >= 14 && hour < 22) return 'PM';
            return 'NIGHT';
        };

        const am = currentAssignments.filter(a => !a.es_franco && getShiftStatus(a.turno_raw) === 'AM');
        const pm = currentAssignments.filter(a => !a.es_franco && getShiftStatus(a.turno_raw) === 'PM');
        const night = currentAssignments.filter(a => !a.es_franco && getShiftStatus(a.turno_raw) === 'NIGHT');
        const francos = currentAssignments.filter(a => a.es_franco);

        return { am, pm, night, francos };
    }, [effectiveAssignments, selectedDate]);

    // Función para actualizar turno de un empleado
    const updateShift = (staffId: number, fecha: string, newValue: string) => {
        const targetSet = draftAssignments ? setDraftAssignments : setAssignments;
        const isFranco = newValue.toUpperCase().trim() === 'F' || newValue.toUpperCase().trim() === 'FRANCO';

        targetSet(prev => {
            if (!prev) return [];
            const existingIndex = prev.findIndex(a => a.staffId === staffId && a.fecha === fecha);
            if (existingIndex >= 0) {
                // Actualizar existente
                const updated = [...prev];
                updated[existingIndex] = {
                    ...updated[existingIndex],
                    turno_raw: isFranco ? 'F' : newValue,
                    es_franco: isFranco,
                    is_suggested: false // Si se edita manualmente, ya no es sugerencia
                };
                return updated;
            } else {
                // Crear nueva asignación
                return [...prev, {
                    id: `${staffId}_${fecha}`,
                    staffId,
                    fecha,
                    turno_raw: isFranco ? 'F' : newValue,
                    es_franco: isFranco
                }];
            }
        });
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Draft Mode Banner */}
            {draftAssignments && (
                <div className="bg-purple-600 text-white p-4 rounded-xl shadow-xl flex items-center justify-between animate-in slide-in-from-top duration-300 mb-6">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/20 rounded-lg">
                            <Sparkles className="w-6 h-6 animate-pulse" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">Propuesta Automática Generada</h3>
                            <p className="text-purple-100 text-sm">Estás viendo una vista previa. Revisa los turnos y confirma para guardar.</p>
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={() => setDraftAssignments(null)}
                            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-lg transition-colors flex items-center gap-2"
                        >
                            <span>❌</span> Descartar Cambios (Volver)
                        </button>
                        <button
                            onClick={async () => {
                                setAssignments(draftAssignments);
                                await saveStaffData(draftAssignments, staffList);
                                setDraftAssignments(null);
                                toast.success('Horarios confirmados y guardados.');
                            }}
                            className="px-6 py-2 bg-white text-purple-700 font-bold rounded-lg hover:bg-gray-100 shadow-md flex items-center gap-2"
                        >
                            <Check className="w-4 h-4" />
                            Aprobar y Guardar
                        </button>
                    </div>
                </div>
            )}

            <div className="flex flex-col md:flex-row justify-between items-end gap-4 border-b dark:border-slate-800 pb-6 print:hidden">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter uppercase italic flex items-center gap-2"><Users className="text-blue-500" /> Operaciones de Planta</h2>
                    <p className="text-slate-500 text-xs font-bold uppercase mt-1">Disponibilidad de personal por turno</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={async () => {
                            try {
                                const proposal = StaffingEngine.generateWeeklyProposal(weekDays, staffList, flights, assignments);

                                // Estrategia "Smart Reschedule":
                                // 1. Mantener SOLO las asignaciones que son "Hard Constraints"
                                const hardConstraints = ['VACACIONES', 'LICENCIA', 'SUSPENSION', 'ENFERMEDAD'];

                                const preservedAssignments = assignments.filter(a => {
                                    // Si no es de esta semana, se queda (aunque weekDays cubre la vista)
                                    if (!weekDays.includes(a.fecha)) return true;
                                    // Si es Hard Constraint, se queda
                                    return a.tipo_ausencia && hardConstraints.includes(a.tipo_ausencia);
                                });

                                // 2. Combinar preservados + propuesta nueva
                                const newAssignments = [...preservedAssignments, ...proposal];

                                setDraftAssignments(newAssignments);
                                toast.success(`${proposal.length} asignaciones generadas (Francos re-organizados).`);
                            } catch (e) {
                                console.error(e);
                                toast.error('Error al generar horarios');
                            }
                        }}
                        className="p-2 px-4 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-bold text-xs uppercase flex items-center gap-2 shadow-lg transition-all transform hover:scale-105"
                    >
                        <Sparkles className="w-4 h-4" />
                        Auto-Schedule
                    </button>
                    <button
                        onClick={async () => {
                            const name = prompt('Nombre del nuevo personal:');
                            if (name) {
                                const role = prompt('Rol (ej: COCINA, CHOFER):', 'OPERARIO');
                                if (role) {
                                    const newStaff: Staff = {
                                        id: Math.max(...staffList.map(s => s.id), 0) + 1,
                                        nombre: name.toUpperCase(),
                                        rol: role.toUpperCase(),
                                        legajo: '0000',
                                        dni: '00000000'
                                    };
                                    const updated = [...staffList, newStaff];
                                    setStaffList(updated);

                                    // Save using the imported service
                                    const res = await saveStaffData(assignments, updated);
                                    if (!res.success) toast.error('Error guardando: ' + res.error);
                                }
                            }
                        }}
                        className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-black text-[10px] uppercase hover:bg-emerald-700 shadow-lg flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" /> Agregar Personal
                    </button>
                    <div className="flex bg-slate-200 dark:bg-slate-900 p-1 rounded-xl">
                        <button onClick={() => setStaffSubTab('shifts')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase transition-all ${staffSubTab === 'shifts' ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-sm' : 'text-slate-400'}`}>Vista Turnos</button>
                        <button onClick={() => setStaffSubTab('weekly')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase transition-all ${staffSubTab === 'weekly' ? 'bg-white dark:bg-slate-800 text-blue-600 shadow-sm' : 'text-slate-400'}`}>Cronograma Semanal</button>
                    </div>
                </div>
            </div>

            {/* Date Navigation for Shifts View */}
            {staffSubTab === 'shifts' && (
                <div className="flex items-center justify-center gap-4 py-4 bg-slate-100 dark:bg-slate-900/50 rounded-xl mb-4 border border-slate-200 dark:border-slate-800">
                    <button
                        onClick={() => {
                            const d = new Date(selectedDate);
                            d.setDate(d.getDate() - 1);
                            setSelectedDate(d.toISOString().split('T')[0]);
                        }}
                        className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors"
                    >
                        <ChevronLeft className="w-6 h-6 text-slate-500" />
                    </button>
                    <div className="flex flex-col items-center">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Viendo turnos del</span>
                        <div className="flex items-center gap-2">
                            <input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="bg-transparent font-black text-xl text-slate-800 dark:text-white uppercase text-center border-none outline-none focus:ring-0 cursor-pointer"
                            />
                        </div>
                    </div>
                    <button
                        onClick={() => {
                            const d = new Date(selectedDate);
                            d.setDate(d.getDate() + 1);
                            setSelectedDate(d.toISOString().split('T')[0]);
                        }}
                        className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors"
                    >
                        <ChevronRight className="w-6 h-6 text-slate-500" />
                    </button>
                </div>
            )}

            {/* Estilos de Impresión */}
            <style>{`
        @media print {
          @page { size: landscape; margin: 5mm; }
          
          /* 1. RESET UNIVERSAL PARA IMPRESIÓN */
          *, *::before, *::after {
            color: black !important;
            background-color: transparent !important;
            box-shadow: none !important;
            text-shadow: none !important;
            position: static !important; /* ELIMINA Sticky/Fixed para imprimir */
            overflow: visible !important;
          }
          
          /* 2. FORZAR FONDO BLANCO */
          body, html, #root, main, .bg-slate-50, .dark\\:bg-slate-950 {
            background-color: white !important;
          }

          /* 3. OCULTAR UI NO DESEADA */
          aside, nav, header, button, .no-print, [role="button"],
          .flex.justify-between.items-center,
          .flex.gap-2 /* Oculta botones flotaantes */
          { 
            display: none !important; 
          }

          /* 4. LAYOUT PLANO */
          #root, .flex, .flex-col, .h-screen, .min-h-screen {
            display: block !important;
            height: auto !important;
            width: 100% !important;
            position: static !important;
            overflow: visible !important;
          }
          
          main {
            zoom: 90%;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
          }

          /* 5. TABLA */
          table {
            width: 100%;
            border-collapse: collapse;
            border: 2px solid black !important;
            font-size: 11px !important;
          }
          
          thead { display: table-header-group !important; }
          tbody { display: table-row-group !important; }
          input {
            border: none !important;
            background: transparent !important;
            width: auto !important;
            color: black !important;
            font-weight: bold !important;
            text-align: center;
          }

          /* Aplanamiento del Layout */
          #root, .flex, .flex-col, .h-screen, .min-h-screen {
            display: block !important;
            height: auto !important;
            width: 100% !important;
            position: static !important;
            overflow: visible !important;
          }

          /* Configuración del contenedor principal */
          main {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            max-width: none !important;
            overflow: visible !important;
            background: white !important;
            zoom: 85%; /* Un poco más grande para llenar la hoja */
          }

          /* Estilo de la Tabla */
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px !important; /* Letra un poco más grande */
            page-break-inside: auto;
            margin-top: 10px;
          }
          
          th, td {
            border: 1px solid #000 !important;
            padding: 4px !important;
            color: black !important;
            background: white !important;
          }

          /* Preservar encabezados de tabla */
          th {
            background-color: #eee !important;
            font-weight: 900 !important;
            text-transform: uppercase;
            text-align: center !important;
          }
          
          /* Resaltar Nombres */
          td:first-child, td:nth-child(2) {
            font-weight: 900 !important;
            font-size: 11px !important;
            text-align: left !important;
          }
          
          /* Ajustes de celdas */
          input {
            border: none !important;
            background: transparent !important;
            width: auto !important;
            color: black !important;
            text-align: center;
          }

          /* Ocultar scrollbars */
          ::-webkit-scrollbar { display: none; }
        }
      `}</style>


            {staffSubTab === 'shifts' ? (
                <DndContext
                    onDragEnd={async (event) => {
                        const { active, over } = event;

                        if (!over) return;

                        // active.id is the draggable id (e.g. "staff_123")
                        // over.id is the droppable container id (e.g. "am_pm" or "night")
                        const staffId = active.data.current?.staffId as number;

                        // Determine Target Shift based on Drop Zone
                        let newShift = '06:00 - 14:00'; // Default AM
                        if (over.id === 'night') {
                            newShift = '22:00 - 06:00';
                        }

                        // We only want to update if the shift actually changes broadly (AM/PM <-> Night)
                        // But for now, dropping in a zone enforces the default time of that zone
                        // Ideally we drag specific assignments. Here we are dragging "the person for this day"

                        // Update Logic
                        const currentAssign = assignments.find(a => a.staffId === staffId && a.fecha === selectedDate);

                        // If dropping in same broad zone, maybe don't change time? 
                        // For prototype: Dropping in Night sets to 22-06. Dropping in AM/PM sets to 06-14.

                        // Optimistic Update
                        updateShift(staffId, selectedDate, newShift);

                        // Persist
                        const updatedAssignments = assignments.map(a => {
                            if (a.staffId === staffId && a.fecha === selectedDate) {
                                return { ...a, turno_raw: newShift, es_franco: false };
                            }
                            return a;
                        });

                        // If no assignment existed, we need to add it (handled by updateShift but persistence needs check)
                        // updateShift handles state, but we need to ensure verify saving
                        await saveStaffData(updatedAssignments, staffList);
                        toast.success(`Turno actualizado a ${over.id === 'night' ? 'NOCHE' : 'MAÑANA'}`);
                    }}
                >
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Turno Actual (AM/PM) */}
                        <DroppableShiftZone
                            id="am_pm"
                            title="Turno Actual (AM/PM)"
                            icon={<Clock className="text-blue-500" />}
                        >
                            {staffByShift.am.concat(staffByShift.pm).map(a => {
                                const person = staffList.find(s => s.id === a.staffId);
                                if (!person) return null;
                                return (
                                    <DraggableStaffCard
                                        key={a.id}
                                        id={`card_${a.id}`}
                                        staff={person}
                                        assignment={a}
                                    />
                                );
                            })}
                            {staffByShift.am.concat(staffByShift.pm).length === 0 && (
                                <div className="p-8 text-center text-slate-300 font-bold border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                                    Arrastra aquí para asignar turno mañana/tarde
                                </div>
                            )}
                        </DroppableShiftZone>

                        {/* Turno Siguiente (NIGHT) */}
                        <DroppableShiftZone
                            id="night"
                            title="Siguiente Turno (NIGHT)"
                            icon={<ArrowRight className="text-slate-400" />}
                        >
                            {staffByShift.night.map(a => {
                                const person = staffList.find(s => s.id === a.staffId);
                                if (!person) return null;
                                return (
                                    <DraggableStaffCard
                                        key={a.id}
                                        id={`card_${a.id}`}
                                        staff={person}
                                        assignment={a}
                                    />
                                );
                            })}
                            {staffByShift.night.length === 0 && (
                                <div className="p-8 text-center text-slate-300 font-bold border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                                    Arrastra aquí para asignar turno noche
                                </div>
                            )}
                        </DroppableShiftZone>
                    </div>
                </DndContext>
            ) : (
                <div className="space-y-6 animate-in slide-in-from-bottom-4">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-4 bg-white dark:bg-slate-900 p-2 rounded-xl border dark:border-slate-800 shadow-sm">
                            <button onClick={() => {
                                // Ir a la semana anterior
                                const d = new Date(weekDays[0]);
                                d.setDate(d.getDate() - 7);
                                setSelectedDate(d.toISOString().split('T')[0]);
                            }} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"><ChevronLeft className="w-4 h-4" /></button>
                            <span className="text-xs font-black uppercase tracking-widest px-4">Semana: {weekDays[0]} / {weekDays[6]}</span>
                            <button onClick={() => {
                                const d = new Date(weekDays[6]);
                                d.setDate(d.getDate() + 1);
                                setSelectedDate(d.toISOString().split('T')[0]);
                            }} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"><ChevronRight className="w-4 h-4" /></button>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => window.print()}
                                className="bg-slate-600 text-white px-4 py-2 rounded-lg font-black text-[10px] uppercase flex items-center gap-2 hover:bg-slate-700"
                            >
                                <Printer className="w-3 h-3" /> Imprimir
                            </button>
                            <button
                                onClick={() => {
                                    // Generar texto del horario para WhatsApp
                                    const scheduleText = `📋 *HORARIOS SEMANA ${weekDays[0]} a ${weekDays[6]}*\n\n` +
                                        Array.from(new Set(staffList.map(s => s.nombre.trim().toUpperCase())))
                                            .map(nombreUnico => {
                                                const person = staffList.find(s => s.nombre.trim().toUpperCase() === nombreUnico)!;
                                                const weekSchedule = weekDays.map(day => {
                                                    const assign = assignments.find(a => a.staffId === person.id && a.fecha === day);
                                                    return assign?.es_franco ? 'F' : (assign?.turno_raw || '-');
                                                });
                                                return `👤 *${person.nombre}* (${person.rol})\n${weekSchedule.join(' | ')}`;
                                            }).join('\n\n');

                                    // Abrir WhatsApp con el texto
                                    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(scheduleText)}`;
                                    window.open(whatsappUrl, '_blank');
                                }}
                                className="bg-green-600 text-white px-4 py-2 rounded-lg font-black text-[10px] uppercase flex items-center gap-2 hover:bg-green-700"
                            >
                                📱 WhatsApp
                            </button>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl border dark:border-slate-800 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-900 text-white">
                                        <th className="p-4 text-[10px] font-black uppercase sticky left-0 z-10 bg-slate-900 border-r border-slate-800 min-w-[200px]">
                                            <div className="text-blue-400 mb-1">HORARIOS PUEDEN VARIAR POR DEMANDA</div>
                                            NOMBRE Y APELLIDO
                                        </th>
                                        <th className="p-4 text-[10px] font-black uppercase sticky left-[200px] z-10 bg-slate-900 border-r border-slate-800 min-w-[120px]">Puesto</th>
                                        {weekDays.map((day, idx) => {
                                            const dateObj = new Date(day + "T00:00:00");
                                            const isWeekend = dateObj.getDay() === 0 || dateObj.getDay() === 6;
                                            return (
                                                <th key={day} className={`p-4 text-[10px] font-black uppercase text-center min-w-[120px] ${isWeekend ? 'bg-orange-200 text-orange-900' : ''}`}>
                                                    {['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'][dateObj.getDay()]} <br />
                                                    {dateObj.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                                                </th>
                                            );
                                        })}
                                    </tr>
                                    {/* ENGINE ANALYSIS ROW */}
                                    <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                                        <td className="p-2 sticky left-0 z-10 bg-slate-50 dark:bg-slate-800/50 border-r border-slate-200 dark:border-slate-700 font-bold text-[9px] text-slate-400 text-right italic">
                                            MOTOR DE HORARIOS
                                        </td>
                                        <td className="sticky left-[200px] z-10 bg-slate-50 dark:bg-slate-800/50 border-r border-slate-200 dark:border-slate-700"></td>
                                        {weekDays.map(day => {
                                            const analysis = dailyAnalysis[day];
                                            const isPico = analysis.classification === DayClassification.PICO;
                                            const isMedio = analysis.classification === DayClassification.MEDIO;
                                            const color = isPico ? 'bg-red-500 text-white' : isMedio ? 'bg-yellow-400 text-slate-900' : 'bg-green-500 text-white';

                                            return (
                                                <td key={day} className="p-2 text-center align-top border-r border-slate-200 dark:border-slate-700">
                                                    <div className="flex flex-col items-center gap-1">
                                                        <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${color}`}>
                                                            {analysis.classification}
                                                        </span>
                                                        <div className="text-[8px] text-slate-400 font-bold" title="Carga del Día Anterior (Vuelos D+1)">
                                                            CARGA: {analysis.productionLoad}
                                                        </div>
                                                        <div className="text-[8px] text-slate-500 flex gap-2 border-t border-slate-200 mt-1 pt-1 w-full justify-center">
                                                            <div className="flex flex-col items-center">
                                                                <span className="text-[7px] uppercase">DÍA</span>
                                                                <span className="font-black">
                                                                    {analysis.recommendedStaff.day} <span className="text-slate-400 font-normal">/ {analysis.realStaff?.day}</span>
                                                                </span>
                                                            </div>
                                                            <div className="w-[1px] h-full bg-slate-300"></div>
                                                            <div className="flex flex-col items-center">
                                                                <span className="text-[7px] uppercase">NOCHE</span>
                                                                <span className="font-black">
                                                                    {analysis.recommendedStaff.night} <span className="text-slate-400 font-normal">/ {analysis.realStaff?.night}</span>
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                            );
                                        })}
                                    </tr>
                                </thead>
                                {/* TABLE BODY */}
                                <tbody className="divide-y dark:divide-slate-800">
                                    {Array.from(new Set(staffList.map(s => s.nombre.trim().toUpperCase())))
                                        .map(nombreUnico => staffList.find(s => s.nombre.trim().toUpperCase() === nombreUnico)!)
                                        .map(s => (
                                            <StaffWeeklyRow
                                                key={s.id}
                                                staff={s}
                                                weekDays={weekDays}
                                                assignments={effectiveAssignments}
                                                onEditProfile={setEditingStaffProfile}
                                                onEditShift={(staffId, staffName, date, assig) => {
                                                    const turnoRaw = assig?.turno_raw || '06:00 - 14:00';
                                                    const [horaIn, horaOut] = turnoRaw.includes('-')
                                                        ? turnoRaw.split('-').map(t => t.trim())
                                                        : ['06:00', '14:00'];
                                                    setEditingShift({
                                                        staffId,
                                                        staffName,
                                                        fecha: date,
                                                        horaIn: horaIn || '06:00',
                                                        horaOut: horaOut || '14:00',
                                                        esFranco: assig?.es_franco || false,
                                                        tipoAusencia: assig?.tipo_ausencia || (assig?.es_franco ? 'FRANCO' : null),
                                                        comentario: assig?.comentario || ''
                                                    });
                                                }}
                                            />
                                        ))
                                    }
                                    <tr className="bg-orange-100 dark:bg-orange-900/20 border-t-2 border-slate-300">
                                        <td colSpan={2} className="p-3 text-[10px] font-black uppercase pl-4 border-r dark:border-slate-800">CANT VUELOS</td>
                                        {weekDays.map(day => (
                                            <td key={day} className="p-3 text-center text-xs font-black border-r dark:border-slate-800">{weeklySummary[day]?.flights}</td>
                                        ))}
                                    </tr>
                                    <tr className="bg-yellow-50 dark:bg-yellow-900/10">
                                        <td colSpan={2} className="p-3 text-[10px] font-black uppercase pl-4 border-r dark:border-slate-800">6:00 A 14:00</td>
                                        {weekDays.map(day => (
                                            <td key={day} className="p-3 text-center text-xs font-black border-r dark:border-slate-800">{weeklySummary[day]?.am}</td>
                                        ))}
                                    </tr>
                                    <tr className="bg-blue-50 dark:bg-blue-900/10">
                                        <td colSpan={2} className="p-3 text-[10px] font-black uppercase pl-4 border-r dark:border-slate-800">22:00 A 6:00</td>
                                        {weekDays.map(day => (
                                            <td key={day} className="p-3 text-center text-xs font-black border-r dark:border-slate-800">{weeklySummary[day]?.night}</td>
                                        ))}
                                    </tr>
                                    <tr className="bg-slate-100 dark:bg-slate-800">
                                        <td colSpan={2} className="p-3 text-[10px] font-black uppercase pl-4 border-r dark:border-slate-800">FRANCOS</td>
                                        {weekDays.map(day => (
                                            <td key={day} className="p-3 text-center text-xs font-black border-r dark:border-slate-800">{weeklySummary[day]?.franco}</td>
                                        ))}
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL EDICIÓN DE TURNO */}
            {editingShift && (
                <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
                        <div className="bg-blue-600 p-4 flex justify-between items-center text-white">
                            <div className="flex items-center gap-3">
                                <Clock className="w-6 h-6" />
                                <h3 className="text-lg font-black uppercase tracking-tighter">Editar Turno</h3>
                            </div>
                            <button onClick={() => setEditingShift(null)} className="text-white/70 hover:text-white"><X /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="text-center mb-4">
                                <p className="font-black text-xl dark:text-white">{editingShift.staffName}</p>
                                <p className="text-sm text-slate-500">{editingShift.fecha}</p>
                            </div>

                            {/* Selector de Estado */}
                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-500 mb-2">Estado del Día</label>
                                <select
                                    value={editingShift.tipoAusencia || 'TRABAJA'}
                                    onChange={e => {
                                        const value = e.target.value;
                                        if (value === 'TRABAJA') {
                                            setEditingShift({ ...editingShift, esFranco: false, tipoAusencia: null });
                                        } else {
                                            setEditingShift({
                                                ...editingShift,
                                                esFranco: true,
                                                tipoAusencia: value as 'FRANCO' | 'VACACIONES' | 'LICENCIA' | 'SUSPENSION' | 'ENFERMEDAD'
                                            });
                                        }
                                    }}
                                    className="w-full p-3 rounded-xl border dark:border-slate-700 dark:bg-slate-800 font-bold dark:text-white"
                                >
                                    <option value="TRABAJA">✅ TRABAJA</option>
                                    <option value="FRANCO">🏠 FRANCO (día libre)</option>
                                    <option value="VACACIONES">🏖️ VACACIONES</option>
                                    <option value="LICENCIA">📋 LICENCIA</option>
                                    <option value="SUSPENSION">⚠️ SUSPENSIÓN</option>
                                    <option value="ENFERMEDAD">🏥 ENFERMEDAD</option>
                                </select>
                            </div>

                            {!editingShift.esFranco && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold uppercase text-slate-500 mb-2">Hora Entrada</label>
                                        <input
                                            type="time"
                                            value={editingShift.horaIn}
                                            onChange={e => setEditingShift({ ...editingShift, horaIn: e.target.value })}
                                            className="w-full p-3 rounded-xl border dark:border-slate-700 dark:bg-slate-800 font-bold dark:text-white"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold uppercase text-slate-500 mb-2">Hora Salida</label>
                                        <input
                                            type="time"
                                            value={editingShift.horaOut}
                                            onChange={e => setEditingShift({ ...editingShift, horaOut: e.target.value })}
                                            className="w-full p-3 rounded-xl border dark:border-slate-700 dark:bg-slate-800 font-bold dark:text-white"
                                        />
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-500 mb-2">Comentario (opcional)</label>
                                <textarea
                                    value={editingShift.comentario}
                                    onChange={e => setEditingShift({ ...editingShift, comentario: e.target.value })}
                                    placeholder="Ej: Cubre a Juan, turno cambiado..."
                                    className="w-full p-3 rounded-xl border dark:border-slate-700 dark:bg-slate-800 dark:text-white resize-none h-20"
                                />
                            </div>
                        </div>
                        <div className="p-4 border-t dark:border-slate-800 flex justify-end gap-3">
                            <button
                                onClick={() => setEditingShift(null)}
                                className="px-4 py-2 font-black text-xs uppercase text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={async () => {
                                    const newValue = editingShift.esFranco ? 'F' : `${editingShift.horaIn} - ${editingShift.horaOut}`;
                                    updateShift(editingShift.staffId, editingShift.fecha, newValue);

                                    setAssignments(prev => {
                                        const updated = [...prev];
                                        const idx = updated.findIndex(a => a.staffId === editingShift.staffId && a.fecha === editingShift.fecha);
                                        if (idx >= 0) {
                                            updated[idx] = {
                                                ...updated[idx],
                                                comentario: editingShift.comentario,
                                                tipo_ausencia: editingShift.tipoAusencia
                                            };
                                        }

                                        saveStaffData(updated, staffList);
                                        return updated;
                                    });

                                    setEditingShift(null);
                                }}
                                className="px-6 py-2 bg-blue-600 text-white font-black text-xs uppercase rounded-lg hover:bg-blue-700"
                            >
                                Guardar Cambios
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Staff Profile Edit Modal */}
            {editingStaffProfile && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                        {/* Header */}
                        <div className="bg-slate-800 p-4 border-b border-slate-700 flex justify-between items-center">
                            <h3 className="text-white font-bold text-lg flex items-center gap-2">
                                <User className="w-5 h-5 text-blue-400" />
                                Editar Perfil
                            </h3>
                            <button
                                onClick={() => setEditingStaffProfile(null)}
                                className="text-slate-400 hover:text-white"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="p-6 space-y-6">
                            <div>
                                <h4 className="font-bold text-slate-800 text-lg mb-1">{editingStaffProfile.nombre} {editingStaffProfile.apellido}</h4>
                                <p className="text-slate-500 text-sm">{editingStaffProfile.rol_principal || 'Sin rol asignado'}</p>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Preferencia de Turno</label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {[
                                            { id: ShiftPreference.DAY_ONLY, label: 'Mañana', icon: Sun },
                                            { id: ShiftPreference.NIGHT_ONLY, label: 'Noche', icon: Moon },
                                            { id: ShiftPreference.FLEX, label: 'Flex', icon: ArrowRightLeft },
                                        ].map((opt) => (
                                            <button
                                                key={opt.id}
                                                onClick={() => setEditingStaffProfile({ ...editingStaffProfile, shift_preference: opt.id })}
                                                className={`flex flex-col items-center justify-center p-3 rounded-lg border-2 transition-all ${editingStaffProfile.shift_preference === opt.id
                                                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                                                    : 'border-slate-100 hover:border-slate-200 text-slate-400'
                                                    }`}
                                            >
                                                <opt.icon className="w-6 h-6 mb-1" />
                                                <span className="text-xs font-bold">{opt.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-3 pt-2 border-t border-slate-100">
                                    <label className="flex items-center gap-3 p-3 rounded-lg border border-slate-100 cursor-pointer hover:bg-slate-50 transition-colors">
                                        <input
                                            type="checkbox"
                                            checked={editingStaffProfile.is_franquero}
                                            onChange={(e) => setEditingStaffProfile({ ...editingStaffProfile, is_franquero: e.target.checked })}
                                            className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                                        />
                                        <div>
                                            <span className="block text-sm font-bold text-slate-700">Es Franquero</span>
                                            <span className="block text-xs text-slate-400">Cubre francos de otros empleados</span>
                                        </div>
                                    </label>

                                    <label className="flex items-center gap-3 p-3 rounded-lg border border-slate-100 cursor-pointer hover:bg-slate-50 transition-colors">
                                        <input
                                            type="checkbox"
                                            checked={editingStaffProfile.can_cover_supervision}
                                            onChange={(e) => setEditingStaffProfile({ ...editingStaffProfile, can_cover_supervision: e.target.checked })}
                                            className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                                        />
                                        <div>
                                            <span className="block text-sm font-bold text-slate-700">Puede Supervisar</span>
                                            <span className="block text-xs text-slate-400">Habilitado para cubrir rol de supervisor</span>
                                        </div>
                                    </label>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
                            <button
                                onClick={() => setEditingStaffProfile(null)}
                                className="px-4 py-2 text-slate-600 font-bold text-sm hover:bg-slate-200 rounded-lg"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={async () => {
                                    const updatedList = staffList.map(s => s.id === editingStaffProfile.id ? editingStaffProfile : s);
                                    setStaffList(updatedList);

                                    await saveStaffData(assignments, updatedList);

                                    setEditingStaffProfile(null);
                                    toast.success('Perfil actualizado');
                                }}
                                className="px-6 py-2 bg-blue-600 text-white font-bold text-sm rounded-lg hover:bg-blue-700 shadow-md transform hover:scale-105 transition-all"
                            >
                                Guardar Cambios
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};


export default StaffManager;
