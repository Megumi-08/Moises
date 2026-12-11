import mongoose from 'mongoose';
import bcrypt from 'bcryptjs'; // 👉 Added so we can verify the Current Password!

// 1. Blueprint for Addresses
const addressSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  streetAddress: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  zipCode: { type: String, required: true },
  phone: { type: String, required: true },
});

// 2. Blueprint for Payment Cards
const paymentSchema = new mongoose.Schema({
  nameOnCard: { type: String, required: true },
  cardNumber: { type: String, required: true },
  expiryDate: { type: String, required: true },
  cvv: { type: String, required: true },
});

// 3. The Master User Schema (Upgraded!)
const userSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true 
  },
  email: { 
    type: String, 
    required: true, 
    unique: true 
  },
  password: { 
    type: String, 
    required: true 
  },
  role: {
    type: String,
    required: true,
    default: 'customer', 
  },
  phone: { 
    type: String, 
    default: '' 
  },
  // 👉 NEW: This tells MongoDB to expect an array of addresses and cards!
  addresses: [addressSchema],       
  paymentMethods: [paymentSchema],  
}, {
  timestamps: true 
});

// 👉 NEW: Security Method to check if the entered password matches the database
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// 👉 THE FIX: Removed the 'next' parameter. Modern Mongoose uses pure async/await!
userSchema.pre('save', async function () {
  // If the password wasn't changed (like when adding an address), just return!
  if (!this.isModified('password')) {
    return; 
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

const User = mongoose.model('User', userSchema);

export default User;