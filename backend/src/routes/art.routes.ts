import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/database';
import { authenticate, AuthRequest, optionalAuth } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';

const router = Router();

// Get art submissions with filters
router.get('/', optionalAuth, async (req: AuthRequest, res, next) => {
  try {
    const {
      page = 1,
      limit = 12,
      artType,
      category,
      featured,
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);
    
    let whereClause = 'WHERE a.status = \'approved\'';
    const params: any[] = [];
    let paramIndex = 1;

    if (artType) {
      whereClause += ` AND a.art_type = $${paramIndex}`;
      params.push(artType);
      paramIndex++;
    }

    if (category) {
      whereClause += ` AND a.category = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }

    if (featured === 'true') {
      whereClause += ` AND a.is_featured = true`;
    }

    params.push(limit, offset);

    const result = await query(
      `SELECT a.*, 
              json_build_object('id', u.id, 'username', u.username, 'fullName', u.full_name, 'avatarUrl', u.avatar_url) as artist
       FROM art_submissions a
       JOIN users u ON a.artist_id = u.id
       ${whereClause}
       ORDER BY a.created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      params
    );

    res.json({
      success: true,
      data: { art: result.rows },
    });
  } catch (error) {
    next(error);
  }
});

// Get featured artist
router.get('/featured-artist', async (req, res, next) => {
  try {
    const result = await query(
      `SELECT a.*, u.full_name as artist_name, u.username, u.avatar_url, u.bio
       FROM art_submissions a
       JOIN users u ON a.artist_id = u.id
       WHERE a.is_featured = true AND a.featured_month = DATE_TRUNC('month', NOW())
       ORDER BY a.like_count DESC
       LIMIT 1`
    );

    res.json({
      success: true,
      data: { artist: result.rows[0] || null },
    });
  } catch (error) {
    next(error);
  }
});

// Get single art submission
router.get('/:id', optionalAuth, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    // Increment view count
    await query('UPDATE art_submissions SET view_count = view_count + 1 WHERE id = $1', [id]);

    const result = await query(
      `SELECT a.*, 
              json_build_object('id', u.id, 'username', u.username, 'fullName', u.full_name, 'avatarUrl', u.avatar_url, 'bio', u.bio) as artist
       FROM art_submissions a
       JOIN users u ON a.artist_id = u.id
       WHERE a.id = $1 AND a.status = 'approved'`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError('Artwork not found', 404);
    }

    res.json({
      success: true,
      data: { art: result.rows[0] },
    });
  } catch (error) {
    next(error);
  }
});

// Create art submission
router.post('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const {
      title,
      description,
      artType,
      category,
      mediaUrl,
      thumbnailUrl,
      mediaType,
      writtenContent,
      duration,
    } = req.body;
    const artistId = req.user!.id;

    if (!title || !artType || !category || !mediaUrl || !mediaType) {
      throw new AppError('Title, art type, category, media URL, and media type are required', 400);
    }

    // Validate art type
    const validArtTypes = ['music', 'dance', 'writing', 'visual_art', 'photography'];
    if (!validArtTypes.includes(artType)) {
      throw new AppError('Invalid art type', 400);
    }

    // Validate category
    const validCategories = ['inspiring', 'thought_provoking', 'joyful', 'healing'];
    if (!validCategories.includes(category)) {
      throw new AppError('Invalid category', 400);
    }

    const wordCount = writtenContent ? writtenContent.split(/\s+/).length : null;

    const artId = uuidv4();

    const result = await query(
      `INSERT INTO art_submissions (
        id, artist_id, title, description, art_type, category,
        media_url, thumbnail_url, media_type, written_content, word_count, duration,
        status, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'pending_review', NOW())
      RETURNING *`,
      [artId, artistId, title, description, artType, category,
       mediaUrl, thumbnailUrl, mediaType, writtenContent, wordCount, duration]
    );

    res.status(201).json({
      success: true,
      message: 'Art submission received and is pending review',
      data: { art: result.rows[0] },
    });
  } catch (error) {
    next(error);
  }
});

// Like/unlike art
router.post('/:id/like', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    // Check if already liked (using a simple likes table)
    const existing = await query(
      'SELECT * FROM art_likes WHERE art_id = $1 AND user_id = $2',
      [id, userId]
    );

    if (existing.rows.length > 0) {
      // Unlike
      await query('DELETE FROM art_likes WHERE art_id = $1 AND user_id = $2', [id, userId]);
      await query('UPDATE art_submissions SET like_count = like_count - 1 WHERE id = $1', [id]);

      res.json({
        success: true,
        message: 'Like removed',
        data: { liked: false },
      });
    } else {
      // Like
      await query(
        'INSERT INTO art_likes (id, art_id, user_id, created_at) VALUES ($1, $2, $3, NOW())',
        [uuidv4(), id, userId]
      );
      await query('UPDATE art_submissions SET like_count = like_count + 1 WHERE id = $1', [id]);

      res.json({
        success: true,
        message: 'Like added',
        data: { liked: true },
      });
    }
  } catch (error) {
    next(error);
  }
});

// Get art comments
router.get('/:id/comments', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT c.*, 
              json_build_object('id', u.id, 'username', u.username, 'fullName', u.full_name, 'avatarUrl', u.avatar_url) as author
       FROM art_comments c
       JOIN users u ON c.author_id = u.id
       WHERE c.art_id = $1 AND c.deleted_at IS NULL
       ORDER BY c.created_at DESC`,
      [id]
    );

    res.json({
      success: true,
      data: { comments: result.rows },
    });
  } catch (error) {
    next(error);
  }
});

// Add comment
router.post('/:id/comments', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const authorId = req.user!.id;

    if (!content) {
      throw new AppError('Comment content is required', 400);
    }

    const commentId = uuidv4();

    const result = await query(
      `INSERT INTO art_comments (id, art_id, author_id, content, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING *`,
      [commentId, id, authorId, content]
    );

    // Update comment count
    await query(
      'UPDATE art_submissions SET comment_count = comment_count + 1 WHERE id = $1',
      [id]
    );

    res.status(201).json({
      success: true,
      message: 'Comment added',
      data: { comment: result.rows[0] },
    });
  } catch (error) {
    next(error);
  }
});

export { router as artRoutes };
