<?php
/**
 * Fantasy VM — Database Setup
 * Creates SQLite tables for the fantasy console ecosystem
 */
function fantasyvm_init_db($dbPath = __DIR__ . '/fantasyvm.db') {
    $db = new PDO('sqlite:' . $dbPath);
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $db->exec("
        CREATE TABLE IF NOT EXISTS cartridges (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            slug TEXT UNIQUE NOT NULL,
            title TEXT NOT NULL,
            author TEXT DEFAULT 'Anonymous',
            type TEXT DEFAULT '2d',
            description TEXT DEFAULT '',
            code TEXT DEFAULT '',
            sprites TEXT DEFAULT '[]',
            maps TEXT DEFAULT '[]',
            sounds TEXT DEFAULT '[]',
            thumbnail TEXT DEFAULT '',
            plays INTEGER DEFAULT 0,
            likes INTEGER DEFAULT 0,
            is_public INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT DEFAULT '',
            password_hash TEXT DEFAULT '',
            avatar TEXT DEFAULT '',
            bio TEXT DEFAULT '',
            is_guest INTEGER DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            user_id INTEGER DEFAULT 0,
            data TEXT DEFAULT '{}',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            expires_at DATETIME
        );

        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            cartridge_id INTEGER NOT NULL,
            user_id INTEGER DEFAULT 0,
            body TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (cartridge_id) REFERENCES cartridges(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS likes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            cartridge_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(cartridge_id, user_id),
            FOREIGN KEY (cartridge_id) REFERENCES cartridges(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_cartridges_slug ON cartridges(slug);
        CREATE INDEX IF NOT EXISTS idx_cartridges_type ON cartridges(type);
        CREATE INDEX IF NOT EXISTS idx_cartridges_plays ON cartridges(plays DESC);
        CREATE INDEX IF NOT EXISTS idx_comments_cartridge ON comments(cartridge_id);
    ");

    return $db;
}
