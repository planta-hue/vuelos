-- CreateTable
CREATE TABLE "Staff" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "legajo" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "rol" TEXT NOT NULL,
    "dni" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "StaffAssignment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "staffId" INTEGER NOT NULL,
    "fecha" TEXT NOT NULL,
    "turno_raw" TEXT,
    "es_franco" BOOLEAN NOT NULL DEFAULT false,
    "tipo_ausencia" TEXT,
    "comentario" TEXT,
    CONSTRAINT "StaffAssignment_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "Staff" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Flight" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "fecha" TEXT NOT NULL,
    "n_vuelo" TEXT NOT NULL,
    "aerolinea" TEXT NOT NULL,
    "matricula" TEXT,
    "ruta" TEXT NOT NULL,
    "std_time" TEXT,
    "std_estimated" TEXT,
    "pax_business" INTEGER NOT NULL DEFAULT 0,
    "pax_economy" INTEGER NOT NULL DEFAULT 0,
    "estado" TEXT NOT NULL DEFAULT 'PROGRAMADO'
);

-- CreateTable
CREATE TABLE "Item" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "codigo" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "unidad" TEXT,
    "categoria" TEXT
);

-- CreateIndex
CREATE UNIQUE INDEX "Staff_legajo_key" ON "Staff"("legajo");

-- CreateIndex
CREATE UNIQUE INDEX "Item_codigo_key" ON "Item"("codigo");
