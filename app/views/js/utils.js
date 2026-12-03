"use strict";

const GAME_STATE_KEY = 'jeopardy_game_state';

// Inicializar el estado del juego
function initGameSession(gameName = "Partida clásica", numPlayers = 1, totalQuestions = 0) {
    const players = [];
    for (let i = 1; i <= numPlayers; i++) {
        players.push({ name: `Jugador ${i}`, score: 0 });
    }

    const defaultState = {
        gameName: gameName,
        players: players,
        currentPlayerIndex: 0,
        answeredQuestions: [],
        totalQuestions: totalQuestions,
        history: []
    };
    saveGameState(defaultState);
}

// Leer el estado actual del juego
function getGameState() {
    const data = sessionStorage.getItem(GAME_STATE_KEY);
    return data ? JSON.parse(data) : null;
}

// Guardar el estado del juego
function saveGameState(state) {
    sessionStorage.setItem(GAME_STATE_KEY, JSON.stringify(state));
}

// Actualizar el nombre de la partida
function updateGameName(newName) {
    const state = getGameState();
    if (state) {
        state.gameName = newName;
        saveGameState(state);
    }
}

// Renombrar un jugador
function renamePlayer(playerIndex, newName) {
    const state = getGameState();
    if (state && state.players[playerIndex]) {
        state.players[playerIndex].name = newName;
        saveGameState(state);
        updateScoreUI();
    }
}

// Actualizar la puntuación de un jugador
function updateScore(playerIndex, points) {
    const state = getGameState();
    if (state && state.players[playerIndex]) {
        state.players[playerIndex].score += points;
        saveGameState(state);
        updateScoreUI();
    }
}

// Cambiar al siguiente jugador (turnos)
function nextTurn() {
    const state = getGameState();
    if (state) {
        state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
        saveGameState(state);
        updateTurnUI();
    }
}

// Marcar una pregunta como respondida y guardar el detalle
function markQuestionAnswered(questionId, details = {}) {
    const state = getGameState();
    if (state && !state.answeredQuestions.includes(questionId)) {
        state.answeredQuestions.push(questionId);
        // Guardamos el detalle de la respuesta para mostrarlo en resultado.html
        state.history.push(details); 
        saveGameState(state);
    }
}

// Verificar si una pregunta ya fue respondida
function isQuestionAnswered(questionId) {
    const state = getGameState();
    return state ? state.answeredQuestions.includes(questionId) : false;
}

// Obtener el total de preguntas respondidas
function getAnsweredCount() {
    const state = getGameState();
    return state ? state.answeredQuestions.length : 0;
}

// Actualizar la interfaz de los puntajes
function updateScoreUI() {
    const state = getGameState();
    if (!state) return;

    // Actualizar el título del tablero con el nombre de la partida
    const tableroTitulo = document.getElementById('tablero-titulo');
    if (tableroTitulo) {
        tableroTitulo.textContent = state.gameName;
    }

    // Actualizar los puntajes de los jugadores
    const scoreContainers = document.querySelectorAll('.actions.mb-3 .surface');
    
    scoreContainers.forEach((container, index) => {
        if (state.players[index]) {
            container.textContent = `${state.players[index].name} · ${state.players[index].score} pts`;
            container.style.display = 'block';
        } else {
            container.style.display = 'none';
        }
    });
}

// Actualizar el texto de "Turno de Jugador X"
function updateTurnUI() {
    const state = getGameState();
    if (!state) return;

    const turnText = document.getElementById('turn-text');
    if (turnText) {
        const currentPlayer = state.players[state.currentPlayerIndex];
        turnText.textContent = `Turno de ${currentPlayer.name}`;
    }
}

// Actualizar el contador de preguntas respondidas
function updateQuestionCounter() {
    const state = getGameState();
    if (!state) return;

    const counterText = document.getElementById('question-counter');
    if (counterText) {
        const totalQuestions = state.totalQuestions || 0;
        const answered = state.answeredQuestions.length;
        counterText.textContent = `${answered} de ${totalQuestions} preguntas respondidas`;
    }
}

// Reiniciar la partida
function resetGameSession() {
    sessionStorage.removeItem(GAME_STATE_KEY);
    window.location.reload();
}

// Inicializar al cargar el archivo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        updateScoreUI();
        updateTurnUI();
        updateQuestionCounter();
    });
} else {
    updateScoreUI();
    updateTurnUI();
    updateQuestionCounter();
}