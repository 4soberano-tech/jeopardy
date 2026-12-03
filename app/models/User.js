"use strict";

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: [true, 'El nombre es obligatorio'],
        trim: true,
        maxlength: [50, 'El nombre no puede superar los 50 caracteres']
    },
    apellido: { 
        type: String,
         required: true, 
         trim: true,
         maxlength: [50, 'El nombre no puede superar los 50 caracteres']
    },
    email: {
        type: String,
        required: [true, 'El email es obligatorio'],
        unique: true,          // No puede haber dos cuentas con el mismo email
        lowercase: true,       // Se guarda siempre en minúsculas
        trim: true,
        match: [/^\S+@\S+\.\S+$/, 'El email no tiene un formato válido']
    },
        password: {
        type: String,
        required: [true, 'La contraseña es obligatoria'],
        minlength: [6, 'La contraseña debe tener al menos 6 caracteres'],
        validate: {
            validator: function(value) {
                // Debe tener al menos una mayúscula
                const tieneMayuscula = /[A-Z]/.test(value);
                // Debe tener al menos un carácter especial
                const tieneEspecial = /[_!@#$%^&*(),.?":{}|<>]/.test(value);
                
                return tieneMayuscula && tieneEspecial;
            },
            message: 'La contraseña debe tener al menos una mayúscula y un carácter especial (!@#$%^&* etc.)'
        }
    },
    role: {
        type: String,
        enum: {
            values: ['user', 'admin'],
            message: 'Rol no válido'
        },
        default: 'user'        // Por defecto todos son jugadores normales
    }
}, { timestamps: true });

// Antes de guardar en mongo, se encripta la contraseña para que no se guarde como texto plano
userSchema.pre('save', async function () {
    // Si la contraseña no cambió, no se vuelve a encriptar
    if (!this.isModified('password')) return;

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Método para comparar la contraseña que escribe el usuario con la encriptada
userSchema.methods.comparePassword = function (passwordPlano) {
    return bcrypt.compare(passwordPlano, this.password);
};

module.exports = mongoose.model('User', userSchema);