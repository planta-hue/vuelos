
export enum Sector {
  CALIENTE = "COCINA_CALIENTE",
  FRIA = "COCINA_FRIA",
  ARMADO = "ARMADO",
  REVISAR = "REVISAR"
}

export enum ServiceType {
  DESAYUNO = "DESAYUNO",
  ALMUERZO = "ALMUERZO",
  SNACK = "SNACK",
  CENA = "CENA",
  MERIENDA = "MERIENDA"
}

export enum ClassType {
  ECONOMY = "ECONOMY",
  BUSINESS = "BUSINESS",
  CREW = "CREW"
}

// Tipos de comidas especiales
export interface SpecialMeals {
  vegetariano: number;
  celiaco: number;
  kosher: number;
  halal: number;
  diabetico: number;
}

export interface Flight {
  id: number;
  fecha: string;
  aerolinea: string;
  n_vuelo: string;
  ruta: string;
  hora_salida: string;
  servicio_calculado: ServiceType;
  servicios_adicionales?: ServiceType[]; // Para vuelos que cargan IDA+VUELTA
  pax_economy: number;
  pax_business: number;
  pax_crew: number;
  // Especiales por clase
  especiales_economy?: SpecialMeals;
  especiales_business?: SpecialMeals;
}

export interface Recipe {
  id: number;
  aerolinea: string;
  iata: string;
  clase: ClassType;
  servicio: ServiceType;
  ciclo: number;
  categoria: string;   // PLATO_PRINCIPAL, TRAY_SETUP, ENTRADA, POSTRE, PANADERIA
  opcion: string;      // 1, 2, 3, COMUN, ENSALADA, SOPA
  item: string;
  cantidad: number;
  unidad: string;
  porcentaje_carga?: number; // Solo para Crew
  activo?: boolean; // Soft delete
  imagen?: string; // URL de foto de armado
}

export interface SubRecipe {
  id: number;
  aerolinea: string;
  iata: string;
  clase: ClassType;
  servicio: ServiceType;
  ciclo: number;
  categoria: string;
  opcion: string;
  item: string;
  cant_bruta: number;
  merma: number;
  cant_neta: number;
  unidad: string;
}

export interface Item {
  id: string | number;
  nombre: string;
  unidad: string;
  sector: Sector;
  activo: boolean;
}

export interface CalendarCycle {
  id: number;
  fecha: string;
  aerolinea: string;
  ciclo_economy: number;
  ciclo_business: number;
  ciclo_crew: number;
}

export interface ProductionItem {
  ingrediente: string;
  total: number;
  unidad: string;
  sector: Sector;
}

// Preferencia de Turno
export enum ShiftPreference {
  NIGHT_ONLY = "NIGHT_ONLY", // Franquero nocturno fijo
  DAY_ONLY = "DAY_ONLY",     // Solo mañana
  FLEX = "FLEX"              // Rotativo
}

export interface Staff {
  id: number;
  nombre: string;
  rol: string;
  legajo?: string;
  dni?: string;
  // Nuevos atributos para el Motor de Horarios
  shift_preference?: ShiftPreference;
  is_franquero?: boolean;
  can_cover_supervision?: boolean; // Puede cubrir a Emanuel
}

// Clasificación del Día según Carga
export enum DayClassification {
  LIVIANO = "LIVIANO", // <= 2 vuelos
  MEDIO = "MEDIO",     // 3-4 vuelos
  PICO = "PICO"        // >= 5 vuelos
}

// Recomendación del Motor
export interface DailyRecommendation {
  date: string;
  classification: DayClassification;
  productionLoad: number; // Cantidad de vuelos del D+1
  recommendedStaff: {
    day: number;
    night: number;
  };
  realStaff?: {
    day: number;
    night: number;
  };
  flags: string[]; // "UNDERSTAFFED_NIGHT", "PICO_DAY", etc.
  required_supervision_block?: boolean; // Si falta Emanuel, ¿necesita bloque de Gastón?
}

export interface StaffAssignment {
  id: string; // idPersona_fecha
  staffId: number;
  fecha: string;
  turno_raw: string;
  es_franco: boolean;
  tipo_ausencia?: 'FRANCO' | 'VACACIONES' | 'LICENCIA' | 'SUSPENSION' | 'ENFERMEDAD' | null;
  comentario?: string; // Notas opcionales (ej: "Cubre a Juan")
  is_suggested?: boolean; // Propuesto por el motor
}
