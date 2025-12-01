import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config({ path: '../.env' });

const testConnection = async () => {
  const uri = process.env.MONGODB_URI;
  console.log('Testing connection to:', uri.replace(/\/\/.*@/, '//***:***@'));
  
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log('✅ Connection successful!');
    
    // Test creating a simple document
    const testSchema = new mongoose.Schema({ test: String });
    const TestModel = mongoose.model('Test', testSchema);
    
    const doc = new TestModel({ test: 'Hello MongoDB!' });
    await doc.save();
    console.log('✅ Write test successful!');
    
    await TestModel.deleteOne({ _id: doc._id });
    console.log('✅ Delete test successful!');
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    
    // Provide troubleshooting tips
    console.log('\n🔧 Troubleshooting tips:');
    console.log('1. Check if your MongoDB Atlas cluster is running');
    console.log('2. Verify your IP is whitelisted in Network Access');
    console.log('3. Ensure your username/password are correct');
    console.log('4. Try connecting from MongoDB Compass with the same string');
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

testConnection();
