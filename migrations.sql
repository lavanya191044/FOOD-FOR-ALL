-- Create users table if it doesn't exist
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  is_verified BOOLEAN DEFAULT FALSE,
  verify_token VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `email` (`email`)
);

-- Add verification columns if they don't exist (safe to run multiple times)
-- Ensure password column can hold bcrypt hashes (60+ chars)
ALTER TABLE users MODIFY COLUMN password VARCHAR(255) NOT NULL;
-- Older MySQL versions don't support `ADD COLUMN IF NOT EXISTS` in a single statement.
-- The `CREATE TABLE IF NOT EXISTS` above already creates the required columns when the table
-- doesn't exist. If the table existed from before, the server startup contains safe ALTERs that
-- try to add missing columns and ignore duplicate-column errors. To avoid syntax errors during
-- migrations execution, we avoid using `ADD COLUMN IF NOT EXISTS` here.

-- Ensure password column can hold bcrypt hashes (60+ chars)
ALTER TABLE users MODIFY COLUMN password VARCHAR(255) NOT NULL;
 
-- ---------------------------------------------------------
-- Donations and Orphanages tables
-- ---------------------------------------------------------

-- Orphanages table: stores recipient organizations
CREATE TABLE IF NOT EXISTS orphanages (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  address VARCHAR(512),
  contact_email VARCHAR(255),
  contact_phone VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Donations submitted by donors (goes to admin for approval)
CREATE TABLE IF NOT EXISTS donations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  donor_name VARCHAR(255) NOT NULL,
  donor_email VARCHAR(255) NOT NULL,
  donor_phone VARCHAR(50),
  food_description TEXT,
  quantity VARCHAR(255),
  preferred_pickup DATETIME DEFAULT NULL,
  status ENUM('pending','approved','rejected') DEFAULT 'pending',
  orphanage_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (orphanage_id) REFERENCES orphanages(id) ON DELETE SET NULL
);

-- Scheduled donations where donor picks an orphanage & time (also goes to admin)
CREATE TABLE IF NOT EXISTS scheduled_donations (
  id INT PRIMARY KEY AUTO_INCREMENT,
  donor_name VARCHAR(255) NOT NULL,
  donor_email VARCHAR(255) NOT NULL,
  donor_phone VARCHAR(50),
  orphanage_id INT NOT NULL,
  scheduled_for DATETIME NOT NULL,
  details TEXT,
  status ENUM('pending','approved','rejected') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (orphanage_id) REFERENCES orphanages(id) ON DELETE CASCADE
);