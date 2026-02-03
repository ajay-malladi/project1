import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/error-handler';

const router = Router();

// Get user's goals
router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const { isActive } = req.query;

    let whereClause = 'WHERE user_id = $1';
    const params: any[] = [userId];

    if (isActive === 'true') {
      whereClause += ' AND is_active = true';
    }

    const result = await query(
      `SELECT * FROM user_goals ${whereClause} ORDER BY created_at DESC`,
      params
    );

    res.json({
      success: true,
      data: { goals: result.rows },
    });
  } catch (error) {
    next(error);
  }
});

// Create goal
router.post('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const {
      goalType,
      title,
      description,
      targetValue,
      unit,
      frequency,
      startDate,
      endDate,
    } = req.body;
    const userId = req.user!.id;

    if (!goalType || !title || !targetValue || !frequency || !startDate) {
      throw new AppError('Goal type, title, target value, frequency, and start date are required', 400);
    }

    const goalId = uuidv4();

    const result = await query(
      `INSERT INTO user_goals (
        id, user_id, goal_type, title, description, target_value, current_value,
        unit, frequency, start_date, end_date, is_active, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8, $9, $10, true, NOW())
      RETURNING *`,
      [goalId, userId, goalType, title, description, targetValue, unit, frequency, startDate, endDate]
    );

    res.status(201).json({
      success: true,
      message: 'Goal created successfully',
      data: { goal: result.rows[0] },
    });
  } catch (error) {
    next(error);
  }
});

// Update goal progress
router.put('/:id/progress', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const { currentValue } = req.body;
    const userId = req.user!.id;

    // Verify goal belongs to user
    const goalResult = await query(
      'SELECT * FROM user_goals WHERE id = $1 AND user_id = $2',
      [id, userId]
    );

    if (goalResult.rows.length === 0) {
      throw new AppError('Goal not found', 404);
    }

    const goal = goalResult.rows[0];
    const isCompleted = currentValue >= goal.target_value;

    const result = await query(
      `UPDATE user_goals 
       SET current_value = $1, 
           is_completed = $2, 
           completed_at = CASE WHEN $2 = true AND completed_at IS NULL THEN NOW() ELSE completed_at END,
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [currentValue, isCompleted, id]
    );

    res.json({
      success: true,
      message: 'Progress updated',
      data: { goal: result.rows[0] },
    });
  } catch (error) {
    next(error);
  }
});

// Get daily progress
router.get('/progress/daily', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const result = await query(
      `SELECT * FROM daily_progress WHERE user_id = $1 AND date = $2`,
      [userId, targetDate]
    );

    res.json({
      success: true,
      data: { progress: result.rows[0] || null },
    });
  } catch (error) {
    next(error);
  }
});

// Update daily progress
router.post('/progress/daily', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const {
      date,
      screenTimeMinutes,
      screenTimeGoal,
      booksReadToday,
      pagesRead,
      readingMinutes,
      newConnections,
      meetupsAttended,
      artSubmissions,
      journalEntry,
      mood,
    } = req.body;

    const targetDate = date || new Date().toISOString().split('T')[0];

    // Calculate daily score (simple algorithm)
    let dailyScore = 0;
    if (screenTimeGoal && screenTimeMinutes !== undefined) {
      const screenTimeScore = Math.max(0, 100 - (screenTimeMinutes / screenTimeGoal) * 100);
      dailyScore += screenTimeScore * 0.4; // 40% weight
    }
    if (readingMinutes) {
      dailyScore += Math.min(readingMinutes / 30, 100) * 0.3; // 30% weight
    }
    if (newConnections) {
      dailyScore += Math.min(newConnections * 20, 100) * 0.2; // 20% weight
    }
    if (artSubmissions) {
      dailyScore += Math.min(artSubmissions * 10, 100) * 0.1; // 10% weight
    }

    const result = await query(
      `INSERT INTO daily_progress (
        id, user_id, date, screen_time_minutes, screen_time_goal,
        books_read_today, pages_read, reading_minutes, new_connections, meetups_attended,
        art_submissions, daily_score, journal_entry, mood, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW(), NOW())
      ON CONFLICT (user_id, date) DO UPDATE SET
        screen_time_minutes = COALESCE(EXCLUDED.screen_time_minutes, daily_progress.screen_time_minutes),
        screen_time_goal = COALESCE(EXCLUDED.screen_time_goal, daily_progress.screen_time_goal),
        books_read_today = COALESCE(EXCLUDED.books_read_today, daily_progress.books_read_today),
        pages_read = COALESCE(EXCLUDED.pages_read, daily_progress.pages_read),
        reading_minutes = COALESCE(EXCLUDED.reading_minutes, daily_progress.reading_minutes),
        new_connections = COALESCE(EXCLUDED.new_connections, daily_progress.new_connections),
        meetups_attended = COALESCE(EXCLUDED.meetups_attended, daily_progress.meetups_attended),
        art_submissions = COALESCE(EXCLUDED.art_submissions, daily_progress.art_submissions),
        daily_score = COALESCE(EXCLUDED.daily_score, daily_progress.daily_score),
        journal_entry = COALESCE(EXCLUDED.journal_entry, daily_progress.journal_entry),
        mood = COALESCE(EXCLUDED.mood, daily_progress.mood),
        updated_at = NOW()
      RETURNING *`,
      [uuidv4(), userId, targetDate, screenTimeMinutes, screenTimeGoal,
       booksReadToday, pagesRead, readingMinutes, newConnections, meetupsAttended,
       artSubmissions, Math.round(dailyScore), journalEntry, mood]
    );

    // Update reading streak if applicable
    if (readingMinutes && readingMinutes > 0) {
      await updateReadingStreak(userId, targetDate);
    }

    res.json({
      success: true,
      message: 'Daily progress updated',
      data: { progress: result.rows[0] },
    });
  } catch (error) {
    next(error);
  }
});

// Get reading streak
router.get('/streaks/reading', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;

    const result = await query(
      'SELECT * FROM reading_streaks WHERE user_id = $1',
      [userId]
    );

    res.json({
      success: true,
      data: { streak: result.rows[0] || { current_streak: 0, longest_streak: 0 } },
    });
  } catch (error) {
    next(error);
  }
});

// Get user badges
router.get('/badges', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;

    const result = await query(
      `SELECT b.*, ub.earned_at, ub.is_showcased
       FROM user_badges ub
       JOIN badges b ON ub.badge_id = b.id
       WHERE ub.user_id = $1
       ORDER BY ub.earned_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      data: { badges: result.rows },
    });
  } catch (error) {
    next(error);
  }
});

// Helper function to update reading streak
async function updateReadingStreak(userId: string, date: string) {
  const streakResult = await query(
    'SELECT * FROM reading_streaks WHERE user_id = $1',
    [userId]
  );

  const today = new Date(date);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (streakResult.rows.length === 0) {
    // Create new streak
    await query(
      `INSERT INTO reading_streaks (id, user_id, current_streak, longest_streak, last_read_date, total_books_read, total_pages_read)
       VALUES ($1, $2, 1, 1, $3, 0, 0)`,
      [uuidv4(), userId, date]
    );
  } else {
    const streak = streakResult.rows[0];
    const lastReadDate = new Date(streak.last_read_date);

    if (lastReadDate.toDateString() === yesterday.toDateString()) {
      // Continue streak
      const newStreak = streak.current_streak + 1;
      await query(
        `UPDATE reading_streaks 
         SET current_streak = $1, 
             longest_streak = GREATEST(longest_streak, $1),
             last_read_date = $2,
             updated_at = NOW()
         WHERE user_id = $3`,
        [newStreak, date, userId]
      );
    } else if (lastReadDate.toDateString() !== today.toDateString()) {
      // Reset streak
      await query(
        `UPDATE reading_streaks 
         SET current_streak = 1, 
             last_read_date = $1,
             updated_at = NOW()
         WHERE user_id = $2`,
        [date, userId]
      );
    }
  }
}

export { router as goalRoutes };
