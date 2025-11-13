import { pool } from './db.js';
import { config } from './config.js';

async function columnExists(table, column) {
  const [rows] = await pool.query(
    `SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.COLUMNS 
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [config.db.database, table, column]
  );
  return rows[0].cnt > 0;
}

async function indexExists(table, indexName) {
  const [rows] = await pool.query(
    `SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.STATISTICS 
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?`,
    [config.db.database, table, indexName]
  );
  return rows[0].cnt > 0;
}

async function constraintExists(table, constraintName) {
  const [rows] = await pool.query(
    `SELECT COUNT(*) as cnt FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND CONSTRAINT_NAME = ?`,
    [config.db.database, table, constraintName]
  );
  return rows[0].cnt > 0;
}

async function migrateCommentsTable() {
  console.log('Running migration: comments table');

  // target_type
  if (!(await columnExists('comments', 'target_type'))) {
    console.log('Adding column comments.target_type');
    await pool.query("ALTER TABLE `comments` ADD COLUMN `target_type` ENUM('post','poem') NOT NULL DEFAULT 'post'");
  }
  // target_id
  if (!(await columnExists('comments', 'target_id'))) {
    console.log('Adding column comments.target_id');
    await pool.query('ALTER TABLE `comments` ADD COLUMN `target_id` INT NOT NULL');
  }
  if (!(await indexExists('comments', 'idx_target'))) {
    console.log('Adding index comments.idx_target');
    await pool.query('ALTER TABLE `comments` ADD INDEX `idx_target` (`target_type`, `target_id`)');
  }

  // parent_id
  if (!(await columnExists('comments', 'parent_id'))) {
    console.log('Adding column comments.parent_id');
    await pool.query('ALTER TABLE `comments` ADD COLUMN `parent_id` INT NULL');
  }
  if (!(await indexExists('comments', 'idx_parent'))) {
    console.log('Adding index comments.idx_parent');
    await pool.query('ALTER TABLE `comments` ADD INDEX `idx_parent` (`parent_id`)');
  }
  if (!(await constraintExists('comments', 'fk_comments_parent'))) {
    console.log('Adding foreign key fk_comments_parent');
    // 添加自引用外键，允许级联删除
    await pool.query(
      'ALTER TABLE `comments` ADD CONSTRAINT `fk_comments_parent` FOREIGN KEY (`parent_id`) REFERENCES `comments`(`id`) ON DELETE CASCADE'
    );
  }

  // reply_to_user_id
  if (!(await columnExists('comments', 'reply_to_user_id'))) {
    console.log('Adding column comments.reply_to_user_id');
    await pool.query('ALTER TABLE `comments` ADD COLUMN `reply_to_user_id` INT NULL');
  }
  if (!(await constraintExists('comments', 'fk_comments_reply_to'))) {
    console.log('Adding foreign key fk_comments_reply_to');
    await pool.query(
      'ALTER TABLE `comments` ADD CONSTRAINT `fk_comments_reply_to` FOREIGN KEY (`reply_to_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL'
    );
  }

  console.log('Comments table migration completed.');
}

async function migrateUsersTable() {
  console.log('Running migration: users table');
  if (!(await columnExists('users', 'avatar'))) {
    console.log('Adding column users.avatar');
    await pool.query('ALTER TABLE `users` ADD COLUMN `avatar` VARCHAR(255) DEFAULT NULL');
  }
  console.log('Users table migration completed.');
}

async function main() {
  try {
    await migrateCommentsTable();
    await migrateUsersTable();
  } catch (e) {
    console.error('Migration error:', e);
  } finally {
    process.exit(0);
  }
}

main();