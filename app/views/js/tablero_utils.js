"use strict";

const API_URL = 'http://localhost:3000/game/';
let currentBoardData = [];
let currentQuestionId = null;
let currentPoints = 0;
let selectedCategories = [];

// Cargar y renderizar el tablero
async function loadAndRenderBoard() {
    // Si ya tenemos los datos en memoria, solo renderizamos para no hacer fetch de nuevo
    if (currentBoardData.length > 0) {
        renderBoard();
        return;
    }

    const theadRow = document.querySelector('.board thead tr');
    const tbody = document.querySelector('.board tbody');

    try {
        const token = localStorage.getItem('token');
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

        const response = await fetch(API_URL, { headers });
        if (!response.ok) throw new Error(`Error ${response.status}`);

        currentBoardData = await response.json();
        renderBoard();

    } catch (error) {
        console.error('Error cargando el tablero:', error);
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color: red;">Error al cargar el juego.</td></tr>`;
    }
}

// Función auxiliar solo para pintar el HTML (sin hacer fetch)
function renderBoard() {
    const theadRow = document.querySelector('.board thead tr');
    const tbody = document.querySelector('.board tbody');

    theadRow.innerHTML = '';
    tbody.innerHTML = '';

    // Filtrar solo las categorías seleccionadas
    const filteredBoard = currentBoardData.filter(cat => 
        selectedCategories.includes(cat.nombre)
    );

    // Renderizar encabezados (categorías filtradas)
    filteredBoard.forEach(categoria => {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = categoria.nombre;
        theadRow.appendChild(th);
    });

    // Renderizar filas (puntos)
    const puntosPosibles = [100, 200, 300, 400, 500];

    puntosPosibles.forEach(puntos => {
        const tr = document.createElement('tr');

        filteredBoard.forEach(categoria => {
            const td = document.createElement('td');
            const pregunta = categoria.questions.find(q => q.puntos === puntos);

            if (pregunta) {
                const yaRespondida = isQuestionAnswered(pregunta.id);
                const tileElement = document.createElement(yaRespondida ? 'span' : 'button');
                
                tileElement.className = 'btn tile';
                tileElement.textContent = puntos;

                if (!yaRespondida) {
                    tileElement.onclick = () => openQuestionModal(pregunta.id, categoria.nombre, pregunta.puntos, pregunta.texto, pregunta.respuesta);
                    tileElement.setAttribute('aria-label', `${categoria.nombre}, ${puntos} puntos`);
                } else {
                    tileElement.setAttribute('disabled', 'true');
                    tileElement.style.cursor = 'default';
                    tileElement.style.opacity = '0.3';
                }
                
                td.appendChild(tileElement);
            } else {
                td.innerHTML = '<span class="btn tile" style="opacity:0.3">N/A</span>';
            }
            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });
}

// Abrir el Modal
window.openQuestionModal = function(id, category, points, text, answer) {
    currentQuestionId = id;
    currentPoints = points;

    document.getElementById('modalCategory').textContent = category.toUpperCase();
    document.getElementById('modalPoints').textContent = `${points} PUNTOS`;
    document.getElementById('modalQuestionText').textContent = text;
    document.getElementById('modalCorrectAnswer').textContent = answer;

    document.getElementById('phaseQuestion').style.display = 'block';
    document.getElementById('phaseAnswer').style.display = 'none';

    document.getElementById('questionModal').style.display = 'flex';
};

// Cerrar el Modal
window.closeQuestionModal = function() {
    document.getElementById('questionModal').style.display = 'none';
    currentQuestionId = null;
};

// Revelar la respuesta
window.revealAnswer = function() {
    document.getElementById('phaseQuestion').style.display = 'none';
    document.getElementById('phaseAnswer').style.display = 'block';
};

// Manejar el resultado (con turnos)
window.handleAnswer = async function(isCorrect) {
    const token = localStorage.getItem('token');
    const state = getGameState();
    
    if (isCorrect && state) {
        // Sumar puntos al jugador actual
        updateScore(state.currentPlayerIndex, currentPoints);
    }

    // Marcar como respondida
    markQuestionAnswered(currentQuestionId);

    // Actualizar backend
    try {
        await fetch(`http://localhost:3000/game/question/${currentQuestionId}/reveal`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });
    } catch (error) {
        console.error("Error al actualizar el backend:", error);
    }

    // Cerrar modal
    closeQuestionModal();

    // Cambiar al siguiente jugador
    nextTurn();

    //Actualizar el texto 
    updateTurnUI();

    // Actualizar contador de preguntas
    updateQuestionCounter();

    // Recargar el tablero
    loadAndRenderBoard();
};

// Manejar el botón "Ver tablero"
document.addEventListener('DOMContentLoaded', () => {
    loadCategoriesForLobby(); 

    const btnVerTablero = document.getElementById('btn-ver-tablero');
    const btnReiniciar = document.getElementById('btn-reiniciar');
    const selectJugadores = document.getElementById('jugadores');
    const playerNamesContainer = document.getElementById('player-names-container');
    const playerNameInputs = document.getElementById('player-name-inputs');

    // Mostrar/ocultar inputs de nombres cuando cambia el número de jugadores
    selectJugadores.addEventListener('change', () => {
        const numPlayers = parseInt(selectJugadores.value);
        
        if (numPlayers > 0) {
            playerNamesContainer.style.display = 'block';
            playerNameInputs.innerHTML = '';
            
            for (let i = 1; i <= numPlayers; i++) {
                const inputGroup = document.createElement('div');
                inputGroup.className = 'form-group';
                inputGroup.innerHTML = `
                    <label for="player-name-${i}">Jugador ${i}</label>
                    <input class="form-control" id="player-name-${i}" type="text" placeholder="Jugador ${i}" value="Jugador ${i}">
                `;
                playerNameInputs.appendChild(inputGroup);
            }
        } else {
            playerNamesContainer.style.display = 'none';
        }
    });

    if (btnVerTablero) {
        btnVerTablero.addEventListener('click', async () => {
            // Leer los datos del formulario
            const gameName = document.getElementById('partida').value || 'Partida clásica';
            const numPlayers = parseInt(selectJugadores.value) || 1;

            // Leer los nombres de los jugadores
            const playerNames = [];
            for (let i = 1; i <= numPlayers; i++) {
                const nameInput = document.getElementById(`player-name-${i}`);
                playerNames.push(nameInput ? nameInput.value : `Jugador ${i}`);
            }

            // Leer las categorías seleccionadas
            selectedCategories = [];
            const checkboxes = document.querySelectorAll('fieldset input[type="checkbox"]:checked');
            checkboxes.forEach(cb => {
                selectedCategories.push(cb.value);
            });

            if (selectedCategories.length === 0) {
                alert('Por favor selecciona al menos una categoría.');
                return;
            }

            // Obtenemos los datos primero para calcular el total real
            try {
                const token = localStorage.getItem('token');
                const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
                const response = await fetch(API_URL, { headers });
                if (!response.ok) throw new Error(`Error ${response.status}`);
                
                currentBoardData = await response.json();

                let totalQuestions = 0;
                currentBoardData.forEach(categoria => {
                    if (selectedCategories.includes(categoria.nombre)) {
                        totalQuestions += categoria.questions.length;
                    }
                });

                // Inicializar el estado del juego
                initGameSession(gameName, numPlayers, totalQuestions);

                // Actualizar nombres de jugadores
                const state = getGameState();
                if (state) {
                    playerNames.forEach((name, index) => {
                        if (state.players[index]) {
                            state.players[index].name = name;
                        }
                    });
                    saveGameState(state);
                }

                // Actualizar la UI
                updateScoreUI();
                updateTurnUI();
                updateQuestionCounter();

                // Mostrar el tablero
                document.getElementById('partida-tablero').style.display = 'block';

                // Cargar las preguntas desde el backend (ahora solo renderiza porque ya tenemos los datos)
                loadAndRenderBoard();

                // Scroll suave hacia el tablero
                document.getElementById('partida-tablero').scrollIntoView({ behavior: 'smooth' });

            } catch (error) {
                console.error('Error al preparar la partida:', error);
                alert('Hubo un error al cargar las preguntas. Intenta de nuevo.');
            }
        });
    }

    // Botón Reiniciar Partida
    if (btnReiniciar) {
        btnReiniciar.addEventListener('click', () => {
            if (confirm('¿Estás seguro de que quieres reiniciar la partida? Se perderán todos los puntajes.')) {
                resetGameSession();
            }
        });
    }
});

// Función para cargar las categorías desde la base de datos y crear los checkboxes
async function loadCategoriesForLobby() {
    const container = document.getElementById('categories-container');
    if (!container) return;

    try {
        const token = localStorage.getItem('token');
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

        const response = await fetch('http://localhost:3000/game/', { headers });
        if (!response.ok) throw new Error('Error al cargar categorías');

        const boardData = await response.json();

        // Limpiar el contenedor por si acaso
        container.innerHTML = '';

        // Crear un checkbox por cada categoría que exista en la base de datos
        boardData.forEach(categoria => {
            const label = document.createElement('label');
            label.className = 'answer';
            
            label.innerHTML = `
                <input type="checkbox" checked value="${categoria.nombre}"> 
                ${categoria.nombre}
            `;
            
            container.appendChild(label);
        });

    } catch (error) {
        console.error('Error cargando categorías para el tablero:', error);
        container.innerHTML = '<p style="color: red;">Error al cargar las categorías.</p>';
    }
}