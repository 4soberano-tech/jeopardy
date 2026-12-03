"use strict";

const express = require('express');
const router = express.Router();
const dataHandler = require('./../controllers/data_handler');
const { verifyToken, requireAdmin } = require('../middlewares/admin');

// Crear una nueva categoría
router.route('/categories')
    .post(verifyToken, requireAdmin, async (req, res) => {
        const { nombre } = req.body;

        if (!nombre) {
            return res.status(400).send("Bad request. El campo 'nombre' es obligatorio.");
        }

        try {
            const newCategory = await dataHandler.addCategory(nombre);
            return res.status(201).json({ 
                message: `Categoría '${newCategory.nombre}' creada exitosamente.`, 
                data: newCategory 
            });
        } catch (e) {
            return res.status(400).send(`Bad request: ${e.message || 'No se pudo crear la categoría'}`);
        }
    });

// Eliminar una categoría
router.route('/categories/:id')
    .delete(verifyToken, requireAdmin, async (req, res) => {
        const id = req.params.id;

        try {
            const deletedCategory = await dataHandler.deleteCategory(id);
            return res.status(200).json({ 
                message: `Categoría y su contenido eliminados exitosamente.`, 
                data: deletedCategory 
            });
        } catch (e) {
            return res.status(404).send(`Bad request: ${e.message || 'No se pudo eliminar la categoría'}`);
        }
    });


// Crear una nueva pregunta
router.route('/questions')
    .post(verifyToken, requireAdmin, async (req, res) => {
        const { categoryId, questionData, answerText } = req.body;

        if (!categoryId || !questionData || !answerText) {
            return res.status(400).send("Bad request. Faltan campos: 'categoryId', 'questionData' o 'answerText'.");
        }

        const requiredQuestionFields = ['texto', 'dificultad', 'puntos'];
        const missingFields = requiredQuestionFields.filter(field => !questionData[field]);

        if (missingFields.length > 0) {
            return res.status(400).send(`Bad request. Faltan atributos en la pregunta: ${missingFields.join(', ')}`);
        }

        try {
            const newQuestion = await dataHandler.addQuestion(categoryId, questionData, answerText);
            return res.status(201).json({ 
                message: "Pregunta y respuesta creadas exitosamente.", 
                data: newQuestion 
            });
        } catch (e) {
            return res.status(400).send(`Bad request: ${e.message || 'No se pudo crear la pregunta'}`);
        }
    });

// Actualizar o Eliminar una pregunta
router.route('/questions/:id')
    .put(verifyToken, requireAdmin, async (req, res) => {
        const id = req.params.id;
        const questionData = req.body; 

        if (Object.keys(questionData).length === 0) {
            return res.status(400).send("Bad request. Debe proporcionar al menos un campo para actualizar.");
        }

        try {
            const updatedQuestion = await dataHandler.updateQuestion(id, questionData);
            return res.status(200).json({ 
                message: "Pregunta actualizada exitosamente.", 
                data: updatedQuestion 
            });
        } catch (e) {
            return res.status(400).send(`Bad request: ${e.message || 'No se pudo actualizar la pregunta'}`);
        }
    })
    
    .delete(async (req, res) => {
        const id = req.params.id;

        try {
            const deletedQuestion = await dataHandler.deleteQuestion(id);
            return res.status(200).json({ 
                message: "Pregunta y sus respuestas asociadas eliminadas exitosamente.", 
                data: deletedQuestion 
            });
        } catch (e) {
            return res.status(404).send(`Bad request: ${e.message || 'No se pudo eliminar la pregunta'}`);
        }
    });

module.exports = router;