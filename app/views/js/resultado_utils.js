"use strict";

// Leer el ID de la URL
const urlParams = new URLSearchParams(window.location.search);
const gameId = urlParams.get('id');

function renderGameDetails(game) {
    const summary = document.getElementById('results-summary');
    const playersContainer = document.getElementById('results-players');
    const historyBody = document.getElementById('results-history-body');

    // Resumen superior
    const aciertos = game.history.filter(h => h.correct).length;
    const errores = game.history.filter(h => !h.correct).length;
    summary.textContent = `${game.gameName} · ${aciertos} aciertos · ${errores} errores`;

    // Podium de jugadores
    const sorted = [...game.players].sort((a, b) => b.score - a.score);
    const maxScore = sorted[0].score;

    playersContainer.innerHTML = '';
    sorted.forEach(player => {
        const esGanador = player.score === maxScore && maxScore > 0;
        const etiqueta = esGanador ? 'Victoria' : 'Derrota';
        const color = esGanador ? '#4caf50' : '#ff6b6b';

        const card = document.createElement('div');
        card.className = 'surface my-3';
        card.style.padding = '1rem';
        card.innerHTML = `
            <h2>${player.name}</h2>
            <p>${player.score} puntos · <span style="color:${color}; font-weight:bold;">${etiqueta}</span></p>
        `;
        playersContainer.appendChild(card);
    });

    // Tabla de respuestas
    if (!game.history || game.history.length === 0) {
        historyBody.innerHTML = '<tr><td colspan="4" class="text-center">No hay respuestas registradas.</td></tr>';
        return;
    }

    historyBody.innerHTML = '';
    game.history.forEach(item => {
        const tr = document.createElement('tr');
        const resultadoTexto = item.correct
            ? 'Correcta'
            : `Incorrecta · ${item.correctAnswer}`;
        const resultadoColor = item.correct ? '#4caf50' : '#ff6b6b';

        tr.innerHTML = `
            <td>${item.questionText}</td>
            <td>${item.difficulty}</td>
            <td class="text-warning"><strong>${item.points} pts</strong></td> 
            <td>${item.userAnswer}</td>
            <td style="color:${resultadoColor};">${resultadoTexto}</td>
        `;
        historyBody.appendChild(tr);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    loadGameDetails();
});

async function loadGameDetails() {
    const summary = document.getElementById('results-summary');
    const playersContainer = document.getElementById('results-players');
    const historyBody = document.getElementById('results-history-body');

    // Si no hay ID en la URL
    if (!gameId) {
        summary.textContent = 'No se especificó una partida.';
        playersContainer.innerHTML = '<p class="muted">Vuelve al historial.</p>';
        historyBody.innerHTML = '<tr><td colspan="4" class="text-center">Sin datos.</td></tr>';
        return;
    }

    const token = localStorage.getItem('token');

    try {
        const response = await fetch(`http://localhost:3000/history/${gameId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) throw new Error('No se pudo cargar la partida');

        const game = await response.json();
        renderGameDetails(game);

    } catch (error) {
        console.error('Error:', error);
        summary.textContent = 'Error al cargar los detalles.';
    }
}