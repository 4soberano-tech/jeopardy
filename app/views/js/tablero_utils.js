"use strict";

let currentBoardData = [];
let currentQuestionId = null;
let currentPoints = 0;
let selectedCategories = [];
let currentQuestionText = '';
let currentQuestionDifficulty = '';
let timerInterval = null;
let timeLeft = 20; // Segundos del timer
const TIME_LIMIT = 20;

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

        const response = await fetch(`${API_URL}game/`, { headers });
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
                    // CAMBIO: Ya no pasamos pregunta.respuesta como 5to parámetro
                    tileElement.onclick = () => openQuestionModal(pregunta.id, categoria.nombre, pregunta.puntos, pregunta.texto, pregunta.dificultad);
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
window.openQuestionModal = function(id, category, points, text, difficulty) {
    currentQuestionId = id;
    currentPoints = points;
    currentQuestionText = text;
    currentQuestionDifficulty = difficulty 

    document.getElementById('modalCategory').textContent = category.toUpperCase();
    document.getElementById('modalPoints').textContent = `${points} PUNTOS`;
    document.getElementById('modalQuestionText').textContent = text;
    
    // Limpiar input y errores anteriores
    document.getElementById('userAnswerInput').value = '';
    document.getElementById('inputError').style.display = 'none';
    document.getElementById('userAnswerInput').focus(); // Pone el cursor ahí automáticamente

    // Mostrar fase de input, ocultar resultado
    document.getElementById('phaseInput').style.display = 'block';
    document.getElementById('phaseResult').style.display = 'none';
    document.getElementById('questionModal').style.display = 'flex';

    startTimer();
};

// Iniciar el timer regresivo
function startTimer() {
    timeLeft = TIME_LIMIT;
    updateTimerDisplay();
    
    // Limpiar cualquier timer anterior
    if (timerInterval) clearInterval(timerInterval);
    
    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();
        
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            // Tiempo agotado: enviar respuesta vacía (se marcará como incorrecta)
            document.getElementById('userAnswerInput').value = '';
            submitAnswer(true);
        }
    }, 1000);
}

// Actualizar la visualización del timer
function updateTimerDisplay() {
    const display = document.getElementById('timerDisplay');
    const bar = document.getElementById('timerBar');
    
    display.textContent = timeLeft;
    
    // Cambiar color según el tiempo restante
    if (timeLeft > 10) {
        display.style.color = '#4caf50';
        bar.className = 'progress-bar bg-success';
    } else if (timeLeft > 5) {
        display.style.color = '#ffc107';
        bar.className = 'progress-bar bg-warning';
    } else {
        display.style.color = '#ff6b6b';
        bar.className = 'progress-bar bg-danger';
    }
    
    // Actualizar la barra de progreso
    const percentage = (timeLeft / TIME_LIMIT) * 100;
    bar.style.width = `${percentage}%`;
}

// Detener el timer (cuando se envía la respuesta)
function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

// Cerrar el Modal
window.closeQuestionModal = function() {
    document.getElementById('questionModal').style.display = 'none';
    currentQuestionId = null;
};

// Enviar la respuesta al backend
window.submitAnswer = async function(forced = false) {
    // Case-insensitive: todo a minúsculas antes de enviar, como pide Valentina.
    // El backend también normaliza (minúsculas + sin acentos), esto es doble seguro.
    const userAnswer = document.getElementById('userAnswerInput').value.trim().toLowerCase();
    
    // Si no es forzado, validar que no esté vacío
    if (!forced && !userAnswer) {
        document.getElementById('inputError').style.display = 'block';
        return;
    }

    stopTimer();

    // Si es forzado (tiempo agotado), ocultar el error por si acaso
    document.getElementById('inputError').style.display = 'none';

    const token = localStorage.getItem('token');

    try {
        const response = await fetch(`${API_URL}game/question/${currentQuestionId}/answer`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ answer: userAnswer })
        });

        if (!response.ok) throw new Error('Error al validar la respuesta');

        const result = await response.json();

        // Guardar el detalle de la respuesta en el historial del estado
        const state = getGameState();
        const currentPlayer = state.players[state.currentPlayerIndex];
        
        // Detectar si el tiempo se agotó
        const timeExpired = forced && !userAnswer;
        
        markQuestionAnswered(currentQuestionId, {
            questionText: currentQuestionText,
            category: document.getElementById('modalCategory').textContent,
            difficulty: currentQuestionDifficulty,
            points: currentPoints,
            playerName: currentPlayer.name,
            userAnswer: timeExpired ? '(Sin respuesta - tiempo agotado)' : userAnswer,
            correct: result.correct,
            correctAnswer: result.correctAnswer
        });

        showResult(result.correct, result.correctAnswer, timeExpired);

    } catch (error) {
        console.error(error);
        alert('Hubo un error de conexión.');
    }
};

// Mostrar el resultado
function showResult(isCorrect, correctAnswer, timeExpired = false) {
    const title = document.getElementById('resultTitle');
    const message = document.getElementById('resultMessage');

    if (isCorrect) {
        title.textContent = '¡CORRECTO!';
        title.style.color = '#4caf50';
        message.textContent = `¡Muy bien! Ganaste ${currentPoints} puntos.`;
        
        const state = getGameState();
        if (state) updateScore(state.currentPlayerIndex, currentPoints);
    } else if (timeExpired) {
        title.textContent = 'TIEMPO AGOTADO';
        title.style.color = '#ff6b6b';
        message.innerHTML = `No respondiste a tiempo.<br><strong style="color: #f6e28e; font-size: 1.5rem;">La respuesta era: ${correctAnswer}</strong>`;
    } else {
        title.textContent = 'INCORRECTO';
        title.style.color = '#ff6b6b';
        message.innerHTML = `La respuesta correcta era: <br><strong style="color: #f6e28e; font-size: 1.5rem;">${correctAnswer}</strong>`;
    }

    stopTimer();

    document.getElementById('phaseInput').style.display = 'none';
    document.getElementById('phaseResult').style.display = 'block';
}

// Cerrar modal y avanzar turno - NUEVA FUNCIÓN
window.closeAndNextTurn = function() {
    closeQuestionModal();
    nextTurn();
    updateTurnUI();
    updateQuestionCounter();
    loadAndRenderBoard();
};

// Manejar el botón "Ver tablero"
document.addEventListener('DOMContentLoaded', () => {
    loadCategoriesForLobby(); 

    // NUEVO: Permitir enviar con la tecla Enter
    const input = document.getElementById('userAnswerInput');
    if (input) {
        input.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                submitAnswer();
            }
        });
    }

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

    // Aparece la casilla para ingresar nombre inmediatamente
    selectJugadores.dispatchEvent(new Event('change'));

    if (btnVerTablero) {
        btnVerTablero.addEventListener('click', async () => {
            // Leer los datos del formulario
            const gameName = document.getElementById('partida').value || 'Partida clásica';
            const numPlayers = parseInt(selectJugadores.value) || 1;

            // Leer los nombres de los jugadores
            const playerNames = [];
            for (let i = 1; i <= numPlayers; i++) {
                const nameInput = document.getElementById(`player-name-${i}`);
                const name = nameInput ? nameInput.value.trim() : '';
                playerNames.push(name);
            }

            // Validar que los nombres no estén vacíos
            for (let i = 0; i < playerNames.length; i++) {
                if (!playerNames[i]) {
                    alert(`Por favor escribe el nombre del Jugador ${i + 1}.`);
                    return; // Detiene la función y no deja avanzar
                }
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
                const response = await fetch(`${API_URL}game/`, { headers });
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

        const response = await fetch(`${API_URL}game/`, { headers });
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

// Terminar partida guarda el resultado en el backend y muestra el podio
window.finishGame = async function() {
    const state = getGameState();
    if (!state) {
        alert('No hay una partida activa.');
        return;
    }

    if (!confirm('¿Seguro que quieres terminar la partida? Se guardará en tu historial.')) {
        return;
    }

    // Determinar el ganador (mayor puntaje)
    let winner = state.players[0];
    state.players.forEach(p => {
        if (p.score > winner.score) winner = p;
    });

    const token = localStorage.getItem('token');

    try {
        await fetch(`${API_URL}history/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                gameName: state.gameName,
                players: state.players,
                winnerName: winner.name,
                totalQuestions: state.totalQuestions,
                answeredQuestions: state.answeredQuestions.length,
                history: state.history
            })
        });

        // Mostrar el modal con el podio
        showResultsModal(state, winner);

    } catch (error) {
        console.error('Error al guardar la partida:', error);
        alert('Hubo un error al guardar la partida.');
    }
};

// Mostrar el modal de resultados con el podio ordenado
function showResultsModal(state, winner) {
    document.getElementById('resultsGameName').textContent = state.gameName;

    // Ordenar jugadores por puntaje (de mayor a menor)
    const sorted = [...state.players].sort((a, b) => b.score - a.score);
    const medals = ['🥇', '🥈', '🥉'];

    const podium = document.getElementById('resultsPodium');
    podium.innerHTML = '';

    sorted.forEach((player, index) => {
        const row = document.createElement('div');
        row.className = 'surface mb-2';
        row.style.textAlign = 'left';
        row.style.padding = '0.75rem 1rem';

        const medal = medals[index] || '';
        const winnerTag = player.name === winner.name ? ' <span style="color:#4caf50;">(Ganador)</span>' : '';

        row.innerHTML = `
            <strong style="font-size:1.2rem;">${medal} ${player.name}</strong>
            <span class="float-right text-warning">${player.score} pts</span>
            ${winnerTag}
        `;
        podium.appendChild(row);
    });

    document.getElementById('resultsModal').style.display = 'flex';
}