import { Router, Request, Response } from 'express';
import { getDb } from '../db/database';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.get('/', authMiddleware, (req: Request, res: Response) => {
  const db = getDb();
  try {
    const rows = db.prepare(`
      SELECT f.*, e.name, e.category, e.brand, e.daily_rate, e.deposit, e.stock, e.image_url, e.description
      FROM favorites f
      JOIN equipment e ON f.equipment_id = e.id
      WHERE f.user_id = ?
      ORDER BY f.created_at DESC
    `).all(req.auth!.id);
    res.json(rows);
  } finally {
    db.close();
  }
});

router.post('/:equipmentId', authMiddleware, (req: Request, res: Response) => {
  const equipmentId = Number(req.params.equipmentId);
  const db = getDb();
  try {
    const equip = db.prepare('SELECT * FROM equipment WHERE id = ?').get(equipmentId);
    if (!equip) {
      res.status(404).json({ error: '装备不存在' });
      return;
    }
    db.prepare('INSERT OR IGNORE INTO favorites (user_id, equipment_id) VALUES (?, ?)').run(req.auth!.id, equipmentId);
    res.json({ success: true });
  } finally {
    db.close();
  }
});

router.delete('/:equipmentId', authMiddleware, (req: Request, res: Response) => {
  const equipmentId = Number(req.params.equipmentId);
  const db = getDb();
  try {
    db.prepare('DELETE FROM favorites WHERE user_id = ? AND equipment_id = ?').run(req.auth!.id, equipmentId);
    res.json({ success: true });
  } finally {
    db.close();
  }
});

router.get('/check/:equipmentId', authMiddleware, (req: Request, res: Response) => {
  const equipmentId = Number(req.params.equipmentId);
  const db = getDb();
  try {
    const row = db.prepare('SELECT id FROM favorites WHERE user_id = ? AND equipment_id = ?').get(req.auth!.id, equipmentId);
    res.json({ favorited: !!row });
  } finally {
    db.close();
  }
});

export default router;
