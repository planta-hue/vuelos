// localApiService.ts - Cliente para comunicarse con el servidor local
import { Flight, Recipe } from './types';
import { calculateService } from './constants';

const API_BASE = 'http://localhost:3002/api';

// Mapeo de día de semana
const getDayName = (dateStr: string): string => {
    const days = ['DOM', 'LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB'];
    const date = new Date(dateStr + 'T12:00:00');
    return days[date.getDay()];
};

// ============================================
// VUELOS
// ============================================

export const fetchFlights = async (): Promise<Flight[]> => {
    try {
        const response = await fetch(`${API_BASE}/flights`);
        const data = await response.json();

        if (!data.success) throw new Error(data.error);

        return data.flights.map((f: any, idx: number) => ({
            id: f.id || idx + 1,
            fecha: f.fecha,
            aerolinea: f.aerolinea || 'DESCONOCIDA',
            n_vuelo: f.n_vuelo || '-',
            ruta: f.ruta || 'N/A',
            hora_salida: f.hora || '00:00',
            servicio_calculado: calculateService(f.hora || '00:00'),
            pax_economy: 160,
            pax_business: 12,
            pax_crew: 6,
            servicios_adicionales: [],
            // Datos extra para guardar de vuelta
            _escala: f.escala,
            _iata: f.iata,
            _dia: f.dia
        }));
    } catch (error) {
        console.error('Error fetching flights:', error);
        return [];
    }
};

export const saveFlights = async (flights: Flight[]): Promise<{ success: boolean; backup?: string; error?: string }> => {
    try {
        // Transformar a formato CSV
        const csvFlights = flights.map(f => ({
            dia: (f as any)._dia || getDayName(f.fecha),
            fecha: f.fecha,
            escala: (f as any)._escala || 'ROSARIO',
            iata: (f as any)._iata || getIataFromAerolinea(f.aerolinea),
            aerolinea: f.aerolinea,
            ruta: f.ruta,
            n_vuelo: f.n_vuelo,
            hora: f.hora_salida
        }));

        const response = await fetch(`${API_BASE}/flights`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ flights: csvFlights })
        });

        const data = await response.json();
        return data;
    } catch (error: any) {
        console.error('Error saving flights:', error);
        return { success: false, error: error.message };
    }
};

// Mapeo de aerolínea a IATA
const getIataFromAerolinea = (aerolinea: string): string => {
    const map: Record<string, string> = {
        'COPA': 'CM',
        'AEROLINEAS ARGENTINAS': 'AR',
        'FLYBONDI': 'FO',
        'GOL': 'G3',
        'AVIANCA': 'AV',
        'AIR EUROPA': 'UX'
    };
    return map[aerolinea.toUpperCase()] || 'XX';
};

// ============================================
// PERSONAL
// ============================================

export const fetchStaff = async (): Promise<{ staffList: any[]; assignments: any[] }> => {
    try {
        const response = await fetch(`${API_BASE}/staff`);
        const data = await response.json();

        if (!data.success) throw new Error(data.error);

        return {
            staffList: data.staffList || [],
            assignments: data.assignments || []
        };
    } catch (error) {
        console.error('Error fetching staff:', error);
        return { staffList: [], assignments: [] };
    }
};

export const saveStaffData = async (assignments: any[], staffList: any[]): Promise<{ success: boolean; backup?: string; error?: string }> => {
    try {
        const response = await fetch(`${API_BASE}/staff`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ assignments, staffList })
        });

        const data = await response.json();
        return data;
    } catch (error: any) {
        console.error('Error saving staff:', error);
        return { success: false, error: error.message };
    }
};

// ============================================
// RECIPES
// ============================================

export const fetchRecipes = async (): Promise<any[]> => {
    try {
        const response = await fetch(`${API_BASE}/recipes`);
        const data = await response.json();
        if (data.success && data.recipes) {
            return data.recipes;
        }
        return [];
    } catch (error) {
        console.error('Error fetching recipes from server:', error);
        return [];
    }
};

export const saveRecipes = async (recipes: any[]): Promise<{ success: boolean; results?: any[]; error?: string }> => {

    try {
        const response = await fetch(`${API_BASE}/recipes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ recipes })
        });
        const data = await response.json();
        return data;
    } catch (error: any) {
        console.error('Error saving recipes:', error);
        return { success: false, error: error.message };
    }
};

export const fetchSubRecipes = async (): Promise<any[]> => {
    try {
        const response = await fetch(`${API_BASE}/subrecipes`);
        const data = await response.json();
        if (data.success && data.subRecipes) {
            return data.subRecipes;
        }
        return [];
    } catch (error) {
        console.error('Error fetching sub-recipes from server:', error);
        return [];
    }
};

export const saveSubRecipes = async (subRecipes: any[]): Promise<{ success: boolean; count?: number; error?: string }> => {
    try {
        const response = await fetch(`${API_BASE}/subrecipes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subRecipes })
        });
        const data = await response.json();
        return data;
    } catch (error: any) {
        console.error('Error saving sub-recipes:', error);
        return { success: false, error: error.message };
    }
};

// ============================================
// ITEMS & UPLOADS
// ============================================

export const fetchItems = async (): Promise<any[]> => {
    try {
        const response = await fetch(`${API_BASE}/items`);
        const data = await response.json();
        return data.success ? data.items : [];
    } catch (error) {
        console.error('Error fetching items:', error);
        return [];
    }
};

export const saveItems = async (items: any[]): Promise<{ success: boolean; error?: string }> => {
    try {
        const response = await fetch(`${API_BASE}/items`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items })
        });
        const data = await response.json();
        return data;
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

export const uploadImage = async (file: File): Promise<{ success: boolean; url?: string; error?: string }> => {
    try {
        const reader = new FileReader();
        return new Promise((resolve) => {
            reader.onload = async () => {
                try {
                    const base64 = reader.result as string;
                    const response = await fetch(`${API_BASE}/upload`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ image: base64, name: file.name })
                    });
                    const data = await response.json();
                    resolve(data);
                } catch (e: any) {
                    resolve({ success: false, error: e.message });
                }
            };
            reader.onerror = () => resolve({ success: false, error: 'Error reading file' });
            reader.readAsDataURL(file);
        });
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

// ============================================
// BACKUPS
// ============================================

export interface BackupInfo {
    filename: string;
    size: number;
    created: string;
}

export const fetchBackups = async (): Promise<BackupInfo[]> => {
    try {
        const response = await fetch(`${API_BASE}/backups`);
        const data = await response.json();
        return data.success ? data.backups : [];
    } catch (error) {
        console.error('Error fetching backups:', error);
        return [];
    }
};

export const restoreBackup = async (filename: string): Promise<{ success: boolean; restored?: string; error?: string }> => {
    try {
        const response = await fetch(`${API_BASE}/restore`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename })
        });
        return await response.json();
    } catch (error: any) {
        console.error('Error restoring backup:', error);
        return { success: false, error: error.message };
    }
};

// ============================================
// AUTO-SAVE (cada X minutos)
// ============================================

let autoSaveTimer: NodeJS.Timeout | null = null;

export const startAutoSave = (getFlights: () => Flight[], intervalMinutes: number = 5) => {
    if (autoSaveTimer) {
        clearInterval(autoSaveTimer);
    }

    autoSaveTimer = setInterval(async () => {
        const flights = getFlights();
        if (flights.length > 0) {
            console.log('⏰ Auto-guardando...');
            const result = await saveFlights(flights);
            if (result.success) {
                console.log(`✅ Auto-guardado completado. Backup: ${result.backup}`);
            } else {
                console.error('❌ Error en auto-guardado:', result.error);
            }
        }
    }, intervalMinutes * 60 * 1000);

    console.log(`🔄 Auto-guardado activado cada ${intervalMinutes} minutos`);
};

export const stopAutoSave = () => {
    if (autoSaveTimer) {
        clearInterval(autoSaveTimer);
        autoSaveTimer = null;
        console.log('⏹️ Auto-guardado desactivado');
    }
};

// ============================================
// VERIFICAR SERVIDOR
// ============================================

export const checkServerStatus = async (): Promise<boolean> => {
    try {
        const response = await fetch(`${API_BASE}/flights`, { method: 'HEAD' });
        return response.ok;
    } catch {
        return false;
    }
};
