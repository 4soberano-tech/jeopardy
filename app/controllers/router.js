"use strict";

const express = require('express');
const router = express.Router();

// Routers específicos
const gameRouter = require('../routes/juego');
const adminGameRouter = require('../routes/admin_juego');
const adminRouter = require('../routes/admin');
const historyRouter = require('../routes/historial');
const adminUsersRoutes = require('../routes/admin_users');

// Middlewares de autenticación
const { verifyToken, requireAdmin } = require('../middlewares/admin');

// Rutas públicas de autenticación (inicio sesión / registrarse)
router.use('/auth', adminRouter);

// Rutas públicas de juego (cualquiera puede ver el tablero)
router.use('/game', gameRouter);

// Rutas protegidas, primero validar el token, luego que sea admin
router.use('/admin/game', verifyToken, requireAdmin, adminGameRouter);

// Ruta para el historial
router.use('/history', verifyToken, historyRouter);

// Ruta para manejo de usuarios
router.use('/admin', adminUsersRoutes); 

module.exports = router;