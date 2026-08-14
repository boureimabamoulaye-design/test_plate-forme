import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

let db: Database;
const DB_FILE_PATH = path.join(process.cwd(), 'test_univ.sqlite');

export async function initDatabase(): Promise<Database> {
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_FILE_PATH)) {
    const fileBuffer = fs.readFileSync(DB_FILE_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
    seedSchemaAndData(db);
    saveDatabase();
  }

  // Enable Foreign Keys & Column migrations
  db.run("PRAGMA foreign_keys = ON;");
  try {
    db.run("ALTER TABLE matieres ADD COLUMN type_ue TEXT DEFAULT 'Majeure';");
  } catch {}
  try {
    db.run("ALTER TABLE matieres ADD COLUMN credit INTEGER DEFAULT 6;");
  } catch {}
  try {
    db.run("ALTER TABLE notes ADD COLUMN note_classe REAL DEFAULT 0.0;");
  } catch {}
  try {
    db.run("ALTER TABLE notes ADD COLUMN note_examen REAL DEFAULT 0.0;");
  } catch {}
  return db;
}

export function saveDatabase() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_FILE_PATH, buffer);

    try {
      const dump = generateMySQLDump();
      fs.writeFileSync(path.join(process.cwd(), 'univ_wamp_database.sql'), dump);
    } catch (err) {
      console.error('Erreur génération dump MySQL:', err);
    }
  }
}

export function generateMySQLDump(): string {
  if (!db) return '';
  const tables = [
    'administrateurs',
    'annees_academiques',
    'filieres',
    'semestres',
    'matieres',
    'etudiants',
    'inscriptions',
    'reinscriptions',
    'paiements',
    'notes',
    'bulletins',
    'historique',
    'corbeille',
    'parametres'
  ];

  let sql = `-- ========================================================\n`;
  sql += `-- SCRIPT COMPATIBLE WAMP SERVER / PHPMYADMIN / MYSQL\n`;
  sql += `-- Base de Données Universitaire - Export du ${new Date().toLocaleString('fr-FR')}\n`;
  sql += `-- ========================================================\n\n`;
  sql += `CREATE DATABASE IF NOT EXISTS \`univ_db\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\n`;
  sql += `USE \`univ_db\`;\n\n`;
  sql += `SET FOREIGN_KEY_CHECKS=0;\n\n`;

  sql += `-- 1. Table administrateurs\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`administrateurs\` (\n`;
  sql += `  \`id\` INT AUTO_INCREMENT PRIMARY KEY,\n`;
  sql += `  \`nom\` VARCHAR(255) NOT NULL,\n`;
  sql += `  \`prenom\` VARCHAR(255) NOT NULL,\n`;
  sql += `  \`email\` VARCHAR(255) NOT NULL UNIQUE,\n`;
  sql += `  \`mot_de_passe\` VARCHAR(255) NOT NULL,\n`;
  sql += `  \`role\` VARCHAR(50) DEFAULT 'admin',\n`;
  sql += `  \`date_creation\` DATETIME DEFAULT CURRENT_TIMESTAMP\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  sql += `-- 2. Table annees_academiques\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`annees_academiques\` (\n`;
  sql += `  \`id\` INT AUTO_INCREMENT PRIMARY KEY,\n`;
  sql += `  \`libelle\` VARCHAR(100) NOT NULL UNIQUE,\n`;
  sql += `  \`est_active\` INT DEFAULT 0,\n`;
  sql += `  \`deleted_at\` DATETIME DEFAULT NULL,\n`;
  sql += `  \`date_creation\` DATETIME DEFAULT CURRENT_TIMESTAMP\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  sql += `-- 3. Table filieres\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`filieres\` (\n`;
  sql += `  \`id\` INT AUTO_INCREMENT PRIMARY KEY,\n`;
  sql += `  \`code\` VARCHAR(50) NOT NULL UNIQUE,\n`;
  sql += `  \`nom\` VARCHAR(255) NOT NULL,\n`;
  sql += `  \`prix\` DECIMAL(12,2) NOT NULL DEFAULT 0.00,\n`;
  sql += `  \`deleted_at\` DATETIME DEFAULT NULL,\n`;
  sql += `  \`date_creation\` DATETIME DEFAULT CURRENT_TIMESTAMP\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  sql += `-- 4. Table semestres\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`semestres\` (\n`;
  sql += `  \`id\` INT AUTO_INCREMENT PRIMARY KEY,\n`;
  sql += `  \`code\` VARCHAR(50) NOT NULL UNIQUE,\n`;
  sql += `  \`nom\` VARCHAR(255) NOT NULL,\n`;
  sql += `  \`deleted_at\` DATETIME DEFAULT NULL\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  sql += `-- 5. Table matieres\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`matieres\` (\n`;
  sql += `  \`id\` INT AUTO_INCREMENT PRIMARY KEY,\n`;
  sql += `  \`code\` VARCHAR(50) NOT NULL,\n`;
  sql += `  \`nom\` VARCHAR(255) NOT NULL,\n`;
  sql += `  \`filiere_id\` INT NOT NULL,\n`;
  sql += `  \`semestre_id\` INT NOT NULL,\n`;
  sql += `  \`professeur\` VARCHAR(255) DEFAULT NULL,\n`;
  sql += `  \`type_ue\` VARCHAR(50) DEFAULT 'Majeure',\n`;
  sql += `  \`credit\` INT DEFAULT 6,\n`;
  sql += `  \`support_cours\` VARCHAR(255) DEFAULT NULL,\n`;
  sql += `  \`deleted_at\` DATETIME DEFAULT NULL,\n`;
  sql += `  \`date_creation\` DATETIME DEFAULT CURRENT_TIMESTAMP\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  sql += `-- 6. Table etudiants\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`etudiants\` (\n`;
  sql += `  \`id\` INT AUTO_INCREMENT PRIMARY KEY,\n`;
  sql += `  \`matricule\` VARCHAR(100) NOT NULL UNIQUE,\n`;
  sql += `  \`nom\` VARCHAR(255) NOT NULL,\n`;
  sql += `  \`prenom\` VARCHAR(255) NOT NULL,\n`;
  sql += `  \`annee_academique_id\` INT NOT NULL,\n`;
  sql += `  \`date_naissance\` VARCHAR(50) DEFAULT NULL,\n`;
  sql += `  \`lieu_naissance\` VARCHAR(255) DEFAULT NULL,\n`;
  sql += `  \`sexe\` VARCHAR(10) NOT NULL DEFAULT 'M',\n`;
  sql += `  \`telephone\` VARCHAR(50) DEFAULT NULL,\n`;
  sql += `  \`email\` VARCHAR(255) DEFAULT NULL,\n`;
  sql += `  \`tuteur\` VARCHAR(255) DEFAULT NULL,\n`;
  sql += `  \`mot_de_passe\` VARCHAR(255) NOT NULL,\n`;
  sql += `  \`statut\` VARCHAR(50) DEFAULT 'actif',\n`;
  sql += `  \`est_bloque\` INT DEFAULT 0,\n`;
  sql += `  \`deleted_at\` DATETIME DEFAULT NULL,\n`;
  sql += `  \`date_creation\` DATETIME DEFAULT CURRENT_TIMESTAMP\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  sql += `-- 7. Table inscriptions\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`inscriptions\` (\n`;
  sql += `  \`id\` INT AUTO_INCREMENT PRIMARY KEY,\n`;
  sql += `  \`etudiant_id\` INT NOT NULL,\n`;
  sql += `  \`filiere_id\` INT NOT NULL,\n`;
  sql += `  \`annee_academique_id\` INT NOT NULL,\n`;
  sql += `  \`date_inscription\` DATETIME DEFAULT CURRENT_TIMESTAMP,\n`;
  sql += `  \`statut\` VARCHAR(50) DEFAULT 'valide',\n`;
  sql += `  \`deleted_at\` DATETIME DEFAULT NULL\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  sql += `-- 8. Table reinscriptions\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`reinscriptions\` (\n`;
  sql += `  \`id\` INT AUTO_INCREMENT PRIMARY KEY,\n`;
  sql += `  \`inscription_precedente_id\` INT NOT NULL,\n`;
  sql += `  \`nouvelle_inscription_id\` INT NOT NULL,\n`;
  sql += `  \`date_reinscription\` DATETIME DEFAULT CURRENT_TIMESTAMP,\n`;
  sql += `  \`motif\` VARCHAR(255) DEFAULT 'Passage en année supérieure'\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  sql += `-- 9. Table paiements\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`paiements\` (\n`;
  sql += `  \`id\` INT AUTO_INCREMENT PRIMARY KEY,\n`;
  sql += `  \`inscription_id\` INT NOT NULL,\n`;
  sql += `  \`etudiant_id\` INT NOT NULL,\n`;
  sql += `  \`montant\` DECIMAL(12,2) NOT NULL,\n`;
  sql += `  \`date_paiement\` DATETIME DEFAULT CURRENT_TIMESTAMP,\n`;
  sql += `  \`recu_num\` VARCHAR(100) DEFAULT NULL,\n`;
  sql += `  \`deleted_at\` DATETIME DEFAULT NULL\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  sql += `-- 10. Table notes\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`notes\` (\n`;
  sql += `  \`id\` INT AUTO_INCREMENT PRIMARY KEY,\n`;
  sql += `  \`etudiant_id\` INT NOT NULL,\n`;
  sql += `  \`matiere_id\` INT NOT NULL,\n`;
  sql += `  \`filiere_id\` INT NOT NULL,\n`;
  sql += `  \`semestre_id\` INT NOT NULL,\n`;
  sql += `  \`annee_academique_id\` INT NOT NULL,\n`;
  sql += `  \`note_classe\` DECIMAL(5,2) DEFAULT 0.00,\n`;
  sql += `  \`note_examen\` DECIMAL(5,2) DEFAULT 0.00,\n`;
  sql += `  \`note\` DECIMAL(5,2) NOT NULL DEFAULT 0.00,\n`;
  sql += `  \`deleted_at\` DATETIME DEFAULT NULL,\n`;
  sql += `  \`date_saisie\` DATETIME DEFAULT CURRENT_TIMESTAMP\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  sql += `-- 11. Table bulletins\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`bulletins\` (\n`;
  sql += `  \`id\` INT AUTO_INCREMENT PRIMARY KEY,\n`;
  sql += `  \`etudiant_id\` INT NOT NULL,\n`;
  sql += `  \`annee_academique_id\` INT NOT NULL,\n`;
  sql += `  \`moyenne_s1\` DECIMAL(5,2) DEFAULT NULL,\n`;
  sql += `  \`moyenne_s2\` DECIMAL(5,2) DEFAULT NULL,\n`;
  sql += `  \`moyenne_annuelle\` DECIMAL(5,2) DEFAULT NULL,\n`;
  sql += `  \`mention\` VARCHAR(100) DEFAULT NULL,\n`;
  sql += `  \`decision_jury\` VARCHAR(100) DEFAULT NULL,\n`;
  sql += `  \`date_generation\` DATETIME DEFAULT CURRENT_TIMESTAMP\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  sql += `-- 12. Table historique\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`historique\` (\n`;
  sql += `  \`id\` INT AUTO_INCREMENT PRIMARY KEY,\n`;
  sql += `  \`utilisateur_type\` VARCHAR(50) NOT NULL DEFAULT 'admin',\n`;
  sql += `  \`utilisateur_id\` INT DEFAULT NULL,\n`;
  sql += `  \`utilisateur_nom\` VARCHAR(255) NOT NULL,\n`;
  sql += `  \`action\` VARCHAR(255) NOT NULL,\n`;
  sql += `  \`details\` TEXT DEFAULT NULL,\n`;
  sql += `  \`ip\` VARCHAR(50) DEFAULT '127.0.0.1',\n`;
  sql += `  \`date_action\` DATETIME DEFAULT CURRENT_TIMESTAMP\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  sql += `-- 13. Table corbeille\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`corbeille\` (\n`;
  sql += `  \`id\` INT AUTO_INCREMENT PRIMARY KEY,\n`;
  sql += `  \`table_origine\` VARCHAR(100) NOT NULL,\n`;
  sql += `  \`id_origine\` INT NOT NULL,\n`;
  sql += `  \`donnees_json\` LONGTEXT NOT NULL,\n`;
  sql += `  \`supprime_par\` VARCHAR(255) DEFAULT 'Admin',\n`;
  sql += `  \`date_suppression\` DATETIME DEFAULT CURRENT_TIMESTAMP\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  sql += `-- 14. Table parametres\n`;
  sql += `CREATE TABLE IF NOT EXISTS \`parametres\` (\n`;
  sql += `  \`id\` INT AUTO_INCREMENT PRIMARY KEY,\n`;
  sql += `  \`cle\` VARCHAR(100) NOT NULL UNIQUE,\n`;
  sql += `  \`valeur\` TEXT NOT NULL,\n`;
  sql += `  \`description\` VARCHAR(255) DEFAULT NULL\n`;
  sql += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n\n`;

  for (const table of tables) {
    try {
      const rows = queryAll(`SELECT * FROM ${table}`);
      if (rows.length > 0) {
        sql += `-- Inserts pour \`${table}\`\n`;
        for (const row of rows) {
          const keys = Object.keys(row).map(k => `\`${k}\``).join(', ');
          const values = Object.values(row).map(v => {
            if (v === null || v === undefined) return 'NULL';
            if (typeof v === 'number') return v;
            const escaped = String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r/g, '\\r').replace(/\n/g, '\\n');
            return `'${escaped}'`;
          }).join(', ');
          sql += `INSERT INTO \`${table}\` (${keys}) VALUES (${values});\n`;
        }
        sql += `\n`;
      }
    } catch {}
  }

  sql += `SET FOREIGN_KEY_CHECKS=1;\n`;
  return sql;
}

export function queryAll<T = any>(sql: string, params: any[] = []): T[] {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results: T[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return results;
}

export function queryOne<T = any>(sql: string, params: any[] = []): T | null {
  const results = queryAll<T>(sql, params);
  return results.length > 0 ? results[0] : null;
}

export function executeRun(sql: string, params: any[] = []): { lastInsertRowid: number; changes: number } {
  db.run(sql, params);
  const lastId = queryOne<{ id: number }>("SELECT last_insert_rowid() as id");
  saveDatabase();
  return {
    lastInsertRowid: lastId ? lastId.id : 0,
    changes: 1
  };
}

function seedSchemaAndData(database: Database) {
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
      date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (filiere_id) REFERENCES filieres(id),
      FOREIGN KEY (semestre_id) REFERENCES semestres(id)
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
      date_creation DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (annee_academique_id) REFERENCES annees_academiques(id)
    );

    CREATE TABLE IF NOT EXISTS inscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      etudiant_id INTEGER NOT NULL,
      filiere_id INTEGER NOT NULL,
      annee_academique_id INTEGER NOT NULL,
      date_inscription DATETIME DEFAULT CURRENT_TIMESTAMP,
      statut TEXT DEFAULT 'valide',
      deleted_at DATETIME DEFAULT NULL,
      FOREIGN KEY (etudiant_id) REFERENCES etudiants(id),
      FOREIGN KEY (filiere_id) REFERENCES filieres(id),
      FOREIGN KEY (annee_academique_id) REFERENCES annees_academiques(id)
    );

    CREATE TABLE IF NOT EXISTS reinscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inscription_precedente_id INTEGER NOT NULL,
      nouvelle_inscription_id INTEGER NOT NULL,
      date_reinscription DATETIME DEFAULT CURRENT_TIMESTAMP,
      motif TEXT DEFAULT 'Passage en année supérieure',
      FOREIGN KEY (inscription_precedente_id) REFERENCES inscriptions(id),
      FOREIGN KEY (nouvelle_inscription_id) REFERENCES inscriptions(id)
    );

    CREATE TABLE IF NOT EXISTS paiements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inscription_id INTEGER NOT NULL,
      etudiant_id INTEGER NOT NULL,
      montant REAL NOT NULL,
      date_paiement DATETIME DEFAULT CURRENT_TIMESTAMP,
      recu_num TEXT DEFAULT NULL,
      deleted_at DATETIME DEFAULT NULL,
      FOREIGN KEY (inscription_id) REFERENCES inscriptions(id),
      FOREIGN KEY (etudiant_id) REFERENCES etudiants(id)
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
      date_saisie DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (etudiant_id) REFERENCES etudiants(id),
      FOREIGN KEY (matiere_id) REFERENCES matieres(id),
      FOREIGN KEY (filiere_id) REFERENCES filieres(id),
      FOREIGN KEY (semestre_id) REFERENCES semestres(id),
      FOREIGN KEY (annee_academique_id) REFERENCES annees_academiques(id)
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
      date_generation DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (etudiant_id) REFERENCES etudiants(id),
      FOREIGN KEY (annee_academique_id) REFERENCES annees_academiques(id)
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

  // Default Passwords hash
  const defaultAdminHash = bcrypt.hashSync('admin123', 10);
  const defaultStudentHash = bcrypt.hashSync('etudiant123', 10);

  // Insert Default Seed Data
  database.run(`INSERT INTO administrateurs (nom, prenom, email, mot_de_passe, role) VALUES ('Administrateur', 'Principal', 'admin@univ.com', '${defaultAdminHash}', 'superadmin');`);
  database.run(`INSERT INTO parametres (cle, valeur, description) VALUES ('blocage_espace_etudiant', '0', 'Blocage général des étudiants'), ('nom_universite', 'Université UniverGestion', 'Nom officiel');`);
  
  database.run(`INSERT INTO annees_academiques (libelle, est_active) VALUES ('2024-2025', 0), ('2025-2026', 1);`);
  
  database.run(`INSERT INTO filieres (code, nom, prix) VALUES ('INFO-GL', 'Génie Logiciel & Systèmes', 650000.00), ('INFO-IG', 'Informatique de Gestion', 550000.00), ('DROIT-DA', 'Droit des Affaires', 480000.00);`);
  
  database.run(`INSERT INTO semestres (code, nom) VALUES ('S1', 'Semestre 1'), ('S2', 'Semestre 2');`);
  
  database.run(`INSERT INTO matieres (code, nom, filiere_id, semestre_id, professeur, support_cours) VALUES 
    ('ALG-101', 'Algorithmique & Structures de Données', 1, 1, 'Dr. Kouassi Marc', 'cours_algorithmique.pdf'),
    ('WEB-102', 'Développement Web PHP/MySQL', 1, 1, 'Prof. Diarra Ibrahim', 'cours_php_mysql.pdf'),
    ('BDD-201', 'Bases de Données Relationnelles', 1, 2, 'Dr. Traoré Aminata', 'cours_sql.pdf'),
    ('DROIT-101', 'Introduction au Droit Privé', 3, 1, 'Prof. Sawadogo Paul', 'cours_droit_prive.pdf');`);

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

export function moveToTrash(table: string, id: number, deleted_by: string = 'Admin') {
  const row = queryOne(`SELECT * FROM ${table} WHERE id = ?`, [id]);
  if (row) {
    const jsonStr = JSON.stringify(row);
    executeRun(
      "INSERT INTO corbeille (table_origine, id_origine, donnees_json, supprime_par) VALUES (?, ?, ?, ?)",
      [table, id, jsonStr, deleted_by]
    );

    // Try soft delete if column exists, else hard delete
    try {
      executeRun(`UPDATE ${table} SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?`, [id]);
    } catch {
      executeRun(`DELETE FROM ${table} WHERE id = ?`, [id]);
    }
  }
}
