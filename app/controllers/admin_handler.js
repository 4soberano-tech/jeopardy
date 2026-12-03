"use strict";

const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Generar el token
function generateToken(user) {
    return jwt.sign(
        { id: user._id, email: user.email, role: user.role }, // Datos que van dentro del token
        process.env.JWT_SECRET,                             // El secreto jwt
        { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }    // Cuánto dura
    );
}

// Registrar un usuario nuevo
async function register(nombre, apellido, email, password) {
    // Verificar si el usuario ya existe
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        const error = new Error('Este correo ya está registrado.');
        error.status = 400;
        throw error;
    }

    // Hashear la contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // Crear el usuario con nombre y apellido
    const newUser = await User.create({
        nombre,
        apellido,
        email,
        password: hashedPassword
    });

    // Generar token JWT
    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET || 'tu_secreto', { expiresIn: '1h' });

    // Regresar solo lo necesario (sin la contraseña)
    return {
        token,
        user: {
            id: newUser._id,
            nombre: newUser.nombre,
            apellido: newUser.apellido,
            email: newUser.email
        }
    };
}

// Iniciar sesión
async function login(email, password) {
    const user = await User.findOne({ email: email.toLowerCase() });

    // Para correo y contraseña siempre se manda el mismo mensaje
    const errorCredenciales = new Error('Email o contraseña incorrectos.');
    errorCredenciales.status = 401;

    if (!user) throw errorCredenciales;

    const passwordCorrecto = await user.comparePassword(password);
    if (!passwordCorrecto) throw errorCredenciales;

    const token = generateToken(user);

    return {
        token,
        user: {
            id: user._id,
            nombre: user.nombre,
            email: user.email,
            role: user.role
        }
    };
}

module.exports = { register, login, generateToken };