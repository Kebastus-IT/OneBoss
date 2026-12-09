import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
    },
    // select: false keeps the hash out of every query unless asked for with .select('+passwordHash')
    passwordHash: {
        type: String,
        required: true,
        select: false,
    },
}, { timestamps: true });

// What the client is allowed to see about a user
UserSchema.methods.toPublic = function () {
    return {
        id: this.id,
        username: this.username,
        email: this.email,
        createdAt: this.createdAt,
    };
};

export default mongoose.model('User', UserSchema);
