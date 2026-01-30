import {
    Flight,
    Staff,
    StaffAssignment,
    DailyRecommendation,
    DayClassification,
    ShiftPreference
} from '../types';

/**
 * MOTOR DE HORARIOS (STAFFING ENGINE)
 * 
 * Concepto Clave: La producción del día D es para cubrir los vuelos del día D+1.
 * P(D) = V(D+1)
 */

export const StaffingEngine = {

    /**
     * Calcula la Carga de Producción para una fecha dada (D).
     * La carga es el número de vuelos que salen en D+1 (mañana del día siguiente).
     */
    calculateProductionLoad: (dateStr: string, allFlights: Flight[]): number => {
        const today = new Date(dateStr + 'T00:00:00');
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const tomorrowStr = tomorrow.toISOString().split('T')[0];

        // Filtramos vuelos de D+1
        const flightsTomorrow = allFlights.filter(f => f.fecha === tomorrowStr);

        return flightsTomorrow.length;
    },

    /**
     * Clasifica el día según la carga de producción.
     * LIVIANO: <= 2
     * MEDIO: 3-4
     * PICO: >= 5
     */
    getClassification: (productionLoad: number): DayClassification => {
        if (productionLoad <= 2) return DayClassification.LIVIANO;
        if (productionLoad <= 4) return DayClassification.MEDIO;
        return DayClassification.PICO;
    },

    /**
     * Obtiene la dotación recomendada según clasificación y día de la semana.
     * 
     * Regla Copa (Fin de Semana): Si hay vuelos de madrugada (implícito en fines de semana para este proyecto),
     * la noche se mantiene en 3 personas.
     */
    getRecommendedStaffing: (classification: DayClassification, dateStr: string, hasCopaWeekend: boolean = false): { day: number, night: number } => {
        let dayStaff = 3;
        let nightStaff = 2;

        switch (classification) {
            case DayClassification.LIVIANO:
                dayStaff = 3;
                nightStaff = 2;
                break;
            case DayClassification.MEDIO:
                dayStaff = 4;
                nightStaff = 2; // Ojo: subir a 3 si hay "fricción externa" (implementar flag luego)
                break;
            case DayClassification.PICO:
                dayStaff = 5;
                nightStaff = 3;
                break;
        }

        // Regla Fin de Semana: Estabilidad en noche
        const date = new Date(dateStr + 'T00:00:00');
        const dayOfWeek = date.getDay(); // 0 = Dom, 6 = Sab
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

        if (isWeekend || hasCopaWeekend) {
            // Copa opera fines de semana fuerte, asegurar noche
            if (nightStaff < 3) nightStaff = 3;
        }

        return { day: dayStaff, night: nightStaff };
    },

    /**
     * Genera el plan diario comparando Recomendación vs Realidad.
     */
    generateDailyPlan: (
        dateStr: string,
        allFlights: Flight[],
        allAssignments: StaffAssignment[]
    ): DailyRecommendation => {

        const load = StaffingEngine.calculateProductionLoad(dateStr, allFlights);
        const classification = StaffingEngine.getClassification(load);

        // Determinar si es finde (simplificado para "Regla Copa")
        // En un futuro, chequear si hay vuelos específicos de Copa en D+1 madrugada
        const hasCopaFlights = allFlights.some(f =>
            f.fecha === new Date(new Date(dateStr).setDate(new Date(dateStr).getDate() + 1)).toISOString().split('T')[0]
            && f.aerolinea.toUpperCase().includes('COPA')
        );

        const recommendation = StaffingEngine.getRecommendedStaffing(classification, dateStr, hasCopaFlights);

        // Calcular asignación REAL
        const assignmentsToday = allAssignments.filter(a => a.fecha === dateStr && !a.es_franco && !a.tipo_ausencia);

        let realDay = 0;
        let realNight = 0;

        assignmentsToday.forEach(a => {
            const hour = parseInt(a.turno_raw.split(':')[0]);
            // Turno Noche: Generalmente entra 22:00 o antes de las 06:00
            // Turno Mañana: Entra 06:00 - 14:00
            if (hour >= 20 || hour < 5) {
                realNight++;
            } else {
                realDay++;
            }
        });

        const flags: string[] = [];

        if (realDay < recommendation.day) flags.push('UNDERSTAFFED_DAY');
        if (realNight < recommendation.night) flags.push('UNDERSTAFFED_NIGHT');
        if (realDay > recommendation.day) flags.push('OVERSTAFFED_DAY');
        if (classification === DayClassification.PICO && (realDay + realNight) < (recommendation.day + recommendation.night)) {
            flags.push('CRITICAL_UNDERSTAFFING');
        }

        return {
            date: dateStr,
            classification,
            productionLoad: load,
            recommendedStaff: recommendation,
            realStaff: { day: realDay, night: realNight },
            flags,
            required_supervision_block: false // TODO: Implementar lógica de Emanuel
        };
    },

    /**
     * Propone una distribución semanal de turnos basada en la demanda y preferencias.
     * Respeta francos y licencias YA asignados en currentAssignments (no los sobreescribe).
     * Intenta cubrir los huecos con el personal disponible.
     */
    generateWeeklyProposal: (
        weekDates: string[],
        staffList: Staff[],
        allFlights: Flight[],
        currentAssignments: StaffAssignment[]
    ): StaffAssignment[] => {
        const proposedAssignments: StaffAssignment[] = [];
        const staffWorkDaysCount: Record<number, number> = {};

        // 1. Identificar Restricciones Duras (Hard Constraints)
        // Estas NO se tocan. Todo lo demás (Francos manuales, huecos) es re-organizable.
        const hardConstraints = currentAssignments.filter(a =>
            a.tipo_ausencia === 'VACACIONES' ||
            a.tipo_ausencia === 'LICENCIA' ||
            a.tipo_ausencia === 'SUSPENSION' ||
            a.tipo_ausencia === 'ENFERMEDAD'
        );

        // Inicializar contadores con los días ya ocupados por hard constraints (si cuentan como 'trabajo' o 'ocupado')
        // Generalmente Licencia/Vacaciones no cuentan para el límite de "días trabajados" en el sentido de fatiga, 
        // pero sí ocupan al personal.
        staffList.forEach(s => staffWorkDaysCount[s.id] = 0);

        // 2. Ordenar días por Demanda (Prioridad a PICO)
        // Calculamos la carga de cada día primero
        const dayLoads = weekDates.map(date => ({
            date,
            load: StaffingEngine.generateDailyPlan(date, allFlights, []).recommendedStaff
        })).sort((a, b) => {
            // Ordenar descendente por necesidad total (dia + noche)
            return (b.load.day + b.load.night) - (a.load.day + a.load.night);
        });

        // 3. Asignar Turnos para cada día (en orden de prioridad)
        for (const { date: dateStr, load: needed } of dayLoads) {

            // Identificar Staff Disponible para ESTA fecha
            const availableStaff = staffList.filter(s => {
                // Chequear Hard Constraints
                const isBlocked = hardConstraints.some(a => a.staffId === s.id && a.fecha === dateStr);
                if (isBlocked) return false;

                // Chequear límite semanal (max 6 días)
                if (staffWorkDaysCount[s.id] >= 6) return false;

                return true;
            });

            // A. Asignar Noche
            let currentNight = 0;
            const nightCandidates = availableStaff.filter(s =>
                s.shift_preference === ShiftPreference.NIGHT_ONLY ||
                s.shift_preference === ShiftPreference.FLEX ||
                !s.shift_preference // Default to candidates if undefined
            ).sort((a, b) => {
                // Priorizar NIGHT_ONLY
                if (a.shift_preference === ShiftPreference.NIGHT_ONLY && b.shift_preference !== ShiftPreference.NIGHT_ONLY) return -1;
                if (a.shift_preference !== ShiftPreference.NIGHT_ONLY && b.shift_preference === ShiftPreference.NIGHT_ONLY) return 1;
                // Equilibrar carga
                return staffWorkDaysCount[a.id] - staffWorkDaysCount[b.id];
            });

            // Helper para asignar
            const assign = (staff: Staff, turno: string) => {
                proposedAssignments.push({
                    id: Math.random().toString(),
                    staffId: staff.id,
                    fecha: dateStr,
                    turno_raw: turno,
                    es_franco: false,
                    comentario: 'Auto-Smart',
                    is_suggested: true
                });
                staffWorkDaysCount[staff.id]++;
            };

            const assignedIdsThisDay = new Set<number>();

            while (currentNight < needed.night && nightCandidates.length > 0) {
                const staff = nightCandidates.shift();
                if (staff) {
                    assign(staff, '22:00 - 06:00');
                    assignedIdsThisDay.add(staff.id);
                    currentNight++;
                }
            }

            // B. Asignar Mañana
            let currentDay = 0;
            const dayCandidates = availableStaff.filter(s =>
                !assignedIdsThisDay.has(s.id) &&
                (s.shift_preference === ShiftPreference.DAY_ONLY ||
                    s.shift_preference === ShiftPreference.FLEX ||
                    !s.shift_preference)
            ).sort((a, b) => {
                if (a.shift_preference === ShiftPreference.DAY_ONLY && b.shift_preference !== ShiftPreference.DAY_ONLY) return -1;
                if (a.shift_preference !== ShiftPreference.DAY_ONLY && b.shift_preference === ShiftPreference.DAY_ONLY) return 1;
                return staffWorkDaysCount[a.id] - staffWorkDaysCount[b.id];
            });

            while (currentDay < needed.day && dayCandidates.length > 0) {
                const staff = dayCandidates.shift();
                if (staff) {
                    assign(staff, '06:00 - 14:00');
                    assignedIdsThisDay.add(staff.id);
                    currentDay++;
                }
            }
        }

        // 4. Completar con Francos Sugeridos para los días no asignados
        // (Opcional, pero ayuda visualmente a ver que "se pensó" en el franco)
        weekDates.forEach(dateStr => {
            staffList.forEach(s => {
                const hasHard = hardConstraints.some(a => a.staffId === s.id && a.fecha === dateStr);
                const hasProposed = proposedAssignments.some(a => a.staffId === s.id && a.fecha === dateStr);

                if (!hasHard && !hasProposed) {
                    // Es un día libre -> Generar Franco Sugerido
                    proposedAssignments.push({
                        id: Math.random().toString(),
                        staffId: s.id,
                        fecha: dateStr,
                        turno_raw: 'F',
                        es_franco: true,
                        comentario: 'Franco Sugerido',
                        is_suggested: true
                    });
                }
            });
        });

        return proposedAssignments;
    }
};
