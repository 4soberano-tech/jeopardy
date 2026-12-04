"use strict";

// Función para hacer peticiones seguras (detecta si el token expiró)
async function fetchSeguro(url, opciones = {}) {
    // Agregar el token automáticamente
    opciones.headers = {
        ...opciones.headers,
        'Authorization': `Bearer ${localStorage.getItem('token')}`
    };

    const response = await fetch(url, opciones);

    // Si el servidor dice 401 (Token expirado o inválido)
    if (response.status === 401) {
        alert('Tu sesión ha expirado. Por favor, inicia sesión de nuevo.');
        localStorage.clear(); // Borra todo
        window.location.href = 'home.html'; // Te saca de admin
        throw new Error('Sesión expirada');
    }

    return response;
}

function traducirDificultad(valor) {
    const traducciones = {
        'facil': 'Fácil',
        'media': 'Media',
        'dificil': 'Difícil',
        'experta': 'Experta'
    };
    return traducciones[valor] || valor;
}

// Verificar que sea admin al cargar
document.addEventListener('DOMContentLoaded', () => {
    const userRaw = localStorage.getItem('user');
    const token = localStorage.getItem('token');

    if (!token || !userRaw || userRaw === 'undefined') {
        alert('Debes iniciar sesión para acceder al panel de administración.');
        window.location.href = 'home.html';
        return;
    }

    let user;
    try {
        user = JSON.parse(userRaw);
    } catch (e) {
        window.location.href = 'home.html';
        return;
    }

    if (user.role !== 'admin') {
        alert('No tienes permisos de administrador.');
        window.location.href = 'home.html';
        return;
    }

    // Cargar datos iniciales
    loadCategorias();
    loadPreguntas();
    loadUsuarios();
    setupTabs();
    setupModals();
});

// Configurar tabs
function setupTabs() {
    const tabs = document.querySelectorAll('#adminTabs .nav-link');
    tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            e.preventDefault();
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            const tabName = tab.dataset.tab;
            document.querySelectorAll('.admin-section').forEach(s => s.style.display = 'none');
            document.getElementById(`tab-${tabName}`).style.display = 'block';
        });
    });
}

// Configurar modales
function setupModals() {
    // Modal categoría
    document.getElementById('btn-nueva-categoria').addEventListener('click', () => {
        document.getElementById('modal-categoria-title').textContent = 'Nueva Categoría';
        document.getElementById('categoria-nombre').value = '';
        document.getElementById('modal-categoria').style.display = 'flex';
    });

    document.getElementById('btn-guardar-categoria').addEventListener('click', async () => {
        const nombre = document.getElementById('categoria-nombre').value.trim();
        if (!nombre) { 
            alert('Por favor escribe el nombre de la categoría.'); 
            return; 
        }

        try {
            const response = await fetch(`${API_URL}game/category`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ nombre })  // 👈 Enviar el nombre en el body
            });

            if (!response.ok) {
                const errorMsg = await response.text();  // 👈 Leer el error real
                console.error('ERROR DEL BACKEND:', errorMsg);
                throw new Error(errorMsg);
            }

            closeModal('modal-categoria');
            loadCategorias();
            alert('Categoría creada exitosamente.');
        } catch (error) {
            console.error(error);
            alert('Error al crear la categoría: ' + error.message);
        }
    });

    // Modal pregunta
    
    // Función para agregar una fila de respuesta
    function agregarFilaRespuesta(texto = '', correcta = false) {
        const div = document.createElement('div');
        div.className = 'd-flex align-items-center mb-2';
        div.innerHTML = `
            <input type="text" class="form-control mr-2 input-respuesta-texto" placeholder="Ej. París" value="${texto}" style="flex: 1;">
            <div class="form-check mr-3">
                <input class="form-check-input input-respuesta-correcta" type="radio" name="respuesta-correcta" ${correcta ? 'checked' : ''}>
                <label class="form-check-label text-warning" style="font-size: 0.9rem;">Correcta</label>
            </div>
            <button type="button" class="btn btn-sm btn-outline-danger btn-eliminar-respuesta">X</button>
        `;

        // Evento para eliminar esta fila
        div.querySelector('.btn-eliminar-respuesta').addEventListener('click', () => {
            div.remove();
        });

        document.getElementById('lista-respuestas').appendChild(div);
    }

    // Botón para abrir modal de nueva pregunta
    document.getElementById('btn-nueva-pregunta').addEventListener('click', async () => {
        document.getElementById('modal-pregunta-title').textContent = 'Nueva Pregunta';
        document.getElementById('pregunta-texto').value = '';
        document.getElementById('pregunta-puntos').value = '100';
        document.getElementById('lista-respuestas').innerHTML = ''; // Limpiar respuestas anteriores
        
        await loadCategoriasSelect();
        
        // Agregar una fila vacía por defecto
        agregarFilaRespuesta(); 
        
        document.getElementById('modal-pregunta').style.display = 'flex';
    });

    // Botón para agregar más respuestas dentro del modal
    document.getElementById('btn-agregar-respuesta').addEventListener('click', () => {
        agregarFilaRespuesta();
    });

    // Botón para guardar la pregunta con sus respuestas
    document.getElementById('btn-guardar-pregunta').addEventListener('click', async () => {
        const categoria = document.getElementById('pregunta-categoria').value;
        const texto = document.getElementById('pregunta-texto').value.trim();
        const puntos = parseInt(document.getElementById('pregunta-puntos').value);
        
        // Calcular dificultad automáticamente según los puntos
        let dificultad;
        if (puntos === 100) dificultad = 'facil';
        else if (puntos === 200) dificultad = 'media';
        else if (puntos === 300) dificultad = 'dificil';
        else if (puntos === 400 || puntos === 500) dificultad = 'experta';
        else dificultad = 'media'; // fallback

        // Recopilar respuestas
        const filasRespuestas = document.querySelectorAll('#lista-respuestas > div');
        const respuestas = [];
        let hayCorrecta = false;

        filasRespuestas.forEach(fila => {
            const textoResp = fila.querySelector('.input-respuesta-texto').value.trim();
            const esCorrecta = fila.querySelector('.input-respuesta-correcta').checked;
            
            if (textoResp) {
                respuestas.push({ texto: textoResp, correcta: esCorrecta });
                if (esCorrecta) hayCorrecta = true;
            }
        });

        if (!categoria || !texto) {
            alert('Por favor completa la categoría y el texto de la pregunta.');
            return;
        }
        if (respuestas.length === 0) {
            alert('Debes agregar al menos una respuesta.');
            return;
        }
        if (!hayCorrecta) {
            alert('Debes marcar al menos una respuesta como "Correcta".');
            return;
        }

        try {
            const response = await fetch(`${API_URL}game/question`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ categoria, texto, puntos, dificultad, respuestas })
            });

            if (!response.ok) throw new Error('Error al crear la pregunta');

            closeModal('modal-pregunta');
            loadPreguntas();
            alert('Pregunta y respuestas creadas exitosamente.');
        } catch (error) {
            console.error(error);
            alert('Hubo un error al crear la pregunta.');
        }
    });

    // Filtro de categorías en preguntas
    document.getElementById('filtro-categoria').addEventListener('change', loadPreguntas);
}

// Cargar categorías
async function loadCategorias() {
    try {
        const response = await fetchSeguro(`${API_URL}game/`, {
            method: 'GET'
        });
        if (!response.ok) throw new Error('Error al cargar categorías');

        const categorias = await response.json();
        const container = document.getElementById('categorias-list');
        container.innerHTML = '';

        categorias.forEach(cat => {
            const catId = cat._id || cat.id;
            const cantidadPreguntas = cat.questions ? cat.questions.length : 0;

            const col = document.createElement('div');
            col.className = 'col-md-4 mb-3';
            col.innerHTML = `
                <div class="surface p-3">
                    <h3>${cat.nombre}</h3>
                    <p class="muted">${cantidadPreguntas} preguntas</p>
                    <button class="btn btn-sm btn-outline-danger" onclick="eliminarCategoria('${catId}', '${cat.nombre}')">
                        Eliminar
                    </button>
                </div>
            `;
            container.appendChild(col);
        });
    } catch (error) {
        console.error(error);
        document.getElementById('categorias-list').innerHTML = '<p class="text-danger">Error al cargar categorías</p>';
    }
}

// Cargar preguntas
async function loadPreguntas() {
    try {
        const response = await fetchSeguro(`${API_URL}game/`, {
            method: 'GET'
        });
        if (!response.ok) throw new Error('Error al cargar preguntas');

        const categorias = await response.json();
        const filtro = document.getElementById('filtro-categoria').value;
        const container = document.getElementById('preguntas-list');
        container.innerHTML = '';

        // Actualizar select de filtro
        const filtroSelect = document.getElementById('filtro-categoria');
        filtroSelect.innerHTML = '<option value="">Todas las categorías</option>';
        categorias.forEach(cat => {
            filtroSelect.innerHTML += `<option value="${cat.nombre}">${cat.nombre}</option>`;
        });

        categorias.forEach(cat => {
            if (filtro && cat.nombre !== filtro) return;

            cat.questions.forEach(q => {
                const qId = q._id || q.id;
                const row = document.createElement('div');
                row.className = 'surface p-3 mb-2';
                row.innerHTML = `
                    <div class="d-flex justify-content-between align-items-start">
                        <div>
                            <strong>${cat.nombre}</strong> · ${q.puntos} pts · ${traducirDificultad(q.dificultad)}
                            <p class="mb-1 mt-2">${q.texto}</p>
                            <small class="muted">Respuesta: ${q.respuesta || 'Ver respuestas'}</small>
                        </div>
                        <button class="btn btn-sm btn-outline-danger ml-3" onclick="eliminarPregunta('${qId}')">
                            Eliminar
                        </button>
                    </div>
                `;
                container.appendChild(row);
            });
        });

        if (container.innerHTML === '') {
            container.innerHTML = '<p class="text-center muted">No hay preguntas para mostrar.</p>';
        }
    } catch (error) {
        console.error(error);
        document.getElementById('preguntas-list').innerHTML = '<p class="text-danger">Error al cargar preguntas</p>';
    }
}

// Variables globales para el paginado de usuarios
let allUsers = [];
let currentPageUsers = 1;
const itemsPerPage = 5; // Muestra 5 usuarios por página

async function loadUsuarios() {
    try {
        const response = await fetchSeguro(`${API_URL}admin/users`, { method: 'GET' });
        if (!response.ok) throw new Error('Error al cargar');

        allUsers = await response.json(); // Guardamos todos los usuarios en memoria
        currentPageUsers = 1; // Reiniciamos a la página 1
        renderUsersTable();   // Pintamos la primera página
    } catch (error) {
        console.error(error);
        document.getElementById('usuarios-list').innerHTML = '<p class="text-danger">Error al cargar usuarios</p>';
    }
}

// Función para pintar solo la página actual
function renderUsersTable() {
    const container = document.getElementById('usuarios-list');
    container.innerHTML = '';

    const userRaw = localStorage.getItem('user');
    const myId = userRaw ? (JSON.parse(userRaw).id || JSON.parse(userRaw)._id) : null;

    // Calcular qué usuarios mostrar según la página actual
    const startIndex = (currentPageUsers - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const usersToShow = allUsers.slice(startIndex, endIndex);

    const table = document.createElement('table');
    table.className = 'table table-dark';
    table.innerHTML = `
        <thead><tr><th>Nombre</th><th>Apellido</th><th>Correo</th><th>Rol</th><th>Acciones</th></tr></thead>
        <tbody></tbody>
    `;
    const tbody = table.querySelector('tbody');

    usersToShow.forEach(u => {
        const uId = u._id || u.id;
        const esYo = uId === myId;
        const esAdmin = u.role === 'admin';
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${u.nombre}</td><td>${u.apellido}</td><td>${u.email}</td><td>${u.role}</td>
            <td>${(esYo || esAdmin) ? '<span class="text-warning">Protegido</span>' : `<button class="btn btn-sm btn-outline-danger" onclick="eliminarUsuario('${uId}')">Eliminar</button>`}</td>
        `;
        tbody.appendChild(tr);
    });

    container.appendChild(table);
    renderPaginationControls(container, allUsers.length, 'users');
}

// Función genérica para dibujar los botones de paginado
function renderPaginationControls(container, totalItems, type) {
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    if (totalPages <= 1) return; // No mostrar si solo hay 1 página

    const nav = document.createElement('nav');
    nav.className = 'mt-3';
    let html = '<ul class="pagination justify-content-center">';
    
    // Botón Anterior
    html += `<li class="page-item ${currentPageUsers === 1 ? 'disabled' : ''}">
                <a class="page-link" href="#" onclick="changePage('${type}', -1)">Anterior</a>
             </li>`;
    
    // Números
    for (let i = 1; i <= totalPages; i++) {
        html += `<li class="page-item ${i === currentPageUsers ? 'active' : ''}">
                    <a class="page-link" href="#" onclick="goToPage('${type}', ${i})">${i}</a>
                 </li>`;
    }

    // Botón Siguiente
    html += `<li class="page-item ${currentPageUsers === totalPages ? 'disabled' : ''}">
                <a class="page-link" href="#" onclick="changePage('${type}', 1)">Siguiente</a>
             </li>`;
    
    html += '</ul>';
    nav.innerHTML = html;
    container.appendChild(nav);
}

// Funciones para cambiar de página
window.changePage = function(type, delta) {
    if (type === 'users') {
        const totalPages = Math.ceil(allUsers.length / itemsPerPage);
        const newPage = currentPageUsers + delta;
        if (newPage >= 1 && newPage <= totalPages) {
            currentPageUsers = newPage;
            renderUsersTable();
        }
    }
};

window.goToPage = function(type, page) {
    if (type === 'users') {
        currentPageUsers = page;
        renderUsersTable();
    }
};

// Cargar categorías en select
async function loadCategoriasSelect() {
    try {
        const response = await fetchSeguro(`${API_URL}game/`, {
            method: 'GET'
        });
        if (!response.ok) throw new Error('Error al cargar categorías');

        const categorias = await response.json();
        const select = document.getElementById('pregunta-categoria');
        select.innerHTML = '<option value="">Selecciona una categoría</option>';
        
        categorias.forEach(cat => {
            select.innerHTML += `<option value="${cat.nombre}">${cat.nombre}</option>`;
        });
    } catch (error) {
        console.error(error);
    }
}

// Eliminar usuario
window.eliminarUsuario = async function(id) {
    if (!confirm('¿Seguro que quieres eliminar este usuario?')) return;

    try {
        const response = await fetchSeguro(`${API_URL}admin/users/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) throw new Error('Error');

        loadUsuarios();
        alert('Usuario eliminado.');
    } catch (error) {
        console.error(error);
        alert('Error al eliminar el usuario.');
    }
};

// Cerrar modal
window.closeModal = function(id) {
    document.getElementById(id).style.display = 'none';
};

// Eliminar categoría
window.eliminarCategoria = async function(id, nombre) {
    if (!confirm(`¿Seguro que quieres eliminar la categoría "${nombre}" y todas sus preguntas?`)) return;

    try {
        const response = await fetchSeguro(`${API_URL}game/category/${id}`, {
                method: 'DELETE'
        });

        if (!response.ok) {
            const errorMsg = await response.text();
            throw new Error(errorMsg);
        }

        loadCategorias();
        loadPreguntas();
        alert('Categoría eliminada.');
    } catch (error) {
        console.error(error);
        alert('Error al eliminar la categoría: ' + error.message);
    }
};

// Eliminar pregunta
window.eliminarPregunta = async function(id) {
    if (!confirm('¿Seguro que quieres eliminar esta pregunta?')) return;

    try {
        const response = await fetchSeguro(`${API_URL}game/question/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            const errorMsg = await response.text();
            throw new Error(errorMsg);
        }

        loadPreguntas();
        alert('Pregunta eliminada.');
    } catch (error) {
        console.error(error);
        alert('Error al eliminar la pregunta: ' + error.message);
    }
};