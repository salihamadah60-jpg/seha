import mongoose from 'mongoose';

const servicecodeSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    unique: true
  }
});

const userSchema = new mongoose.Schema({
  idNumber: {
    type: String,
    required: true,
    unique: true
  },
  servicecodes: [servicecodeSchema],
  isAdmin: {
    type: Boolean,
    default: false
  },
  role: {
    type: String,
    enum: ['admin', 'user'],
    default: 'user'
  }
});

const User = mongoose.model('User', userSchema);

export default User;