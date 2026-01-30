-- CreateTable
CREATE TABLE "Recipe" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "aerolinea" TEXT NOT NULL,
    "iata" TEXT,
    "clase" TEXT NOT NULL,
    "servicio" TEXT NOT NULL,
    "ciclo" INTEGER NOT NULL DEFAULT 1,
    "categoria" TEXT,
    "opcion" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "cantidad" REAL NOT NULL DEFAULT 1,
    "unidad" TEXT,
    "porcentaje_carga" REAL,
    "imagen" TEXT,
    "activa" BOOLEAN NOT NULL DEFAULT true
);
