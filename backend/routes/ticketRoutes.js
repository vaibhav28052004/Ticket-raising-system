const express = require('express');
const router = express.Router();
const ticketController = require('../controllers/ticketController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

// Employee
router.post('/', authenticate, authorize(['employee']), ticketController.createTicket);
router.get('/my', authenticate, authorize(['employee']), ticketController.getMyTickets);

// Maintainer
router.get('/all', authenticate, authorize(['maintainer']), ticketController.getAllTickets);
router.put('/:id/status', authenticate, authorize(['maintainer']), ticketController.updateTicketStatus);

// Admin
router.get('/admin/all', authenticate, authorize(['admin']), ticketController.getTicketsWithUserInfo);
router.delete('/admin/:id', authenticate, authorize(['admin']), ticketController.deleteTicket);

module.exports = router;
