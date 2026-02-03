import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/database';
import { authenticate, AuthRequest, optionalAuth } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';

const router = Router();

// Get all stories with filters
router.get('/', optionalAuth, async (req: AuthRequest, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      addictionType, 
      tag,
      sortBy = 'newest' 
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);
    
    let whereClause = 'WHERE s.status = \'approved\'';
    const params: any[] = [];
    let paramIndex = 1;

    if (addictionType) {
      whereClause += ` AND s.addiction_type = $${paramIndex}`;
      params.push(addictionType);
      paramIndex++;
    }

    if (tag) {
      whereClause += ` AND EXISTS (SELECT 1 FROM story_tag_mappings stm 
        JOIN story_tags st ON stm.tag_id = st.id 
        WHERE stm.story_id = s.id AND st.name = $${paramIndex})`;
      params.push(tag);
      paramIndex++;
    }

    let orderBy = 's.created_at DESC';
    if (sortBy === 'popular') {
      orderBy = 's.upvote_count DESC';
    } else if (sortBy === 'featured') {
      whereClause += ' AND s.is_featured = true';
    }

    params.push(limit, offset);

    const result = await query(
      `SELECT s.*, 
              json_build_object('id', u.id, 'username', u.username, 'fullName', u.full_name, 'avatarUrl', u.avatar_url, 'isAnonymous', s.is_anonymous) as author,
              COALESCE(json_agg(DISTINCT st.name) FILTER (WHERE st.name IS NOT NULL), '[]') as tags
       FROM stories s
       JOIN users u ON s.author_id = u.id
       LEFT JOIN story_tag_mappings stm ON s.id = stm.story_id
       LEFT JOIN story_tags st ON stm.tag_id = st.id
       ${whereClause}
       GROUP BY s.id, u.id
       ORDER BY ${orderBy}
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      params
    );

    res.json({
      success: true,
      data: { stories: result.rows },
    });
  } catch (error) {
    next(error);
  }
});

// Get featured story
router.get('/featured', async (req, res, next) => {
  try {
    const result = await query(
      `SELECT s.*, 
              json_build_object('id', u.id, 'username', u.username, 'fullName', u.full_name, 'avatarUrl', u.avatar_url) as author
       FROM stories s
       JOIN users u ON s.author_id = u.id
       WHERE s.is_featured = true AND s.featured_until > NOW()
       ORDER BY s.featured_at DESC
       LIMIT 1`
    );

    res.json({
      success: true,
      data: { story: result.rows[0] || null },
    });
  } catch (error) {
    next(error);
  }
});

// Get single story
router.get('/:id', optionalAuth, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    // Increment view count
    await query('UPDATE stories SET view_count = view_count + 1 WHERE id = $1', [id]);

    const result = await query(
      `SELECT s.*, 
              json_build_object('id', u.id, 'username', u.username, 'fullName', u.full_name, 'avatarUrl', u.avatar_url) as author,
              COALESCE(json_agg(DISTINCT st.name) FILTER (WHERE st.name IS NOT NULL), '[]') as tags
       FROM stories s
       JOIN users u ON s.author_id = u.id
       LEFT JOIN story_tag_mappings stm ON s.id = stm.story_id
       LEFT JOIN story_tags st ON stm.tag_id = st.id
       WHERE s.id = $1 AND s.status = 'approved'
       GROUP BY s.id, u.id`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError('Story not found', 404);
    }

    // Check if user has reacted
    let userReaction = null;
    if (req.user) {
      const reactionResult = await query(
        'SELECT reaction_type FROM story_reactions WHERE story_id = $1 AND user_id = $2',
        [id, req.user.id]
      );
      userReaction = reactionResult.rows[0]?.reaction_type;
    }

    res.json({
      success: true,
      data: { 
        story: { ...result.rows[0], userReaction },
      },
    });
  } catch (error) {
    next(error);
  }
});

// Create story
router.post('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { title, content, addictionType, tags, isAnonymous } = req.body;
    const authorId = req.user!.id;

    if (!title || !content || !addictionType) {
      throw new AppError('Title, content, and addiction type are required', 400);
    }

    const storyId = uuidv4();
    const excerpt = content.substring(0, 200) + (content.length > 200 ? '...' : '');

    const result = await query(
      `INSERT INTO stories (id, author_id, title, content, excerpt, addiction_type, is_anonymous, status, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', NOW())
       RETURNING *`,
      [storyId, authorId, title, content, excerpt, addictionType, isAnonymous || false]
    );

    // Add tags if provided
    if (tags && Array.isArray(tags)) {
      for (const tagName of tags) {
        // Get or create tag
        let tagResult = await query('SELECT id FROM story_tags WHERE name = $1', [tagName]);
        let tagId;
        
        if (tagResult.rows.length === 0) {
          tagResult = await query(
            'INSERT INTO story_tags (id, name) VALUES ($1, $2) RETURNING id',
            [uuidv4(), tagName]
          );
        }
        
        tagId = tagResult.rows[0].id;
        
        await query(
          'INSERT INTO story_tag_mappings (story_id, tag_id) VALUES ($1, $2)',
          [storyId, tagId]
        );
      }
    }

    res.status(201).json({
      success: true,
      message: 'Story submitted for review',
      data: { story: result.rows[0] },
    });
  } catch (error) {
    next(error);
  }
});

// Add reaction to story
router.post('/:id/reactions', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const { reactionType = 'upvote' } = req.body;
    const userId = req.user!.id;

    // Check if already reacted
    const existing = await query(
      'SELECT * FROM story_reactions WHERE story_id = $1 AND user_id = $2',
      [id, userId]
    );

    if (existing.rows.length > 0) {
      // Remove reaction (toggle)
      await query(
        'DELETE FROM story_reactions WHERE story_id = $1 AND user_id = $2',
        [id, userId]
      );
      
      await query(
        'UPDATE stories SET upvote_count = upvote_count - 1 WHERE id = $1',
        [id]
      );

      res.json({
        success: true,
        message: 'Reaction removed',
        data: { reacted: false },
      });
    } else {
      // Add reaction
      await query(
        'INSERT INTO story_reactions (id, story_id, user_id, reaction_type) VALUES ($1, $2, $3, $4)',
        [uuidv4(), id, userId, reactionType]
      );
      
      await query(
        'UPDATE stories SET upvote_count = upvote_count + 1 WHERE id = $1',
        [id]
      );

      res.json({
        success: true,
        message: 'Reaction added',
        data: { reacted: true },
      });
    }
  } catch (error) {
    next(error);
  }
});

// Get story comments
router.get('/:id/comments', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT c.*, 
              json_build_object('id', u.id, 'username', u.username, 'fullName', u.full_name, 'avatarUrl', u.avatar_url) as author
       FROM story_comments c
       JOIN users u ON c.author_id = u.id
       WHERE c.story_id = $1 AND c.deleted_at IS NULL AND c.parent_id IS NULL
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
    const { content, parentId } = req.body;
    const authorId = req.user!.id;

    if (!content) {
      throw new AppError('Comment content is required', 400);
    }

    const commentId = uuidv4();
    
    const result = await query(
      `INSERT INTO story_comments (id, story_id, author_id, parent_id, content, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING *`,
      [commentId, id, authorId, parentId || null, content]
    );

    // Update comment count
    await query(
      'UPDATE stories SET comment_count = comment_count + 1 WHERE id = $1',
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

export { router as storyRoutes };
