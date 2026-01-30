// dataLoader.ts - Carga datos directamente desde los archivos CSV
import { Flight, Recipe, CalendarCycle, ClassType, ServiceType, Staff, StaffAssignment, SubRecipe, Item, Sector } from './types';
import { calculateService } from './constants';

// URLs de los archivos CSV (relativos a public/)
const CSV_PATHS = {
    programacion: '/BD CSV/BD PROGRAMACION.csv',
    economy: '/BD CSV/BD 3.1 Copa - Economy.csv',
    business: '/BD CSV/DB 3.2 Copa - Business.csv',
    crew: '/BD CSV/DB 3.3 Copa - Crew.csv',
    calendario: '/BD CSV/DB Calendario de ciclos.csv',
    personal: '/BD CSV/BD_PERSONAL_NORMALIZADA.csv.txt',
    subRecetasEconomyBusiness: '/BD CSV/BD_SUB_RECETAS_BUSINESS_ECONOMY_V2_BRUTA_NETA.CSV',
    subRecetasCrewDesayuno: '/BD CSV/BD_SUB_RECETAS_CREW_DESAYUNO_V2_BRUTA_NETA.CSV',
    subRecetasCrewSnack: '/BD CSV/BD_SUB_RECETAS_SNACK_CREW_V2_BRUTA_NETA.txt',
    subRecetasCrewAlmuerzoCena: '/BD CSV/BD_SUB_RECETAS_CREW_ALMUERZO_CENA_V2_BRUTA_NETA.CSV'
};

// Parser genérico de CSV
const parseCSV = (text: string): string[][] => {
    return text.split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .map(line => line.split(',').map(cell => cell.trim().replace(/"/g, '')));
};

// Mapeo de clase string a enum
const mapClase = (clase: string): ClassType => {
    const normalized = clase.toUpperCase().trim();
    if (normalized === 'ECONOMY') return ClassType.ECONOMY;
    if (normalized === 'BUSINESS') return ClassType.BUSINESS;
    if (normalized === 'CREW') return ClassType.CREW;
    return ClassType.ECONOMY;
};

// Mapeo de servicio string a enum
const mapServicio = (servicio: string): ServiceType => {
    const normalized = servicio.toUpperCase().trim();
    if (normalized === 'DESAYUNO') return ServiceType.DESAYUNO;
    if (normalized === 'ALMUERZO') return ServiceType.ALMUERZO;
    if (normalized === 'CENA') return ServiceType.CENA;
    if (normalized === 'SNACK') return ServiceType.SNACK;
    if (normalized === 'MERIENDA') return ServiceType.MERIENDA;
    return ServiceType.DESAYUNO;
};

// Cargar vuelos desde CSV de programación
export const loadFlightsFromCSV = async (station: string = 'ROSARIO'): Promise<Flight[]> => {
    try {
        const response = await fetch(CSV_PATHS.programacion);
        if (!response.ok) throw new Error('No se pudo cargar BD PROGRAMACION.csv');

        const text = await response.text();
        const rows = parseCSV(text);
        const flights: Flight[] = [];

        // Saltear header
        rows.slice(1).forEach((cols, idx) => {
            if (cols.length < 8) return;

            // Filtrar por estación
            const escala = cols[2]?.toUpperCase().trim();
            if (station) {
                const target = station.toUpperCase();
                if (escala !== target && escala !== 'ROS' && escala !== 'SAAR') return;
            }

            // Parsear fecha: "2026-01-24 00:00:00" -> "2026-01-24"
            const fechaRaw = cols[1]?.split(' ')[0];
            if (!fechaRaw) return;

            // Parsear hora: "09:35:00" -> "09:35"
            const horaRaw = cols[7]?.substring(0, 5) || '00:00';

            flights.push({
                id: Date.now() + idx,
                fecha: fechaRaw,
                aerolinea: cols[4] || 'DESCONOCIDA',
                n_vuelo: cols[6] || '-',
                ruta: cols[5] || 'N/A',
                hora_salida: horaRaw,
                servicio_calculado: calculateService(cols[7] || '00:00:00'),
                pax_economy: 160, // Default para Rosario
                pax_business: 8,
                pax_crew: 4,
                servicios_adicionales: []
            });
        });

        return flights;
    } catch (error) {
        console.error('Error cargando vuelos:', error);
        return [];
    }
};

// Cargar recetas desde CSV de recetas
export const loadRecipesFromCSV = async (): Promise<Recipe[]> => {
    try {
        const allRecipes: Recipe[] = [];
        let recipeId = 1;

        // Cargar Economy
        const economyResponse = await fetch(CSV_PATHS.economy);
        if (economyResponse.ok) {
            const text = await economyResponse.text();
            const rows = parseCSV(text);
            rows.slice(1).forEach((cols) => {
                if (cols.length < 10) return;
                allRecipes.push({
                    id: recipeId++,
                    aerolinea: cols[0],
                    iata: cols[1],
                    clase: mapClase(cols[2]),
                    servicio: mapServicio(cols[3]),
                    ciclo: parseInt(cols[4]) || 1,
                    categoria: cols[5],
                    opcion: cols[6],
                    item: cols[7],
                    cantidad: parseFloat(cols[8]) || 1,
                    unidad: cols[9]
                });
            });
        }

        // Cargar Business
        const businessResponse = await fetch(CSV_PATHS.business);
        if (businessResponse.ok) {
            const text = await businessResponse.text();
            const rows = parseCSV(text);
            rows.slice(1).forEach((cols) => {
                if (cols.length < 10) return;
                allRecipes.push({
                    id: recipeId++,
                    aerolinea: cols[0],
                    iata: cols[1],
                    clase: mapClase(cols[2]),
                    servicio: mapServicio(cols[3]),
                    ciclo: parseInt(cols[4]) || 1,
                    categoria: cols[5],
                    opcion: cols[6],
                    item: cols[7],
                    cantidad: parseFloat(cols[8]) || 1,
                    unidad: cols[9]
                });
            });
        }

        // Cargar Crew - CSV tiene 11 columnas con PORCENTAJE_CARGA en índice 7
        const crewResponse = await fetch(CSV_PATHS.crew);
        if (crewResponse.ok) {
            const text = await crewResponse.text();
            const rows = parseCSV(text);
            rows.slice(1).forEach((cols) => {
                if (cols.length < 11) return; // Crew tiene 11 columnas
                allRecipes.push({
                    id: recipeId++,
                    aerolinea: cols[0],
                    iata: cols[1],
                    clase: mapClase(cols[2]),
                    servicio: mapServicio(cols[3]),
                    ciclo: parseInt(cols[4]) || 1,
                    categoria: cols[5],
                    opcion: cols[6],
                    item: cols[8],           // Índice 8 (después de PORCENTAJE_CARGA)
                    cantidad: parseFloat(cols[9]) || 1,  // Índice 9
                    unidad: cols[10],        // Índice 10
                    porcentaje_carga: parseFloat(cols[7]) || 0.5 // Lee del CSV
                });
            });
        }

        console.log(`✅ Cargadas ${allRecipes.length} recetas desde CSV`);
        return allRecipes;
    } catch (error) {
        console.error('Error cargando recetas:', error);
        return [];
    }
};

// Cargar sub-recetas desde CSVs
export const loadSubRecipesFromCSV = async (): Promise<SubRecipe[]> => {
    try {
        const allSubRecipes: SubRecipe[] = [];
        let idCounter = 1;

        const processFile = async (url: string) => {
            const response = await fetch(url);
            if (!response.ok) return;
            const text = await response.text();
            const rows = parseCSV(text);

            // Header expected: AEROLINEA,IATA,CLASE,SERVICIO,CICLO,CATEGORIA,OPCION,ITEM,CANT_BRUTA,MERMA,CANT_NETA,UNIDAD
            rows.slice(1).forEach(cols => {
                if (cols.length < 12) return;
                allSubRecipes.push({
                    id: idCounter++,
                    aerolinea: cols[0],
                    iata: cols[1],
                    clase: mapClase(cols[2]),
                    servicio: mapServicio(cols[3]),
                    ciclo: parseInt(cols[4]) || 1,
                    categoria: cols[5],
                    opcion: cols[6],
                    item: cols[7],
                    cant_bruta: parseFloat(cols[8]) || 0,
                    merma: parseFloat(cols[9]) || 1,
                    cant_neta: parseFloat(cols[10]) || 0,
                    unidad: cols[11]
                });
            });
        };

        await Promise.all([
            processFile(CSV_PATHS.subRecetasEconomyBusiness),
            processFile(CSV_PATHS.subRecetasCrewDesayuno),
            processFile(CSV_PATHS.subRecetasCrewSnack),
            processFile(CSV_PATHS.subRecetasCrewAlmuerzoCena)
        ]);

        console.log(`✅ Cargadas ${allSubRecipes.length} sub-recetas desde CSV`);
        return allSubRecipes;
    } catch (error) {
        console.error('Error cargando sub-recetas:', error);
        return [];
    }
};


// Extraer items únicos de sub-recetas
export const extractItemsFromSubRecipes = (subRecipes: SubRecipe[]): Item[] => {
    const itemMap = new Map<string, Item>();
    let idCounter = 1;

    subRecipes.forEach(sr => {
        const key = sr.item; // Assumes normalized uppercase in subRecipes
        if (!itemMap.has(key)) {
            itemMap.set(key, {
                id: idCounter++,
                nombre: key,
                unidad: sr.unidad, // Tomamos la unidad de la primera ocurrencia
                sector: Sector.REVISAR, // Default
                activo: true
            });
        }
    });

    const items = Array.from(itemMap.values());
    console.log(`🧂 Extraídos ${items.length} ingredientes únicos de sub-recetas`);
    return items;
};

// Generar calendario de ciclos (rotativo 1-6)
export const generateCalendarCycles = (): CalendarCycle[] => {
    const cycles: CalendarCycle[] = [];
    const startDate = new Date('2026-01-01');

    // Todo el año 2026
    for (let i = 0; i < 365; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        const fecha = date.toISOString().split('T')[0];

        // Ciclo rotativo 1-6
        const ciclo = (i % 6) + 1;

        cycles.push({
            id: i + 1,
            fecha,
            aerolinea: 'COPA',
            ciclo_economy: ciclo,
            ciclo_business: ciclo,
            ciclo_crew: ciclo
        });
    }

    return cycles;
};

// Cargar personal y asignaciones desde CSV
export const loadStaffFromCSV = async (): Promise<{ staffList: Staff[], assignments: StaffAssignment[] }> => {
    try {
        const response = await fetch(CSV_PATHS.personal);
        if (!response.ok) throw new Error('No se pudo cargar BD_PERSONAL_NORMALIZADA.csv.txt');

        const text = await response.text();
        const rows = parseCSV(text);

        const staffMap = new Map<string, Staff>();
        const assignments: StaffAssignment[] = [];
        let staffIdCounter = 1;

        // Saltear header (FECHA,NOMBRE,ROL,HORA_IN,HORA_OUT,FRANCO)
        rows.slice(1).forEach((cols) => {
            if (cols.length < 6) return;

            const fecha = cols[0]?.trim();
            const nombre = cols[1]?.trim().toUpperCase();
            const rol = cols[2]?.trim();
            const horaIn = cols[3]?.trim();
            const horaOut = cols[4]?.trim();
            const franco = cols[5]?.trim() === '1';
            const tipoAusencia = cols[6]?.trim() || undefined; // índice 6
            const comentario = cols[7]?.trim() || undefined;   // índice 7

            if (!nombre) return;

            // Crear staff si no existe
            if (!staffMap.has(nombre)) {
                staffMap.set(nombre, {
                    id: staffIdCounter++,
                    nombre,
                    rol
                });
            }

            const staff = staffMap.get(nombre)!;

            // Crear asignación
            assignments.push({
                id: `${staff.id}_${fecha}`,
                staffId: staff.id,
                fecha,
                turno_raw: franco ? 'F' : `${horaIn} - ${horaOut}`,
                es_franco: franco,
                tipo_ausencia: tipoAusencia as any, // Cast a tipo específico
                comentario: comentario
            });
        });

        const staffList = Array.from(staffMap.values());
        console.log(`✅ Cargados ${staffList.length} empleados y ${assignments.length} asignaciones desde CSV`);
        return { staffList, assignments };
    } catch (error) {
        console.error('Error cargando personal:', error);
        return { staffList: [], assignments: [] };
    }
};

// Función principal para cargar todos los datos
export const loadAllData = async (station: string = 'ROSARIO') => {
    console.log('🔄 Cargando datos desde archivos CSV...');

    const [flights, recipes, staffData, subRecipes] = await Promise.all([
        loadFlightsFromCSV(station),
        loadRecipesFromCSV(),
        loadStaffFromCSV(),
        loadSubRecipesFromCSV()
    ]);

    const itemsFromSubRecipes = extractItemsFromSubRecipes(subRecipes);

    const calendar = generateCalendarCycles();

    console.log(`📊 Datos cargados: ${flights.length} vuelos, ${recipes.length} recetas, ${subRecipes.length} sub-recetas, ${itemsFromSubRecipes.length} items generados, ${calendar.length} días de calendario, ${staffData.staffList.length} empleados`);

    return { flights, recipes, subRecipes, items: itemsFromSubRecipes, calendar, staffList: staffData.staffList, assignments: staffData.assignments };
};
