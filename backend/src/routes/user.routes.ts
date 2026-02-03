import { Router } from 'express';
import { query } from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';

const router = Router();

// Get user profile
router.get('/:id/profile', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT id, username, full_name, bio, avatar_url, city, state, 
              is_premium, created_at
       FROM users WHERE id = $1 AND deleted_at IS NULL`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError('User not found', 404);
    }

    // Get user stats
    const statsResult = await query(
      `SELECT 
        (SELECT COUNT(*) FROM stories WHERE author_id = $1 AND status = 'approved') as stories_count,
        (SELECT COUNT(*) FROM book_listings WHERE seller_id = $1) as books_count,
        (SELECT COUNT(*) FROM art_submissions WHERE artist_id = $1 AND status = 'approved') as art_count`,
      [id]
    );

    res.json({
      success: true,
      data: {
        user: result.rows[0],
        stats: statsResult.rows[0],
      },
    });
  } catch (error) {
    next(error);
  }
});

// Update user profile
router.put('/me', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { bio, avatarUrl, city, state } = req.body;
    const userId = req.user!.id;

    const result = await query(
      `UPDATE users 
       SET bio = COALESCE($1, bio),
           avatar_url = COALESCE($2, avatar_url),
           city = COALESCE($3, city),
           state = COALESCE($4, state),
           updated_at = NOW()
       WHERE id = $5
       RETURNING id, username, full_name, bio, avatar_url, city, state, updated_at`,
      [bio, avatarUrl, city, state, userId]
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: result.rows[0] },
    });
  } catch (error) {
    next(error);
  }
});

// Get user's stories
router.get('/:id/stories', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    const result = await query(
      `SELECT s.*, 
              json_build_object('id', u.id, 'username', u.username, 'fullName', u.full_name, 'avatarUrl', u.avatar_url) as author
       FROM stories s
       JOIN users u ON s.author_id = u.id
       WHERE s.author_id = $1 AND s.status = 'approved'
       ORDER BY s.created_at DESC
       LIMIT $2 OFFSET $3`,
      [id, limit, offset]
    );

    res.json({
      success: true,
      data: { stories: result.rows },
    });
  } catch (error) {
    next(error);
  }
});

export { router as userRoutes };
