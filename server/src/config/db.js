import mongoose from 'mongoose';

export default async function connectDB() {
    try {
        // MONGODB_DB picks the database; without it, the one named in MONGO_URI.
        // With neither, MongoDB quietly uses "test".
        await mongoose.connect(process.env.MONGO_URI, { dbName: process.env.MONGODB_DB });
        console.log(`MongoDB connected: ${mongoose.connection.name}`);
    } catch (err) {
        console.error('MongoDB connection failed:', err.message);
        process.exit(1);
    }
}
