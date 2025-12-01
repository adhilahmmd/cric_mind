import mongoose from 'mongoose';

export async function connectDB(uri) {
  if (!uri) {
    console.error('Missing MONGODB_URI');
    process.exit(1);
  }
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
      socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
    });
    console.log('✅ MongoDB connected successfully');
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    console.error('Connection string:', uri.replace(/\/\/.*@/, '//***:***@')); // Hide credentials
    process.exit(1);
  }
}
