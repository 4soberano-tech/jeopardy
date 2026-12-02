"use strict";

const express = require('express');
const router = express.Router();
const GameHistory = require('../models/GameHistory');

// POST /history - guardar una partida terminada
router.route('/')
    .post(async (req, res) => {
        try {
            const { gameName, players, winnerName, totalQuestions, answeredQuestions, history } = req.body;
            const userId = req.user.id;

            if (!gameName || !players || !Array.isArray(players)) {
                return res.status(400).send("Bad request. Faltan datos.");
            }

            const newGame = await GameHistory.create({
                userId, gameName, players, winnerName, 
                totalQuestions, answeredQuestions, 
                history: history || [] // Guardamos el detalle
            });

            return res.status(201).json(newGame);
        } catch (e) {
            return res.status(400).send(e.message);
        }
    })
    // GET /history - listar las partidas del usuario logueado
    .get(async (req, res) => {
        try {
            const games = await GameHistory.find({ userId: req.user.id })
                .sort({ createdAt: -1 });
            return res.status(200).json(games);
        } catch (e) {
            return res.status(500).send(e.message);
        }
    });

// GET /history/:id - obtener detalles de una partida específica
router.get('/:id', async (req, res) => {
    try {
        const game = await GameHistory.findOne({ _id: req.params.id, userId: req.user.id });
        if (!game) {
            return res.status(404).send("Partida no encontrada o no te pertenece.");
        }
        return res.status(200).json(game);
    } catch (e) {
        return res.status(500).send(e.message);
    }
});

module.exports = router;