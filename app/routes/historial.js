"use strict";

const express = require('express');
const router = express.Router();
const GameHistory = require('../models/GameHistory');

// POST /history - guardar una partida terminada
router.route('/')
    .post(async (req, res) => {
        try {
            const { gameName, players, winnerName, totalQuestions, answeredQuestions } = req.body;
            const userId = req.user.id;

            if (!gameName || !players || !Array.isArray(players) || players.length === 0) {
                return res.status(400).send("Bad request. Faltan datos de la partida.");
            }

            const newGame = await GameHistory.create({
                userId,
                gameName,
                players,
                winnerName,
                totalQuestions,
                answeredQuestions
            });

            return res.status(201).json(newGame);
        } catch (e) {
            return res.status(400).send(e.message);
        }
    })
    // GET /history → listar las partidas del usuario logueado
    .get(async (req, res) => {
        try {
            const games = await GameHistory.find({ userId: req.user.id })
                .sort({ createdAt: -1 });
            return res.status(200).json(games);
        } catch (e) {
            return res.status(500).send(e.message);
        }
    });

module.exports = router;