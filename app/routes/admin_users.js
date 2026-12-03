"use strict";

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { verifyToken, requireAdmin } = require('../middlewares/admin');

// Ruta para listar usuarios
router.get('/users', verifyToken, requireAdmin, async (req, res) => {
    try {
        const usuarios = await User.find().select('-password');
        res.status(200).json(usuarios);
    } catch (error) {
        res.status(500).send('Error al obtener usuarios: ' + error.message);
    }
});

// Ruta para eliminar usuarios
router.delete('/users/:id', verifyToken, requireAdmin, async (req, res) => {
    try {
        const idUsuarioABorrar = req.params.id;
        const idAdminLogueado = req.user.id || req.user._id;

        if (idUsuarioABorrar === idAdminLogueado) {
            return res.status(400).send('No puedes eliminar tu propia cuenta.');
        }

        const usuarioTarget = await User.findById(idUsuarioABorrar);
        if (!usuarioTarget) {
            return res.status(404).send('Usuario no encontrado.');
        }

        if (usuarioTarget.role === 'admin') {
            return res.status(400).send('No puedes eliminar a otro administrador.');
        }

        await User.findByIdAndDelete(idUsuarioABorrar);
        res.status(200).send('Usuario eliminado correctamente.');
    } catch (error) {
        res.status(500).send('Error al eliminar: ' + error.message);
    }
});

module.exports = router;