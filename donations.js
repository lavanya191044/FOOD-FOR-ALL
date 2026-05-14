const express = require('express');
const router = express.Router();
const pool = require('./db');
const jwt = require('jsonwebtoken');

function verifyAdmin(req, res, next) {
  try {
    const auth = req.headers.authorization || req.headers['x-admin-token'];
    console.log('verifyAdmin auth header:', auth && auth.substring ? auth.substring(0,80) : auth);
    if (!auth) return res.status(401).json({ status: 'error', message: 'Missing admin token' });
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : auth;
    jwt.verify(token, process.env.JWT_SECRET || '');
    return next();
  } catch (err) {
    console.warn('verifyAdmin error:', err && err.message);
    return res.status(401).json({ status: 'error', message: 'Invalid admin token' });
  }
}

// Get pending donations (admin view)
router.get('/donations/pending', verifyAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT d.*, o.name AS orphanage_name
       FROM donations d
       LEFT JOIN orphanages o ON d.orphanage_id = o.id
       WHERE d.status = 'pending'
       ORDER BY d.created_at DESC`);
    res.json({ status: 'success', donations: rows });
  } catch (err) {
    console.error('Error fetching pending donations:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch pending donations' });
  }
});

// Approve a donation and optionally assign to an orphanage
router.post('/donations/:id/approve', verifyAdmin, async (req, res) => {
  const donationId = parseInt(req.params.id, 10);
  const { orphanage_id } = req.body || {};
  if (!donationId) return res.status(400).json({ status: 'error', message: 'Invalid donation id' });

  try {
    const [result] = await pool.query(
      'UPDATE donations SET status = ?, orphanage_id = ?, updated_at = NOW() WHERE id = ? AND status = ?',
      ['approved', orphanage_id || null, donationId, 'pending']
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ status: 'error', message: 'Donation not found or not pending' });
    }

    const [rows] = await pool.query('SELECT d.*, o.name AS orphanage_name FROM donations d LEFT JOIN orphanages o ON d.orphanage_id = o.id WHERE d.id = ?', [donationId]);
    res.json({ status: 'success', donation: rows[0] });
  } catch (err) {
    console.error('Error approving donation:', err);
    res.status(500).json({ status: 'error', message: 'Failed to approve donation' });
  }
});

// Reject a donation
router.post('/donations/:id/reject', verifyAdmin, async (req, res) => {
  const donationId = parseInt(req.params.id, 10);
  if (!donationId) return res.status(400).json({ status: 'error', message: 'Invalid donation id' });

  try {
    const [result] = await pool.query(
      'UPDATE donations SET status = ?, updated_at = NOW() WHERE id = ? AND status = ?',
      ['rejected', donationId, 'pending']
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ status: 'error', message: 'Donation not found or not pending' });
    }

    res.json({ status: 'success', message: 'Donation rejected' });
  } catch (err) {
    console.error('Error rejecting donation:', err);
    res.status(500).json({ status: 'error', message: 'Failed to reject donation' });
  }
});

// List orphanages (for assignment dropdown)
router.get('/orphanages', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name, address, contact_email, contact_phone FROM orphanages ORDER BY name');
    res.json({ status: 'success', orphanages: rows });
  } catch (err) {
    console.error('Error fetching orphanages:', err);
    res.status(500).json({ status: 'error', message: 'Failed to fetch orphanages' });
  }
});

// Create a donation (submitted by donor) -> goes to admin as pending
router.post('/donations', async (req, res) => {
  const { donor_name, donor_email, donor_phone, food_description, quantity, preferred_pickup } = req.body || {};
  if (!donor_name || !donor_email) return res.status(400).json({ status: 'error', message: 'Missing donor_name or donor_email' });
  try {
    const [result] = await pool.query(
      'INSERT INTO donations (donor_name, donor_email, donor_phone, food_description, quantity, preferred_pickup, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [donor_name, donor_email, donor_phone || null, food_description || null, quantity || null, preferred_pickup || null, 'pending']
    );
    const [rows] = await pool.query('SELECT * FROM donations WHERE id = ?', [result.insertId]);
    res.status(201).json({ status: 'success', donation: rows[0] });
  } catch (err) {
    console.error('Error creating donation:', err);
    res.status(500).json({ status: 'error', message: 'Failed to create donation' });
  }
});

// Create a scheduled donation (donor picks orphanage & time)
router.post('/scheduled_donations', async (req, res) => {
  const { donor_name, donor_email, donor_phone, orphanage_id, scheduled_for, details } = req.body || {};
  if (!donor_name || !donor_email || !orphanage_id || !scheduled_for) return res.status(400).json({ status: 'error', message: 'Missing required fields' });
  try {
    const [result] = await pool.query(
      'INSERT INTO scheduled_donations (donor_name, donor_email, donor_phone, orphanage_id, scheduled_for, details, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [donor_name, donor_email, donor_phone || null, orphanage_id, scheduled_for, details || null, 'pending']
    );
    const [rows] = await pool.query('SELECT * FROM scheduled_donations WHERE id = ?', [result.insertId]);
    res.status(201).json({ status: 'success', scheduled: rows[0] });
  } catch (err) {
    console.error('Error creating scheduled donation:', err);
    res.status(500).json({ status: 'error', message: 'Failed to create scheduled donation' });
  }
});

module.exports = router;
