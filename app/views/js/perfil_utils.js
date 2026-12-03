"use strict";

// Pone en mayúscula la primera letra de un texto
function capitalizeFirst(text) {
    if (!text) return '';
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

// Cargar y mostrar el perfil del usuario
function loadProfile() {
    const userRaw = localStorage.getItem('user');
    const token = localStorage.getItem('token');

    const loading = document.getElementById('profile-loading');
    const content = document.getElementById('profile-content');
    const notLogged = document.getElementById('profile-not-logged');

    // Si no hay token o user, mostrar mensaje de no logueado
    if (!token || !userRaw || userRaw === 'undefined') {
        loading.style.display = 'none';
        notLogged.style.display = 'block';
        content.style.display = 'none';
        return;
    }

    // JSON.parse el usuario
    let user;
    try {
        user = JSON.parse(userRaw);
    } catch (e) {
        console.error('Error al leer el usuario:', e);
        loading.style.display = 'none';
        notLogged.style.display = 'block';
        content.style.display = 'none';
        return;
    }

    // Mostrar el contenido
    loading.style.display = 'none';
    content.style.display = 'block';

    // Capitalizar nombre y apellido
    const nombre = capitalizeFirst(user.nombre);
    const apellido = capitalizeFirst(user.apellido || '');
    const nombreCompleto = apellido ? `${nombre} ${apellido}` : nombre;

    // Llenar los datos
    document.getElementById('profile-name').textContent = nombreCompleto;
    document.getElementById('profile-email').textContent = user.email || user.correo || '';

    // Avatar con la inicial del nombre
    const inicial = nombre.charAt(0).toUpperCase();
    document.getElementById('profile-avatar').textContent = inicial;
}

// Cerrar sesión
window.logout = function() {
    if (confirm('¿Seguro que quieres cerrar sesión?')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'home.html';
    }
};

// Ejecutar al cargar la página
document.addEventListener('DOMContentLoaded', () => {
    loadProfile();
});