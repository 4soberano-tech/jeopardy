"use strict";

const mongoose = require('mongoose');

const gameHistorySchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    gameName: {
        type: String,
        required: true,
        trim: true
    },
    players: [{
        name: String,
        score: Number
    }],
    winnerName: {
        type: String,
        trim: true
    },
    totalQuestions: {
        type: Number,
        min: [0, 'No puede ser negativo']
    },
    answeredQuestions: {
        type: Number,
        min: [0, 'No puede ser negativo']
    },
    history: [{
        questionText: String,
        category: String,
        difficulty: String,
        points: Number,
        playerName: String,
        userAnswer: String,
        correct: Boolean,
        correctAnswer: String
    }]
}, { timestamps: true });

module.exports = mongoose.model('GameHistory', gameHistorySchema);