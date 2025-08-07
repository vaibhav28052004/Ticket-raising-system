const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

// Register controller
exports.register = async (req, res) => {
  try {
    const { first_name,last_name,global_id,email, phone, department, user_type, password, confirmPassword } = req.body;
    // Validation
    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password)) {
      return res.status(400).json({ message: 'Password must be at least 8 characters with uppercase, lowercase, and number' });
    }

    // Check if user exists
    const [existing] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }
    

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    await db.query(
      'INSERT INTO users (first_name,last_name,global_id,email, phone, department, user_type, password) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [first_name,last_name,global_id, email, phone, department, user_type, hashedPassword]
    );

    // Get new user
    const [newUser] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    
    
    // Create JWT token
    const token = jwt.sign(
      { global_id: newUser[0].global_id, user_type: newUser[0].user_type },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    


    res.status(201).json({ 
      message: 'User registered successfully',
      token,
      user_type: newUser[0].user_type
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Login controller
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Find user
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check password
    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Create JWT
    const token = jwt.sign(
      { global_id: user.global_id, user_type: user.user_type },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

   

    res.json({ token, user_type: user.user_type });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Forgot password controller
exports.initiatePasswordReset = async (req, res) => {
  try {
    const { email } = req.body;

    // Get user info
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(404).json({ message: 'No account found with this email id' });
    }

    const user = users[0];
    const { global_id, phone } = user;

    const otp = crypto.randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    await db.query(
      'INSERT INTO password_resets (global_id, email, phone, otp, expires_at) VALUES (?, ?, ?, ?, ?)',
      [global_id, email, phone, otp, expiresAt]
    );

    console.log(`OTP for ${email}: ${otp}`);




    res.json({ message: 'OTP sent to your registered email id' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Reset password controller
exports.verifyOtpAndResetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword, confirmPassword } = req.body;

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(newPassword)) {
      return res.status(400).json({ message: 'Password must be at least 8 characters with uppercase, lowercase, and number' });
    }

    const [otpRecords] = await db.query(
      'SELECT * FROM password_resets WHERE email = ? AND otp = ? AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
      [email, otp]
    );

    if (otpRecords.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await db.query('UPDATE users SET password = ? WHERE email = ?', [hashedPassword, email]);
    await db.query('DELETE FROM password_resets WHERE email = ?', [email]);

    res.json({ message: 'Password reset successful' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
