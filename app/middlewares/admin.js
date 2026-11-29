"use strict";

const jwt = require('jsonwebtoken');

// Verificar que el token exista y sea válido
function verifyToken(req, res, next) {
    const authHeader = req.headers['authorization'];

    if (!authHeader) {
        return res.status(401).send('Acceso denegado: no se envió el token.');
    }

    const partes = authHeader.split(' ');
    if (partes.length !== 2 || partes[0] !== 'Bearer') {
        return res.status(401).send('Formato de token inválido. Use: Bearer <token>');
    }

    const token = partes[1];

    try {
        // Si el token fue alterado o ya expiró, se lanza error
        const datos = jwt.verify(token, process.env.JWT_SECRET);
        req.user = datos; // Guardar los datos del usuario para usarlos después
        next();
    } catch (e) {
        return res.status(401).send('Token inválido o expirado. Inicia sesión de nuevo.');
    }
}

// Verificar que además sea administrador
function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).send('Acceso denegado: se requieren privilegios de administrador.');
    }
    next();
}

module.exports = { verifyToken, requireAdmin };