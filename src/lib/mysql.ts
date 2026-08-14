import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

// Charge les variables d'environnement depuis le fichier .env
dotenv.config();

/**
 * Configuration de la connexion MySQL pour WAMP Server / phpMyAdmin
 */
export const dbConfig: mysql.PoolOptions = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'test_univ',
  waitForConnections: true,
  connectionLimit: 10,
  maxIdle: 10,
  idleTimeout: 60000,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  decimalNumbers: true
};

/**
 * Pool de connexions MySQL réutilisable
 */
export const pool = mysql.createPool(dbConfig);

/**
 * Teste la connexion à la base de données MySQL locale
 */
export async function testConnection(): Promise<boolean> {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    console.log(`[MySQL] Connecté avec succès à la base '${dbConfig.database}' sur ${dbConfig.host}:${dbConfig.port}`);
    return true;
  } catch (error: any) {
    console.error(`[MySQL] Erreur de connexion à la base de données:`, error.message);
    return false;
  }
}

/**
 * Exécute une requête SQL de type SELECT et retourne un tableau de résultats
 * @param sql Requête SQL avec placeholders '?'
 * @param params Paramètres de la requête
 */
export async function query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  try {
    const [rows] = await pool.execute(sql, params);
    return rows as T[];
  } catch (error) {
    console.error(`[MySQL Query Error] Requête: ${sql}`, error);
    throw error;
  }
}

/**
 * Exécute une requête SQL de type SELECT et retourne le premier enregistrement trouvé
 * @param sql Requête SQL avec placeholders '?'
 * @param params Paramètres de la requête
 */
export async function queryOne<T = any>(sql: string, params: any[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

/**
 * Exécute une requête SQL de modification (INSERT, UPDATE, DELETE)
 * @param sql Requête SQL avec placeholders '?'
 * @param params Paramètres de la requête
 */
export async function execute(
  sql: string,
  params: any[] = []
): Promise<mysql.ResultSetHeader> {
  try {
    const [result] = await pool.execute(sql, params);
    return result as mysql.ResultSetHeader;
  } catch (error) {
    console.error(`[MySQL Execute Error] Requête: ${sql}`, error);
    throw error;
  }
}

export default pool;
