import { query, withTransaction } from '../../db/index.ts';
import { User } from '../../types/boardmate.ts';

interface UserRow {
  id: string;
  firebase_uid: string | null;
  name: string;
  email: string;
  password_hash: string | null;
  email_verified: boolean;
  timezone: string;
  created_at: Date;
  updated_at: Date;
}

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    emailVerified: row.email_verified,
    timezone: row.timezone,
    createdAt: row.created_at.toISOString(),
  };
}

export const userRepository = {
  async findById(id: string): Promise<User | null> {
    const res = await query<UserRow>(
      `SELECT id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at
       FROM users WHERE id = $1`,
      [id]
    );
    return res.rows[0] ? mapUser(res.rows[0]) : null;
  },

  async findByEmailWithHash(email: string): Promise<(User & { passwordHash: string | null }) | null> {
    const res = await query<UserRow>(
      `SELECT id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at
       FROM users WHERE LOWER(email) = LOWER($1)`,
      [email]
    );
    if (!res.rows[0]) return null;
    return { ...mapUser(res.rows[0]), passwordHash: res.rows[0].password_hash };
  },

  async createWithDefaults(params: {
    name: string;
    email: string;
    passwordHash: string | null;
    firebaseUid?: string | null;
    emailVerified?: boolean;
    timezone?: string;
  }): Promise<User> {
    return withTransaction(async (client) => {
      const userRes = await client.query<UserRow>(
        `INSERT INTO users (name, email, password_hash, firebase_uid, email_verified, timezone)
         VALUES ($1, LOWER($2), $3, $4, $5, $6)
         RETURNING id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at`,
        [
          params.name,
          params.email,
          params.passwordHash,
          params.firebaseUid || null,
          Boolean(params.emailVerified),
          params.timezone || 'Asia/Kolkata',
        ]
      );
      const user = userRes.rows[0];

      await client.query(
        `INSERT INTO student_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
        [user.id]
      );
      await client.query(
        `INSERT INTO user_settings (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
        [user.id]
      );
      await client.query(
        `INSERT INTO study_streaks (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
        [user.id]
      );

      return mapUser(user);
    });
  },

  async upsertFromFirebase(params: {
    firebaseUid: string;
    email: string;
    name: string;
    emailVerified: boolean;
  }): Promise<User> {
    return withTransaction(async (client) => {
      const existingByUid = await client.query<UserRow>(
        `SELECT id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at
         FROM users WHERE firebase_uid = $1`,
        [params.firebaseUid]
      );
      if (existingByUid.rows[0]) {
        return mapUser(existingByUid.rows[0]);
      }

      const existingByEmail = await client.query<UserRow>(
        `SELECT id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at
         FROM users WHERE LOWER(email) = LOWER($1)`,
        [params.email]
      );

      let user: UserRow;
      if (existingByEmail.rows[0]) {
        const updated = await client.query<UserRow>(
          `UPDATE users SET firebase_uid = $1, email_verified = $2, updated_at = NOW()
           WHERE id = $3
           RETURNING id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at`,
          [params.firebaseUid, params.emailVerified, existingByEmail.rows[0].id]
        );
        user = updated.rows[0];
      } else {
        const inserted = await client.query<UserRow>(
          `INSERT INTO users (firebase_uid, name, email, email_verified)
           VALUES ($1, $2, LOWER($3), $4)
           ON CONFLICT (firebase_uid) DO UPDATE SET email = EXCLUDED.email, updated_at = NOW()
           RETURNING id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at`,
          [params.firebaseUid, params.name || params.email.split('@')[0], params.email, params.emailVerified]
        );
        user = inserted.rows[0];
      }

      await client.query(
        `INSERT INTO student_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
        [user.id]
      );
      await client.query(
        `INSERT INTO user_settings (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
        [user.id]
      );
      await client.query(
        `INSERT INTO study_streaks (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
        [user.id]
      );

      return mapUser(user);
    });
  },

  async updateUser(userId: string, params: { name?: string; timezone?: string }): Promise<User | null> {
    const res = await query<UserRow>(
      `UPDATE users
       SET name = COALESCE($2, name),
           timezone = COALESCE($3, timezone),
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, firebase_uid, name, email, password_hash, email_verified, timezone, created_at, updated_at`,
      [userId, params.name ?? null, params.timezone ?? null]
    );
    return res.rows[0] ? mapUser(res.rows[0]) : null;
  },

  async storeRefreshToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
      [userId, tokenHash, expiresAt]
    );
  },

  async findValidRefreshToken(tokenHash: string): Promise<{ id: string; userId: string } | null> {
    const res = await query<{ id: string; user_id: string }>(
      `SELECT id, user_id FROM refresh_tokens
       WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW()`,
      [tokenHash]
    );
    return res.rows[0] ? { id: res.rows[0].id, userId: res.rows[0].user_id } : null;
  },

  async revokeRefreshToken(tokenHash: string): Promise<void> {
    await query(`UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1`, [tokenHash]);
  },

  async revokeAllUserRefreshTokens(userId: string): Promise<void> {
    await query(`UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL`, [
      userId,
    ]);
  },
};
