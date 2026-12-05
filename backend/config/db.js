const mongoose = require("mongoose");

let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGO_URI)
      .then((conn) => {
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        return conn;
      })
      .catch((error) => {
        connectionPromise = null;
        console.error("MongoDB Connection Failed:", error.message);
        if (!process.env.VERCEL) {
          process.exit(1);
        }
        throw error;
      });
  }

  return connectionPromise;
};

module.exports = connectDB;
