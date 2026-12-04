"use strict";

const API_URL = window.location.origin + '/';

// Capitaliza la primera letra de un texto
function capitalizeFirst(text) {
    if (!text) return '';
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

// Función para manejar el login
document.addEventListener('DOMContentLoaded', () => {
    const btnLogin = document.getElementById('btn-login');
    if (btnLogin) {
        btnLogin.addEventListener('click', async (e) => {
            e.preventDefault();
            
            const email = document.getElementById('login-usuario').value;
            const password = document.getElementById('login-clave').value;
            const errorP = document.getElementById('login-error');

            try {
                const response = await fetch(`${API_URL}auth/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });

                if (!response.ok) {
                    const errorMsg = await response.text();
                    throw new Error(errorMsg);
                }

                const data = await response.json();
                
                // Guardar el token y el usuario
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));

                // Limpiar el hash de la URL para que el modal CSS se cierre solo
                window.location.hash = ''; 
                
                // Actualizar la interfaz y redirigir al tablero
                updateUIForLoggedUser();
                window.location.href = 'tablero.html';

            } catch (error) {
                errorP.textContent = error.message;
                errorP.style.display = 'block';
            }
        });
    }

    // Función para manejar el registro
    const btnRegister = document.getElementById('btn-register');
    if (btnRegister) {
        btnRegister.addEventListener('click', async (e) => {
            e.preventDefault();
            
            const nombre = document.getElementById('registro-nombre').value.trim();
            const apellido = document.getElementById('registro-apellido').value.trim();
            const email = document.getElementById('registro-correo').value;
            const password = document.getElementById('registro-clave').value;
            const confirmPassword = document.getElementById('registro-confirmar').value;
            const errorP = document.getElementById('register-error');

            if (!nombre || !apellido || !email || !password) {
                errorP.textContent = 'Por favor completa todos los campos.';
                errorP.style.display = 'block';
                return;
            }

            if (password !== confirmPassword) {
                errorP.textContent = "Las contraseñas no coinciden.";
                errorP.style.display = 'block';
                return;
            }

            try {
                const response = await fetch(`${API_URL}auth/register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nombre, apellido, email, password })
                });

                if (!response.ok) {
                    const errorMsg = await response.text();
                    throw new Error(errorMsg);
                }

                alert('¡Registro exitoso! Ahora inicia sesión.');
                window.location.hash = '#cuenta-ingresar'; // Cambiar al tab de login

            } catch (error) {
                errorP.textContent = error.message;
                errorP.style.display = 'block';
            }
        });
    }

    // Verificar si el usuario ya está logueado al cargar la página
    updateUIForLoggedUser();
});

// Función para cambiar el menú de navegación si el usuario está logueado
function updateUIForLoggedUser() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));

    if (token && user) {
        console.log("Usuario logueado:", user.nombre);
    }
}

// Función para Cerrar Sesión
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'home.html';
}

// Actualizar el menú según si el usuario está logueado
function updateNavMenu() {
    const user = JSON.parse(localStorage.getItem('user'));
    const navActions = document.getElementById('nav-actions');
    if (!navActions) return;

    if (user) {
        navActions.innerHTML = `
            <span class="text-warning mr-3">Hola, ${capitalizeFirst(user.nombre)}</span>
            <button class="btn btn-outline-light" onclick="logout()">Cerrar sesión</button>
        `;
    }
}

function logout() {
    if (confirm('¿Estás seguro de que quieres cerrar sesión?')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'home.html';
    }
}

window.logout = logout;

// Ejecutar al cargar cualquier página
document.addEventListener('DOMContentLoaded', () => {
    updateNavMenu();
});

// Limpiar los campos cuando se cierre el modal o cuando cambie de pestaña (modal de autenticación)
window.addEventListener('hashchange', () => {
    const hash = window.location.hash;
    
    // Referencias a todos los campos
    const loginUsuario = document.getElementById('login-usuario');
    const loginContraseña = document.getElementById('login-clave');
    const loginError = document.getElementById('login-error');
    
    const registroNombre = document.getElementById('registro-nombre');
    const registroApellido = document.getElementById('registro-apellido');
    const registroCorreo = document.getElementById('registro-correo');
    const registroContraseña = document.getElementById('registro-clave');
    const registroConfirmar = document.getElementById('registro-confirmar');
    const registerError = document.getElementById('register-error');
    
    // Si se cambió a login - debemos limpiar campos de registro
    if (hash === '#cuenta-ingresar') {
        if (registroNombre) registroNombre.value = '';
        if (registroApellido) registroApellido.value = '';
        if (registroCorreo) registroCorreo.value = '';
        if (registroContraseña) registroContraseña.value = '';
        if (registroConfirmar) registroConfirmar.value = '';
        if (registerError) registerError.style.display = 'none';
    }
    
    // Si se cambió a registro - debemos limpiar campos de login
    else if (hash === '#cuenta-registro') {
        if (loginUsuario) loginUsuario.value = '';
        if (loginContraseña) loginContraseña.value = '';
        if (loginError) loginError.style.display = 'none';
    }
    
    // Si se cerró el modal - debemos limpiar todo
    else {
        if (loginUsuario) loginUsuario.value = '';
        if (loginContraseña) loginContraseña.value = '';
        if (loginError) loginError.style.display = 'none';
        
        if (registroNombre) registroNombre.value = '';
        if (registroApellido) registroApellido.value = '';
        if (registroCorreo) registroCorreo.value = '';
        if (registroContraseña) registroContraseña.value = '';
        if (registroConfirmar) registroConfirmar.value = '';
        if (registerError) registerError.style.display = 'none';
    }
});