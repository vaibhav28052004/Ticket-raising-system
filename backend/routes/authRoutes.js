const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController'); // Import the controller module

// Use the controller methods directly
router.post('/register', authController.register);
router.post('/login', authController.login);

router.post('/forgot-password', authController.initiatePasswordReset);
router.post('/reset-password', authController.verifyOtpAndResetPassword);



module.exports = router;