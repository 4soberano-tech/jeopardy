"use strict";

const API_URL = 'http://localhost:3000/history/';

// Cargar el historial de partidas del usuario
async function loadHistory() {
    const token = localStorage.getItem('token');
    
    // Si no hay token, no puede ver el historial
    if (!token) {
        document.getElementById('history-subtitle').textContent = 'Debes iniciar sesión para ver tu historial.';
        document.getElementById('history-table-body').innerHTML = '<tr><td colspan="5" class="text-center">No hay sesión activa</td></tr>';
        return;
    }

    try {
        // Pedir las partidas al backend
        const response = await fetch(API_URL, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error('Error al cargar el historial');

        const games = await response.json();
        renderHistory(games);

    } catch (error) {
        console.error('Error cargando historial:', error);
        document.getElementById('history-table-body').innerHTML = '<tr><td colspan="5" class="text-center" style="color: red;">Error al cargar el historial</td></tr>';
    }
}

// Renderizar el historial en la tabla y calcular estadísticas
function renderHistory(games) {
    const tbody = document.getElementById('history-table-body');
    const statTotal = document.getElementById('stat-total');
    const statWins = document.getElementById('stat-wins');
    const statLosses = document.getElementById('stat-losses');
    const subtitle = document.getElementById('history-subtitle');

    // Si no hay partidas jugadas
    if (games.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">Aún no has jugado ninguna partida</td></tr>';
        subtitle.textContent = 'Sin partidas registradas';
        statTotal.textContent = 'Partidas · 0';
        statWins.textContent = 'Victorias · 0';
        statLosses.textContent = 'Derrotas · 0';
        return;
    }

    // Obtener el nombre del usuario logueado para saber si ganó o perdió
    const user = JSON.parse(localStorage.getItem('user'));
    const userName = user ? user.nombre : '';

    let wins = 0;
    let losses = 0;

    // Calcular victorias y derrotas
    games.forEach(game => {
        if (game.winnerName === userName) {
            wins++;
        } else {
            losses++;
        }
    });

    // Actualizar las estadísticas en pantalla
    subtitle.textContent = `Has jugado ${games.length} partidas`;
    statTotal.textContent = `Partidas · ${games.length}`;
    statWins.textContent = `Victorias · ${wins}`;
    statLosses.textContent = `Derrotas · ${losses}`;

    // Limpiar la tabla antes de llenarla
    tbody.innerHTML = '';

    // Crear las filas de la tabla con los datos reales
    games.forEach(game => {
        const tr = document.createElement('tr');
        
        // Determinar si el usuario ganó esta partida específica
        const userWon = game.winnerName === userName;
        const resultado = userWon ? 'Victoria' : 'Derrota';
        const resultadoClass = userWon ? 'text-success' : 'text-danger';

        // Buscar el puntaje del usuario en esta partida
        const userGame = game.players.find(p => p.name === userName);
        const score = userGame ? userGame.score : 0;

        tr.innerHTML = `
            <td>${game.gameName}</td>
            <td>${score} pts</td>
            <td class="${resultadoClass}"><strong>${resultado}</strong></td>
            <td>${game.answeredQuestions} de ${game.totalQuestions}</td>
            <td>${game.winnerName}</td>
        `;
        
        tbody.appendChild(tr);
    });
}

// Ejecutar la carga cuando la página esté lista
document.addEventListener('DOMContentLoaded', () => {
    loadHistory();
});