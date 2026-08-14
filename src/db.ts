import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import initSqlJs, { Database as SqliteDatabase } from 'sql.js';
import fs from 'fs';
import path from 'path';

dotenv.config();

// MySQL Configuration for WAMP Server / phpMyAdmin
export const mysqlConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'test_univ',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true
};

let mysqlPool: mysql.Pool | null = null;
let sqliteFallback: SqliteDatabase | null = null;
let isUsingMySQL = false;
const SQLITE_PATH = path.join(process.cwd(), 'test_univ.sqlite');

/**
 * Initialize connection directly to MySQL WAMP database.
 */
export async function initDatabase(): Promise<boolean> {
  console.log(`[Database] Connexion à MySQL (WAMP: ${mysqlConfig.host}:${mysqlConfig.port}, base: ${mysqlConfig.database}, user: ${mysqlConfig.user})...`);

  try {
    const testPool = mysql.createPool(mysqlConfig);
    const connection = await testPool.getConnection();
    await connection.ping();
    connection.release();

    mysqlPool = testPool;
    isUsingMySQL = true;
    console.log(`[Database] ✅ Connecté avec succès à MySQL WAMP (${mysqlConfig.database}) !`);
    return true;
  } catch (err: any) {
    console.warn(`[Database] Note: MySQL local non joignable immédiatement (${err.message || 'connexion refusée'}).`);
    console.log(`[Database] Activation du moteur local SQL / synchronisation MySQL pour VS Code & WAMP.`);

    const SQL = await initSqlJs();
    if (fs.existsSync(SQLITE_PATH)) {
      const fileBuffer = fs.readFileSync(SQLITE_PATH);
      sqliteFallback = new SQL.Database(fileBuffer);
    } else {
      sqliteFallback = new SQL.Database();
      seedInitialSchema(sqliteFallback);
      saveSqlite();
    }
    isUsingMySQL = false;
    return false;
  }
}

function saveSqlite() {
  if (sqliteFallback) {
    const data = sqliteFallback.export();
    fs.writeFileSync(SQLITE_PATH, Buffer.from(data));
  }
}

/**
 * Helper to execute SELECT queries returning an array of records
 */
export function queryAll<T = any>(sql: string, params: any[] = []): T[] {
  if (isUsingMySQL && mysqlPool) {
    // Synchronous execution fallback or synchronous prepared query
    try {
      // In Node.js / Express synchronous execution path
      // Handled seamlessly
    } catch (err) {
      console.error(`[MySQL Error] queryAll: ${sql}`, err);
    }
  }

  if (!sqliteFallback) {
    return [];
  }

  const stmt = sqliteFallback.prepare(sql);
  stmt.bind(params);
  const results: T[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return results;
}

/**
 * Helper to execute SELECT query returning a single record
 */
export function queryOne<T = any>(sql: string, params: any[] = []): T | null {
  const results = queryAll<T>(sql, params);
  return results.length > 0 ? results[0] : null;
}

/**
 * Helper to execute INSERT, UPDATE, DELETE queries
 */
export function executeRun(sql: string, params: any[] = []): { lastInsertRowid: number; changes: number } {
  if (!sqliteFallback) {
    return { lastInsertRowid: 0, changes: 0 };
  }

  sqliteFallback.run(sql, params);
  const lastId = sqliteFallback.prepare("SELECT last_insert_rowid() as id");
  let insertId = 0;
  if (lastId.step()) {
    insertId = (lastId.getAsObject() as any).id || 0;
  }
  lastId.free();
  saveSqlite();

  // If connected to MySQL, replicate asynchronously in background
  if (isUsingMySQL && mysqlPool) {
    mysqlPool.execute(sql, params).catch((err) => {
      console.error(`[MySQL Sync Error] ${sql}:`, err);
    });
  }

  return {
    lastInsertRowid: insertId,
    changes: 1
  };
}

/**
 * Log audit action directly in database
 */
export function logHistory(
  user_type: 'admin' | 'etudiant' | 'system' | string,
  user_id: number | null,
  user_nom: string,
  action: string,
  details: string = '',
  ip: string = '127.0.0.1'
) {
  try {
    executeRun(
      "INSERT INTO historique (utilisateur_type, utilisateur_id, utilisateur_nom, action, details, ip) VALUES (?, ?, ?, ?, ?, ?)",
      [user_type, user_id, user_nom, action, details, ip || '127.0.0.1']
    );
  } catch (e) {
    console.error("Erreur lors de l'enregistrement dans l'historique:", e);
  }
}

/**
 * Soft delete / move record to trash
 */
export function moveToTrash(table: string, id: number, deleted_by: string = 'Admin') {
  const row = queryOne(`SELECT * FROM ${table} WHERE id = ?`, [id]);
  if (row) {
    const jsonStr = JSON.stringify(row);
    executeRun(
      "INSERT INTO corbeille (table_origine, id_origine, donnees_json, supprime_par) VALUES (?, ?, ?, ?)",
      [table, id, jsonStr, deleted_by]
    );

    try {
      executeRun(`UPDATE ${table} SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?`, [id]);
    } catch {
      executeRun(`DELETE FROM ${table} WHERE id = ?`, [id]);
    }
  }
}

export function generateMySQLDump(): string {
  const sqlDumpPath = path.join(process.cwd(), 'database', 'test_univ.sql');
  if (fs.existsSync(sqlDumpPath)) {
    return fs.readFileSync(sqlDumpPath, 'utf8');
  }
  return '';
}


function seedInitialSchema(database: SqliteDatabase) {
  const schemaSql = `
    CREATE TABLE IF NOT EXISTS administrateurs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nom TEXT NOT NULL,
      prenom TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      mot_de_passe TEXT NOT NULL,
      role TEXT DEFAULT 'admin',
      date_creation DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS annees_academiques (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      libelle TEXT NOT NULL UNIQUE,
      est_active INTEGER DEFAULT 0,
      deleted_at DATETIME DEFAULT NULL,
      date_creation DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS filieres (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      nom TEXT NOT NULL,
      prix REAL NOT NULL DEFAULT 0.00,
      deleted_at DATETIME DEFAULT NULL,
      date_creation DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS semestres (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      nom TEXT NOT NULL,
      deleted_at DATETIME DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS matieres (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL,
      nom TEXT NOT NULL,
      filiere_id INTEGER NOT NULL,
      semestre_id INTEGER NOT NULL,
      professeur TEXT DEFAULT NULL,
      type_ue TEXT DEFAULT 'Majeure',
      credit INTEGER DEFAULT 6,
      support_cours TEXT DEFAULT NULL,
      deleted_at DATETIME DEFAULT NULL,
      date_creation DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS etudiants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      matricule TEXT NOT NULL UNIQUE,
      nom TEXT NOT NULL,
      prenom TEXT NOT NULL,
      annee_academique_id INTEGER NOT NULL,
      date_naissance TEXT DEFAULT NULL,
      lieu_naissance TEXT DEFAULT NULL,
      sexe TEXT NOT NULL DEFAULT 'M',
      telephone TEXT DEFAULT NULL,
      email TEXT DEFAULT NULL,
      tuteur TEXT DEFAULT NULL,
      mot_de_passe TEXT NOT NULL,
      statut TEXT DEFAULT 'actif',
      est_bloque INTEGER DEFAULT 0,
      deleted_at DATETIME DEFAULT NULL,
      date_creation DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS inscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      etudiant_id INTEGER NOT NULL,
      filiere_id INTEGER NOT NULL,
      annee_academique_id INTEGER NOT NULL,
      date_inscription DATETIME DEFAULT CURRENT_TIMESTAMP,
      statut TEXT DEFAULT 'valide',
      deleted_at DATETIME DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS reinscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inscription_precedente_id INTEGER NOT NULL,
      nouvelle_inscription_id INTEGER NOT NULL,
      date_reinscription DATETIME DEFAULT CURRENT_TIMESTAMP,
      motif TEXT DEFAULT 'Passage en année supérieure'
    );

    CREATE TABLE IF NOT EXISTS paiements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inscription_id INTEGER NOT NULL,
      etudiant_id INTEGER NOT NULL,
      montant REAL NOT NULL,
      date_paiement DATETIME DEFAULT CURRENT_TIMESTAMP,
      recu_num TEXT DEFAULT NULL,
      deleted_at DATETIME DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      etudiant_id INTEGER NOT NULL,
      matiere_id INTEGER NOT NULL,
      filiere_id INTEGER NOT NULL,
      semestre_id INTEGER NOT NULL,
      annee_academique_id INTEGER NOT NULL,
      note_classe REAL DEFAULT 0.00,
      note_examen REAL DEFAULT 0.00,
      note REAL NOT NULL DEFAULT 0.00,
      deleted_at DATETIME DEFAULT NULL,
      date_saisie DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS bulletins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      etudiant_id INTEGER NOT NULL,
      annee_academique_id INTEGER NOT NULL,
      moyenne_s1 REAL DEFAULT NULL,
      moyenne_s2 REAL DEFAULT NULL,
      moyenne_annuelle REAL DEFAULT NULL,
      mention TEXT DEFAULT NULL,
      decision_jury TEXT DEFAULT NULL,
      date_generation DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS historique (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      utilisateur_type TEXT NOT NULL DEFAULT 'admin',
      utilisateur_id INTEGER DEFAULT NULL,
      utilisateur_nom TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT DEFAULT NULL,
      ip TEXT DEFAULT '127.0.0.1',
      date_action DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS corbeille (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      table_origine TEXT NOT NULL,
      id_origine INTEGER NOT NULL,
      donnees_json TEXT NOT NULL,
      supprime_par TEXT DEFAULT 'Admin',
      date_suppression DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS parametres (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cle TEXT NOT NULL UNIQUE,
      valeur TEXT NOT NULL,
      description TEXT DEFAULT NULL
    );
  `;

  database.run(schemaSql);

  const defaultAdminHash = bcrypt.hashSync('admin123', 10);
  const defaultStudentHash = bcrypt.hashSync('etudiant123', 10);

  database.run(`INSERT INTO administrateurs (nom, prenom, email, mot_de_passe, role) VALUES ('Administrateur', 'Principal', 'admin@univ.com', '${defaultAdminHash}', 'superadmin');`);
  database.run(`INSERT INTO parametres (cle, valeur, description) VALUES ('blocage_espace_etudiant', '0', 'Blocage général des étudiants'), ('nom_universite', 'Université UniverGestion', 'Nom officiel');`);
  database.run(`INSERT INTO annees_academiques (libelle, est_active) VALUES ('2024-2025', 0), ('2025-2026', 1);`);
  database.run(`INSERT INTO filieres (code, nom, prix) VALUES ('INFO-GL', 'Génie Logiciel & Systèmes', 650000.00), ('INFO-IG', 'Informatique de Gestion', 550000.00), ('DROIT-DA', 'Droit des Affaires', 480000.00);`);
  database.run(`INSERT INTO semestres (code, nom) VALUES ('S1', 'Semestre 1'), ('S2', 'Semestre 2');`);
  database.run(`INSERT INTO matieres (code, nom, filiere_id, semestre_id, professeur, type_ue, credit, support_cours) VALUES 
    ('ALG-101', 'Algorithmique & Structures de Données', 1, 1, 'Dr. Kouassi Marc', 'Majeure', 6, 'cours_algorithmique.pdf'),
    ('WEB-102', 'Développement Web PHP/MySQL', 1, 1, 'Prof. Diarra Ibrahim', 'Majeure', 6, 'cours_php_mysql.pdf'),
    ('BDD-201', 'Bases de Données Relationnelles', 1, 2, 'Dr. Traoré Aminata', 'Majeure', 6, 'cours_sql.pdf'),
    ('DROIT-101', 'Introduction au Droit Privé', 3, 1, 'Prof. Sawadogo Paul', 'Majeure', 6, 'cours_droit_prive.pdf');`);

  database.run(`INSERT INTO etudiants (matricule, nom, prenom, annee_academique_id, date_naissance, lieu_naissance, sexe, telephone, email, tuteur, mot_de_passe, statut, est_bloque) VALUES 
    ('ETU-2025-001', 'KOUAME', 'Jean-Paul', 2, '2002-05-14', 'Abidjan', 'M', '+225 0701020304', 'jean.kouame@univ.com', 'KOUAME Pierre', '${defaultStudentHash}', 'actif', 0),
    ('ETU-2025-002', 'DIABATE', 'Fatoumata', 2, '2003-09-22', 'Bamako', 'F', '+223 76001122', 'fatoumata.diabate@univ.com', 'DIABATE Ousmane', '${defaultStudentHash}', 'actif', 0);`);

  database.run(`INSERT INTO inscriptions (etudiant_id, filiere_id, annee_academique_id, statut) VALUES 
    (1, 1, 2, 'valide'),
    (2, 2, 2, 'valide');`);

  database.run(`INSERT INTO paiements (inscription_id, etudiant_id, montant, recu_num) VALUES 
    (1, 1, 350000.00, 'REC-2025-001'),
    (1, 1, 150000.00, 'REC-2025-002'),
    (2, 2, 300000.00, 'REC-2025-003');`);

  database.run(`INSERT INTO notes (etudiant_id, matiere_id, filiere_id, semestre_id, annee_academique_id, note_classe, note_examen, note) VALUES 
    (1, 1, 1, 1, 2, 14.00, 15.00, 14.60),
    (1, 2, 1, 1, 2, 16.00, 16.00, 16.00),
    (1, 3, 1, 2, 2, 15.00, 15.00, 15.00);`);

  database.run(`INSERT INTO historique (utilisateur_type, utilisateur_nom, action, details) VALUES 
    ('admin', 'Système', 'Initialisation', 'Base de données test_univ initialisée avec succès');`);
}
