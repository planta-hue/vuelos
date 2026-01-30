// src/services/db.ts - Prisma Database Service
import { PrismaClient } from '@prisma/client';

// Single instance of Prisma Client (following best practices)
const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

// ============================================
// STAFF SERVICE
// ============================================

export async function getStaffWithAssignments() {
    const staff = await prisma.staff.findMany({
        where: { activo: true },
        include: { assignments: true }
    });

    return {
        staffList: staff.map(s => ({
            id: s.id,
            nombre: s.nombre,
            rol: s.rol,
            legajo: s.legajo,
            dni: s.dni || ''
        })),
        assignments: staff.flatMap(s => s.assignments.map(a => ({
            id: `${a.staffId}_${a.fecha}`,
            staffId: a.staffId,
            fecha: a.fecha,
            turno_raw: a.turno_raw || '',
            es_franco: a.es_franco,
            tipo_ausencia: a.tipo_ausencia,
            comentario: a.comentario
        })))
    };
}

export async function saveStaffAssignments(
    staffList: { id: number; nombre: string; rol: string; legajo?: string; dni?: string }[],
    assignments: { staffId: number; fecha: string; turno_raw: string; es_franco: boolean; tipo_ausencia?: string; comentario?: string }[]
) {
    // Upsert Staff
    for (const staff of staffList) {
        await prisma.staff.upsert({
            where: { id: staff.id },
            update: { nombre: staff.nombre, rol: staff.rol },
            create: {
                legajo: staff.legajo || `L${Date.now()}`,
                nombre: staff.nombre,
                rol: staff.rol,
                activo: true
            }
        });
    }

    // Delete old assignments and recreate (simpler for bulk updates)
    // Note: In production, you'd want more granular updates
    const staffIds = staffList.map(s => s.id);
    await prisma.staffAssignment.deleteMany({
        where: { staffId: { in: staffIds } }
    });

    // Create all assignments
    await prisma.staffAssignment.createMany({
        data: assignments.map(a => ({
            staffId: a.staffId,
            fecha: a.fecha,
            turno_raw: a.turno_raw,
            es_franco: a.es_franco,
            tipo_ausencia: a.tipo_ausencia || null,
            comentario: a.comentario || null
        }))
    });

    return { success: true, count: assignments.length };
}

// ============================================
// FLIGHTS SERVICE
// ============================================

export async function getFlights() {
    const flights = await prisma.flight.findMany({
        orderBy: { fecha: 'asc' }
    });

    return flights.map(f => ({
        id: f.id,
        dia: '', // Can be derived from fecha if needed
        fecha: f.fecha,
        escala: 'ROSARIO',
        iata: '',
        aerolinea: f.aerolinea,
        ruta: f.ruta,
        n_vuelo: f.n_vuelo,
        hora: f.std_time || ''
    }));
}

export async function saveFlights(
    flights: { fecha: string; n_vuelo: string; aerolinea: string; ruta: string; hora?: string; matricula?: string }[]
) {
    // Clear and recreate (simple approach for now)
    await prisma.flight.deleteMany();

    await prisma.flight.createMany({
        data: flights.map(f => ({
            fecha: f.fecha,
            n_vuelo: f.n_vuelo,
            aerolinea: f.aerolinea,
            ruta: f.ruta,
            std_time: f.hora || null,
            matricula: f.matricula || null,
            estado: 'PROGRAMADO'
        }))
    });

    return { success: true, count: flights.length };
}

// ============================================
// ITEMS SERVICE
// ============================================

export async function getItems() {
    const items = await prisma.item.findMany();

    return items.map(i => ({
        id: i.id,
        nombre: i.descripcion,
        unidad: i.unidad || 'U',
        sector: i.categoria || 'REVISAR',
        activo: true
    }));
}

export async function saveItems(
    items: { id?: number; codigo?: string; nombre: string; unidad?: string; sector?: string; activo?: boolean }[]
) {
    for (const item of items) {
        const codigo = item.codigo || `ITEM_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        await prisma.item.upsert({
            where: { codigo },
            update: {
                descripcion: item.nombre,
                unidad: item.unidad,
                categoria: item.sector
            },
            create: {
                codigo,
                descripcion: item.nombre,
                unidad: item.unidad,
                categoria: item.sector
            }
        });
    }
    return { success: true, count: items.length };
}
