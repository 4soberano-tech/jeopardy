"use strict";

const API_URL = 'http://localhost:3000/';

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
        if (!nombre) { alert('Por favor escribe el nombre de la categoría.'); return; }

        try {
            const response = await fetch(`${API_URL}game/category`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
                body: JSON.stringify({ nombre })
            });
            if (!response.ok) throw new Error('Error');
            closeModal('modal-categoria');
            loadCategorias();
            alert('Categoría creada exitosamente.');
        } catch (error) { alert('Hubo un error al crear la categoría.'); }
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
        const response = await fetch(`${API_URL}game/`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        if (!response.ok) throw new Error('Error al cargar categorías');

        const categorias = await response.json();
        const container = document.getElementById('categorias-list');
        container.innerHTML = '';

        categorias.forEach(cat => {
            const col = document.createElement('div');
            col.className = 'col-md-4 mb-3';
            col.innerHTML = `
                <div class="surface p-3">
                    <h3>${cat.nombre}</h3>
                    <p class="muted">${cat.questions.length} preguntas</p>
                    <button class="btn btn-sm btn-outline-danger" onclick="eliminarCategoria('${cat._id}', '${cat.nombre}')">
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
        const response = await fetch(`${API_URL}game/`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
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
                const row = document.createElement('div');
                row.className = 'surface p-3 mb-2';
                row.innerHTML = `
                    <div class="d-flex justify-content-between align-items-start">
                        <div>
                            <strong>${cat.nombre}</strong> · ${q.puntos} pts · ${traducirDificultad(q.dificultad)}
                            <p class="mb-1 mt-2">${q.texto}</p>
                            <small class="muted">Respuesta: ${q.respuesta || 'Ver respuestas'}</small>
                        </div>
                        <button class="btn btn-sm btn-outline-danger ml-3" onclick="eliminarPregunta('${q._id}')">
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

// Cargar usuarios
async function loadUsuarios() {
    try {
        const response = await fetch(`${API_URL}admin/users`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        if (!response.ok) throw new Error('Error al cargar usuarios');

        const usuarios = await response.json();
        const container = document.getElementById('usuarios-list');
        container.innerHTML = '';

        const table = document.createElement('table');
        table.className = 'table table-dark';
        table.innerHTML = `
            <thead>
                <tr>
                    <th>Nombre</th>
                    <th>Apellido</th>
                    <th>Correo</th>
                    <th>Rol</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody></tbody>
        `;

        const tbody = table.querySelector('tbody');
        usuarios.forEach(u => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${u.nombre}</td>
                <td>${u.apellido}</td>
                <td>${u.email}</td>
                <td>${u.role}</td>
                <td>
                    <button class="btn btn-sm btn-outline-danger" onclick="eliminarUsuario('${u._id}')">
                        Eliminar
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        container.appendChild(table);
    } catch (error) {
        console.error(error);
        document.getElementById('usuarios-list').innerHTML = '<p class="text-danger">Error al cargar usuarios. Verifica que exista la ruta /admin/users en el backend.</p>';
    }
}

// Cargar categorías en select
async function loadCategoriasSelect() {
    try {
        const response = await fetch(`${API_URL}game/`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        if (!response.ok) throw new Error('Error');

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
        const response = await fetch(`${API_URL}admin/users/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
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

// Cargar usuarios en la tabla
async function loadUsuarios() {
    try {
        const response = await fetch('http://localhost:3000/admin/users', {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        
        if (!response.ok) throw new Error('Error al cargar');

        const usuarios = await response.json();
        const container = document.getElementById('usuarios-list');
        container.innerHTML = '';

        // Obtener mi propio ID para no mostrar el botón de borrar a mí mismo
        const userRaw = localStorage.getItem('user');
        const myId = userRaw ? JSON.parse(userRaw).id : null;

        const table = document.createElement('table');
        table.className = 'table table-dark';
        table.innerHTML = `
            <thead>
                <tr>
                    <th>Nombre</th>
                    <th>Apellido</th>
                    <th>Correo</th>
                    <th>Rol</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody></tbody>
        `;

        const tbody = table.querySelector('tbody');
        
        usuarios.forEach(u => {
            const esYo = u._id === myId;
            const esAdmin = u.role === 'admin';
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${u.nombre}</td>
                <td>${u.apellido}</td>
                <td>${u.email}</td>
                <td>${u.role}</td>
                <td>
                    ${ (esYo || esAdmin) 
                        ? '<span class="text-warning">Protegido</span>' 
                        : `<button class="btn btn-sm btn-outline-danger" onclick="eliminarUsuario('${u._id}')">Eliminar</button>` 
                    }
                </td>
            `;
            tbody.appendChild(tr);
        });

        container.appendChild(table);
    } catch (error) {
        console.error(error);
        document.getElementById('usuarios-list').innerHTML = '<p class="text-danger">Error al cargar usuarios. (Revisa la consola)</p>';
    }
}

// Eliminar usuario
window.eliminarUsuario = async function(id) {
    if (!confirm('¿Seguro que quieres eliminar este usuario? Esta acción no se puede deshacer.')) return;

    try {
        const response = await fetch(`http://localhost:3000/admin/users/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });

        if (!response.ok) {
            const msg = await response.text();
            throw new Error(msg);
        }

        loadUsuarios(); // Recargar la tabla
        alert('Usuario eliminado.');
    } catch (error) {
        console.error(error);
        alert('Error: ' + error.message);
    }
};

// Eliminar categoría
window.eliminarCategoria = async function(id, nombre) {
    if (!confirm(`¿Seguro que quieres eliminar la categoría "${nombre}" y todas sus preguntas?`)) return;

    try {
        const response = await fetch(`${API_URL}game/category/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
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
        const response = await fetch(`${API_URL}game/question/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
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

// Guardar pregunta
document.getElementById('btn-guardar-pregunta').addEventListener('click', async () => {
    const categoria = document.getElementById('pregunta-categoria').value;
    const texto = document.getElementById('pregunta-texto').value.trim();
    const puntos = parseInt(document.getElementById('pregunta-puntos').value);

    // Calcular dificultad automáticamente
    let dificultad;
    if (puntos === 100) dificultad = 'facil';
    else if (puntos === 200) dificultad = 'media';
    else if (puntos === 300) dificultad = 'dificil';
    else if (puntos === 400 || puntos === 500) dificultad = 'experta';
    else dificultad = 'media';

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
        alert('Debes marcar una respuesta como "Correcta".');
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

        if (!response.ok) {
            const errorMsg = await response.text();
            throw new Error(errorMsg);
        }

        closeModal('modal-pregunta');
        loadPreguntas();
        alert('Pregunta y respuestas creadas exitosamente.');
    } catch (error) {
        console.error(error);
        alert('Hubo un error al crear la pregunta: ' + error.message);
    }
});