import { z } from 'zod';

export const FlightRowSchema = z.array(z.string()).refine((cols) => cols.length >= 8, {
    message: "Fila de vuelo inválida: Insuficientes columnas (mínimo 8 requeridas)",
});

// Validates specific fields after initial row length check
export const FlightDataSchema = z.object({
    dia: z.string().optional(),
    fecha: z.string().min(1, "Fecha es requerida"),
    escala: z.string().optional(),
    iata: z.string().optional(),
    aerolinea: z.string().min(1, "Aerolínea es requerida"),
    ruta: z.string().min(1, "Ruta es requerida"),
    n_vuelo: z.string().min(1, "Número de vuelo es requerido"),
    hora: z.string().regex(/^\d{1,2}:\d{2}(:\d{2})?$/, "Formato de hora inválido (HH:MM o HH:MM:SS)"),
});

export const StaffRowSchema = z.array(z.string()).refine((cols) => cols.length >= 3, {
    message: "Fila de personal inválida: Insuficientes columnas (mínimo 3 requeridas)",
});

export const StaffDataSchema = z.object({
    nombre: z.string().min(1, "Nombre es requerido"),
    rol: z.string().optional(),
    turno: z.string().optional(),
    franco: z.string().optional(),
});
