-- =============================================================================
-- BilikLab — Promo kod istifadəsinin izlənməsi (hər istifadəçi hər kodu 1 dəfə)
-- =============================================================================

CREATE TABLE IF NOT EXISTS promo_redemptions (
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code        TEXT NOT NULL,
  redeemed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  PRIMARY KEY (user_id, code)
);
