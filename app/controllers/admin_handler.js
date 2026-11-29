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
async function register(nombre, email, password) {
    // Verificar que no exista ya
    const existente = await User.findOne({ email: email.toLowerCase() });
    if (existente) {
        const error = new Error('Ya existe una cuenta con ese email.');
        error.status = 409;
        throw error;
    }

    // En User se encripta la contraseña
    const newUser = await User.create({ nombre, email, password });

    // Regresar el usuario sin la contraseña
    return {
        id: newUser._id,
        nombre: newUser.nombre,
        email: newUser.email,
        role: newUser.role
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