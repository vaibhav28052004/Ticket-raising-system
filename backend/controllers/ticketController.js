const db = require('../db');

// 1. Employee raises a ticket
exports.createTicket = async (req, res) => {
  try {
    const { issue_type, ticket_type, description, image_url } = req.body;
    const global_id = req.user.global_id;

    console.log(`global id is ${global_id}`)

    await db.query(
      'INSERT INTO tickets (global_id, issue_type, ticket_type, description, image_url) VALUES (?, ?, ?, ?, ?)',
      [global_id, issue_type, ticket_type, description, image_url]
    );
    res.status(201).json({ message: 'Ticket created' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};


//2.Viewmy ticket
exports.getMyTickets = async (req, res) => {
  try {
    const [tickets] = await db.query(
      'SELECT * FROM tickets WHERE global_id = ?',
      [req.user.global_id]
    );
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// 3. Maintainer views all tickets
exports.getAllTickets = async (req, res) => {
  try {
    const [tickets] = await db.query('SELECT * FROM tickets');
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// 4. Maintainer updates ticket status
exports.updateTicketStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const updated_by = req.user.global_id;


    const [result] = await db.query(
      'UPDATE tickets SET status = ?, updated_by = ? WHERE id = ?',
      [status, updated_by, id]
    );


    res.json({ message: 'Ticket status updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};


// 5. Admin views all with user info
exports.getTicketsWithUserInfo = async (req, res) => {
  try {
    const [tickets] = await db.query(`
      SELECT t.*, u.email AS employee_email, m.email AS updated_by_email
      FROM tickets t
      LEFT JOIN users u ON t.global_id = u.global_id
      LEFT JOIN users m ON t.updated_by = m.global_id
    `);
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// 6. Admin deletes ticket
exports.deleteTicket = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM tickets WHERE id = ?', [id]);
    res.json({ message: 'Ticket deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};
