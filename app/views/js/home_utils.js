"use strict";

const API_URL = 'http://localhost:3000/game/';

// Cargar las primeras 3 categorías de la base de datos para la vista previa
async function loadBoardPreview() {
    const container = document.getElementById('board-preview');
    if (!container) return;

    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('Error al cargar');

        const boardData = await response.json();

        // Tomar solo las primeras 3 categorías
        const previewCategories = boardData.slice(0, 3);

        container.innerHTML = '';

        // Renderizar nombres de categorías
        previewCategories.forEach(categoria => {
            const div = document.createElement('div');
            div.textContent = categoria.nombre;
            container.appendChild(div);
        });

        // Renderizar los valores de puntos (100, 200, 300, 400, 500)
        // 3 categorías × 5 niveles = 15 celdas
        const puntosPosibles = [100, 200, 300, 400, 500];
        puntosPosibles.forEach(puntos => {
            for (let i = 0; i < previewCategories.length; i++) {
                const span = document.createElement('span');
                span.textContent = puntos;
                container.appendChild(span);
            }
        });

    } catch (error) {
        console.error('Error cargando vista previa:', error);
        container.innerHTML = '<p class="text-center" style="color: red; grid-column: 1 / -1;">No se pudieron cargar las categorías</p>';
    }
}

// Ejecutar al cargar la página
document.addEventListener('DOMContentLoaded', () => {
    loadBoardPreview();
});

// Ejecutar al cargar
document.addEventListener('DOMContentLoaded', () => {
    loadBoardPreview();
    updateNavMenu();
});