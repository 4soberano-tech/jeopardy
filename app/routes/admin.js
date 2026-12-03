"use strict";

const express = require('express');
const router = express.Router();
const authHandler = require('../controllers/admin_handler');
const { verifyToken } = require('../middlewares/admin');

// POST /auth/register
router.route('/register')
    .post(async (req, res) => {
        const { nombre, apellido, email, password } = req.body;

        if (!nombre || !apellido || !email || !password) {
            return res.status(400).send("Bad request. Faltan campos: 'nombre', 'apellido', 'email' o 'password'.");
        }

        try {
            const user = await authHandler.register(nombre, apellido, email, password); // 👈 Pasamos apellido
            return res.status(201).json({
                message: 'Usuario registrado exitosamente.',
                data: user
            });
        } catch (e) {
            return res.status(e.status || 400).send(e.message);
        }
    });

// POST /auth/login
router.route('/login')
    .post(async (req, res) => {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).send("Bad request. Faltan campos: 'email' o 'password'.");
        }

        try {
            const resultado = await authHandler.login(email, password);
            return res.status(200).json({
                message: 'Inicio de sesión exitoso.',
                token: resultado.token,
                user: resultado.user
            });
        } catch (e) {
            return res.status(e.status || 400).send(e.message);
        }
    });

// GET /auth/me para saber quién está en la sesión
router.route('/me')
    .get(verifyToken, (req, res) => {
        return res.status(200).json({ user: req.user });
    });

module.exports = router;