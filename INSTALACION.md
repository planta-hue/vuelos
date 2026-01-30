# Guía de Instalación y Traslado - SkyCater Manager Pro

Para instalar o mover esta aplicación a una nueva computadora, sigue estos pasos sencillos:

## 1. Requisitos Previos
La nueva computadora debe tener instalado **Node.js**.
1.  Descarga Node.js (versión LTS recomendada) desde: [https://nodejs.org/](https://nodejs.org/)
2.  Instálalo con todas las opciones por defecto (Next, Next, Install).

## 2. Copiar Archivos
Copia **toda la carpeta del proyecto** (`skycater-manager-pro`) a la nueva computadora.
*   Puedes usar un Pendrive, Google Drive, o red local.
*   Ubicación recomendada: `C:\SkyCater` o en el Escritorio.

## 3. Instalación de Dependencias
Una vez copiada la carpeta en la nueva PC:
1.  Abre la carpeta del proyecto.
2.  Haz clic derecho en un espacio vacío y selecciona "Abrir en Terminal" (o abre CMD y navega a la carpeta).
3.  Escribe el siguiente comando y presiona Enter:
    ```bash
    npm install
    ```
    *Esto descargará las librerías necesarias. Solo se hace la primera vez.*

## 4. Iniciar el Sistema
Para usar la4.  **Iniciar**: Simplemente dale doble click al archivo **`REINICIAR_SISTEMA.bat`**.

## 5. Acceso Directo (Opcional)
Si quieres tener un icono en el escritorio:
1.  Haz doble clic en el archivo **`CREAR_ACCESO_DIRECTO.bat`**.
2.  ¡Listo! Aparecerá un icono "SkyCater Manager" en tu escritorio para abrir la app fácilmente.

> **Nota**: Si tienes problemas, asegúrate de que no haya otra cosa usando los puertos 3002 o 5173, y que Node.js se haya instalado correctamente.
