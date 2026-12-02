CREATE TABLE IF NOT EXISTS admins (
  id CHAR(36) PRIMARY KEY, email VARCHAR(254) NOT NULL UNIQUE,
  salt CHAR(32) NOT NULL, password_hash CHAR(128) NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash CHAR(64) PRIMARY KEY, admin_id CHAR(36) NOT NULL, expires_at DATETIME NOT NULL,
  INDEX (expires_at), FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS invitations (
  id CHAR(36) PRIMARY KEY, slug VARCHAR(80) NOT NULL UNIQUE, title VARCHAR(150) NOT NULL,
  bride VARCHAR(100) NOT NULL, groom VARCHAR(100) NOT NULL, wedding_date DATE NOT NULL,
  greeting TEXT NOT NULL, venue VARCHAR(240) NOT NULL,
  template ENUM('royal-elegance','modern-romance','javanese-heritage') NOT NULL DEFAULT 'javanese-heritage',
  status ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  details JSON NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)
);
CREATE TABLE IF NOT EXISTS photo_library (
  id CHAR(36) PRIMARY KEY,
  storage_path VARCHAR(60) NOT NULL UNIQUE,
  mime_type VARCHAR(32) NOT NULL,
  file_size INT NOT NULL CHECK (file_size BETWEEN 1 AND 8388608),
  alt_text VARCHAR(160) NOT NULL DEFAULT '',
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
);
CREATE TABLE IF NOT EXISTS music_library (
  id CHAR(36) PRIMARY KEY, title VARCHAR(120) NOT NULL, artist VARCHAR(120) NOT NULL,
  storage_path VARCHAR(60) UNIQUE, external_url VARCHAR(2048), mime_type VARCHAR(32),
  duration_seconds DECIMAL(12,3), file_size INT,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  CHECK ((storage_path IS NOT NULL AND external_url IS NULL AND mime_type IS NOT NULL
    AND duration_seconds IS NOT NULL AND file_size BETWEEN 1 AND 15728640)
    OR (storage_path IS NULL AND external_url IS NOT NULL AND file_size IS NULL))
);
CREATE TABLE IF NOT EXISTS invitation_music_settings (
  id CHAR(36) PRIMARY KEY, invitation_id CHAR(36) NOT NULL UNIQUE, music_id CHAR(36),
  enabled BOOLEAN NOT NULL, autoplay BOOLEAN NOT NULL, `loop` BOOLEAN NOT NULL,
  volume INT NOT NULL CHECK (volume BETWEEN 0 AND 100),
  start_time DECIMAL(12,3) NOT NULL CHECK (start_time BETWEEN 0 AND 86400),
  fade_in BOOLEAN NOT NULL, fade_out BOOLEAN NOT NULL,
  player_position ENUM('bottom-right','bottom-left','top-right','top-left') NOT NULL,
  show_player BOOLEAN NOT NULL, CHECK (NOT enabled OR music_id IS NOT NULL),
  FOREIGN KEY (invitation_id) REFERENCES invitations(id) ON DELETE CASCADE,
  FOREIGN KEY (music_id) REFERENCES music_library(id) ON DELETE RESTRICT
);