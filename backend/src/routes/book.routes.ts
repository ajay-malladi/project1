import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';

const router = Router();

// Get book listings with filters
router.get('/listings', async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 12,
      city,
      listingType,
      condition,
      query: searchQuery,
      lat,
      lng,
      radius = 10, // km
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);
    
    let whereClause = 'WHERE bl.status = \'available\'';
    const params: any[] = [];
    let paramIndex = 1;

    if (city) {
      whereClause += ` AND bl.city ILIKE $${paramIndex}`;
      params.push(`%${city}%`);
      paramIndex++;
    }

    if (listingType) {
      whereClause += ` AND bl.listing_type = $${paramIndex}`;
      params.push(listingType);
      paramIndex++;
    }

    if (condition) {
      whereClause += ` AND bl.condition = $${paramIndex}`;
      params.push(condition);
      paramIndex++;
    }

    if (searchQuery) {
      whereClause += ` AND (COALESCE(b.title, bl.custom_title) ILIKE $${paramIndex} OR COALESCE(b.author, bl.custom_author) ILIKE $${paramIndex + 1})`;
      params.push(`%${searchQuery}%`, `%${searchQuery}%`);
      paramIndex += 2;
    }

    // Location-based search
    if (lat && lng) {
      whereClause += ` AND (6371 * acos(cos(radians($${paramIndex})) * cos(radians(bl.latitude)) * cos(radians(bl.longitude) - radians($${paramIndex + 1})) + sin(radians($${paramIndex})) * sin(radians(bl.latitude)))) <= $${paramIndex + 2}`;
      params.push(lat, lng, radius);
      paramIndex += 3;
    }

    params.push(limit, offset);

    const result = await query(
      `SELECT bl.*, 
              COALESCE(b.title, bl.custom_title) as title,
              COALESCE(b.author, bl.custom_author) as author,
              COALESCE(b.cover_image_url, bl.custom_cover_url) as cover_image_url,
              json_build_object('id', u.id, 'username', u.username, 'fullName', u.full_name, 'avatarUrl', u.avatar_url) as seller
       FROM book_listings bl
       LEFT JOIN books b ON bl.book_id = b.id
       JOIN users u ON bl.seller_id = u.id
       ${whereClause}
       ORDER BY bl.created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      params
    );

    res.json({
      success: true,
      data: { listings: result.rows },
    });
  } catch (error) {
    next(error);
  }
});

// Get single listing
router.get('/listings/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT bl.*, 
              COALESCE(b.title, bl.custom_title) as title,
              COALESCE(b.author, bl.custom_author) as author,
              COALESCE(b.description, bl.custom_description) as description,
              COALESCE(b.cover_image_url, bl.custom_cover_url) as cover_image_url,
              b.page_count, b.publisher, b.publication_year,
              json_build_object('id', u.id, 'username', u.username, 'fullName', u.full_name, 'avatarUrl', u.avatar_url, 'city', u.city) as seller
       FROM book_listings bl
       LEFT JOIN books b ON bl.book_id = b.id
       JOIN users u ON bl.seller_id = u.id
       WHERE bl.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new AppError('Listing not found', 404);
    }

    // Increment view count
    await query('UPDATE book_listings SET view_count = view_count + 1 WHERE id = $1', [id]);

    res.json({
      success: true,
      data: { listing: result.rows[0] },
    });
  } catch (error) {
    next(error);
  }
});

// Create listing
router.post('/listings', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const {
      bookId,
      customTitle,
      customAuthor,
      customDescription,
      listingType,
      condition,
      conditionNotes,
      price,
      locality,
    } = req.body;
    const sellerId = req.user!.id;

    if (!listingType || !condition) {
      throw new AppError('Listing type and condition are required', 400);
    }

    if (!bookId && (!customTitle || !customAuthor)) {
      throw new AppError('Either bookId or custom title/author is required', 400);
    }

    // Get seller's city
    const userResult = await query('SELECT city FROM users WHERE id = $1', [sellerId]);
    const city = userResult.rows[0]?.city;

    const listingId = uuidv4();

    const result = await query(
      `INSERT INTO book_listings (
        id, seller_id, book_id, custom_title, custom_author, custom_description,
        listing_type, condition, condition_notes, price, city, locality, expires_at, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW() + INTERVAL '30 days', NOW())
      RETURNING *`,
      [listingId, sellerId, bookId, customTitle, customAuthor, customDescription,
       listingType, condition, conditionNotes, price, city, locality]
    );

    res.status(201).json({
      success: true,
      message: 'Listing created successfully',
      data: { listing: result.rows[0] },
    });
  } catch (error) {
    next(error);
  }
});

// Get all books (for recommendations)
router.get('/', async (req, res, next) => {
  try {
    const { page = 1, limit = 12, category, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (category) {
      whereClause += ` AND category = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }

    if (search) {
      whereClause += ` AND (title ILIKE $${paramIndex} OR author ILIKE $${paramIndex + 1})`;
      params.push(`%${search}%`, `%${search}%`);
      paramIndex += 2;
    }

    params.push(limit, offset);

    const result = await query(
      `SELECT * FROM books ${whereClause} ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      params
    );

    res.json({
      success: true,
      data: { books: result.rows },
    });
  } catch (error) {
    next(error);
  }
});

// Get featured book
router.get('/featured', async (req, res, next) => {
  try {
    const result = await query(
      `SELECT b.*, 
              COALESCE(json_agg(r.*) FILTER (WHERE r.id IS NOT NULL), '[]') as reviews
       FROM books b
       LEFT JOIN book_reviews r ON b.id = r.book_id
       WHERE b.is_featured = true AND b.featured_week_start <= NOW() AND b.featured_week_start + INTERVAL '7 days' > NOW()
       GROUP BY b.id
       LIMIT 1`
    );

    res.json({
      success: true,
      data: { book: result.rows[0] || null },
    });
  } catch (error) {
    next(error);
  }
});

export { router as bookRoutes };
