import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import JSZip from 'jszip';

import {
  initDatabase,
  queryAll,
  queryOne,
  executeRun,
  logHistory,
  moveToTrash,
  generateMySQLDump
} from './src/db.js';

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Multer Upload setup for course materials & supports
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + '-' + file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_'));
  }
});
const upload = multer({ storage });

app.use('/uploads', express.static(uploadsDir));

// Helper for Session / Simple Token State
interface SessionUser {
  type: 'admin' | 'etudiant';
  id: number;
  nom: string;
  prenom: string;
  email?: string;
  matricule?: string;
  filiere_id?: number;
}

// Global active session storage
let activeSessions: Record<string, SessionUser> = {};

function getSessionUser(req: Request): SessionUser | null {
  const token = req.headers['authorization']?.replace('Bearer ', '');
  if (token && activeSessions[token]) {
    return activeSessions[token];
  }
  return null;
}

async function startServer() {
  await initDatabase();

  // ==========================================
  // AUTHENTICATION ROUTES
  // ==========================================

  // Admin Login
  app.post('/api/auth/admin-login', (req: Request, res: Response) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Veuillez saisir votre email et mot de passe.' });
    }

    const admin = queryOne("SELECT * FROM administrateurs WHERE email = ?", [email.trim()]);
    if (!admin) {
      return res.status(401).json({ error: 'Identifiants d\'administration incorrects.' });
    }

    const validPassword = bcrypt.compareSync(password, admin.mot_de_passe);
    if (!validPassword) {
      return res.status(401).json({ error: 'Identifiants d\'administration incorrects.' });
    }

    const token = 'admin_token_' + Date.now() + '_' + Math.random().toString(36).substr(2);
    const userSession: SessionUser = {
      type: 'admin',
      id: admin.id,
      nom: admin.nom,
      prenom: admin.prenom,
      email: admin.email
    };
    activeSessions[token] = userSession;

    logHistory('admin', admin.id, `${admin.nom} ${admin.prenom}`, 'Connexion', 'Connexion réussie à l\'espace d\'administration');

    res.json({
      success: true,
      token,
      user: userSession
    });
  });

  // Student Login (Filière, Matricule, Password)
  app.post('/api/auth/student-login', (req: Request, res: Response) => {
    const { filiere_id, matricule, password } = req.body;

    if (!matricule || !password) {
      return res.status(400).json({ error: 'Veuillez remplir la filière, le matricule et le mot de passe.' });
    }

    // Check Global Block setting
    const globalBlock = queryOne("SELECT valeur FROM parametres WHERE cle = 'blocage_espace_etudiant'");
    if (globalBlock && globalBlock.valeur === '1') {
      return res.status(403).json({ error: 'L\'accès à l\'espace étudiant est actuellement bloqué par l\'administration.' });
    }

    const student = queryOne("SELECT * FROM etudiants WHERE matricule = ? AND deleted_at IS NULL", [matricule.trim()]);
    if (!student) {
      return res.status(401).json({ error: 'Matricule ou mot de passe incorrect.' });
    }

    // Check Individual Block
    if (student.est_bloque === 1) {
      return res.status(403).json({ error: 'Votre compte étudiant a été bloqué par l\'administration.' });
    }

    const validPassword = bcrypt.compareSync(password, student.mot_de_passe);
    if (!validPassword) {
      return res.status(401).json({ error: 'Matricule ou mot de passe incorrect.' });
    }

    const token = 'student_token_' + Date.now() + '_' + Math.random().toString(36).substr(2);
    const userSession: SessionUser = {
      type: 'etudiant',
      id: student.id,
      nom: student.nom,
      prenom: student.prenom,
      matricule: student.matricule,
      filiere_id: Number(filiere_id) || undefined
    };
    activeSessions[token] = userSession;

    logHistory('etudiant', student.id, `${student.nom} ${student.prenom}`, 'Connexion Étudiant', `Connexion de l'étudiant ${student.matricule}`);

    res.json({
      success: true,
      token,
      user: userSession
    });
  });

  // Get current user session
  app.get('/api/auth/me', (req: Request, res: Response) => {
    const user = getSessionUser(req);
    if (!user) {
      return res.status(401).json({ authenticated: false });
    }

    // Verify if student block happened in real time
    if (user.type === 'etudiant') {
      const globalBlock = queryOne("SELECT valeur FROM parametres WHERE cle = 'blocage_espace_etudiant'");
      if (globalBlock && globalBlock.valeur === '1') {
        return res.status(403).json({ authenticated: false, error: 'Accès bloqué par l\'administration' });
      }
      const st = queryOne("SELECT est_bloque FROM etudiants WHERE id = ?", [user.id]);
      if (st && st.est_bloque === 1) {
        return res.status(403).json({ authenticated: false, error: 'Compte étudiant bloqué' });
      }
    }

    res.json({ authenticated: true, user });
  });

  // Logout
  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = req.headers['authorization']?.replace('Bearer ', '');
    if (token && activeSessions[token]) {
      delete activeSessions[token];
    }
    res.json({ success: true });
  });

  // ==========================================
  // ADMINISTRATION ROUTES
  // ==========================================

  // Dashboard Metrics & Recent Actions
  app.get('/api/admin/dashboard', (req: Request, res: Response) => {
    const totalEtudiants = queryOne("SELECT COUNT(*) as cnt FROM etudiants WHERE deleted_at IS NULL")?.cnt || 0;
    const totalPaiements = queryOne("SELECT COALESCE(SUM(montant), 0) as total FROM paiements WHERE deleted_at IS NULL")?.total || 0;
    const totalMatieres = queryOne("SELECT COUNT(*) as cnt FROM matieres WHERE deleted_at IS NULL")?.cnt || 0;
    const totalFilieres = queryOne("SELECT COUNT(*) as cnt FROM filieres WHERE deleted_at IS NULL")?.cnt || 0;

    const recentActions = queryAll("SELECT * FROM historique ORDER BY date_action DESC LIMIT 10");
    const globalBlock = queryOne("SELECT valeur FROM parametres WHERE cle = 'blocage_espace_etudiant'")?.valeur === '1';

    res.json({
      totalEtudiants,
      totalPaiements,
      totalMatieres,
      totalFilieres,
      recentActions,
      globalBlock
    });
  });

  // Toggle Global Student Block
  app.post('/api/admin/toggle-global-block', (req: Request, res: Response) => {
    const current = queryOne("SELECT valeur FROM parametres WHERE cle = 'blocage_espace_etudiant'");
    const newVal = current && current.valeur === '1' ? '0' : '1';

    executeRun("UPDATE parametres SET valeur = ? WHERE cle = 'blocage_espace_etudiant'", [newVal]);

    logHistory(
      'admin',
      1,
      'Admin',
      'Blocage Général',
      newVal === '1' ? 'Blocage de l\'espace étudiant activé' : 'Déblocage de l\'espace étudiant'
    );

    res.json({ success: true, globalBlock: newVal === '1' });
  });

  // Student Search / List (Uses text search input, NOT dropdown!)
  app.get('/api/admin/etudiants', (req: Request, res: Response) => {
    const search = req.query.q ? String(req.query.q).trim() : '';
    let sql = `
      SELECT e.*, a.libelle as annee_academique_nom, f.nom as filiere_nom, f.id as filiere_id
      FROM etudiants e
      LEFT JOIN annees_academiques a ON e.annee_academique_id = a.id
      LEFT JOIN (
        SELECT i1.* FROM inscriptions i1
        INNER JOIN (
          SELECT etudiant_id, MAX(id) as max_id FROM inscriptions WHERE deleted_at IS NULL GROUP BY etudiant_id
        ) i2 ON i1.id = i2.max_id
      ) i ON i.etudiant_id = e.id
      LEFT JOIN filieres f ON i.filiere_id = f.id
      WHERE e.deleted_at IS NULL
    `;
    const params: any[] = [];

    if (search) {
      sql += ` AND (e.matricule LIKE ? OR e.nom LIKE ? OR e.prenom LIKE ? OR e.email LIKE ? OR e.telephone LIKE ? OR f.nom LIKE ?)`;
      const term = `%${search}%`;
      params.push(term, term, term, term, term, term);
    }

    sql += ` ORDER BY e.id DESC`;

    const etudiants = queryAll(sql, params);
    res.json(etudiants);
  });

  // Create Student
  app.post('/api/admin/etudiants', (req: Request, res: Response) => {
    const {
      nom, prenom, annee_academique_id, filiere_id, date_naissance,
      lieu_naissance, sexe, telephone, email, tuteur, mot_de_passe
    } = req.body;

    if (!nom || !prenom || !annee_academique_id || !filiere_id || !mot_de_passe) {
      return res.status(400).json({ error: 'Champs obligatoires manquants (Nom, Prénom, Année, Filière, Mot de passe).' });
    }

    const yearNum = new Date().getFullYear();
    const randomNum = Math.floor(100 + Math.random() * 900);
    const matricule = `ETU-${yearNum}-${randomNum}`;
    const passwordHash = bcrypt.hashSync(mot_de_passe, 10);

    const result = executeRun(
      `INSERT INTO etudiants (matricule, nom, prenom, annee_academique_id, date_naissance, lieu_naissance, sexe, telephone, email, tuteur, mot_de_passe, statut, est_bloque)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'actif', 0)`,
      [
        matricule, nom.trim().toUpperCase(), prenom.trim(), Number(annee_academique_id),
        date_naissance || null, lieu_naissance || null, sexe || 'M',
        telephone || null, email || null, tuteur || null, passwordHash
      ]
    );

    const etudiant_id = result.lastInsertRowid;

    // Create central Inscription record
    executeRun(
      `INSERT INTO inscriptions (etudiant_id, filiere_id, annee_academique_id, statut) VALUES (?, ?, ?, 'valide')`,
      [etudiant_id, Number(filiere_id), Number(annee_academique_id)]
    );

    logHistory('admin', 1, 'Admin', 'Ajout Étudiant', `Création de l'étudiant ${nom} ${prenom} (${matricule})`);

    res.json({ success: true, matricule, id: etudiant_id });
  });

  // Edit Student
  app.put('/api/admin/etudiants/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const {
      nom, prenom, annee_academique_id, filiere_id, date_naissance, lieu_naissance, sexe, telephone, email, tuteur, mot_de_passe
    } = req.body;

    let sql = `UPDATE etudiants SET nom = ?, prenom = ?, date_naissance = ?, lieu_naissance = ?, sexe = ?, telephone = ?, email = ?, tuteur = ?`;
    const params: any[] = [
      nom.trim().toUpperCase(), prenom.trim(), date_naissance || null,
      lieu_naissance || null, sexe || 'M', telephone || null, email || null, tuteur || null
    ];

    if (annee_academique_id) {
      sql += `, annee_academique_id = ?`;
      params.push(Number(annee_academique_id));
    }

    if (mot_de_passe && mot_de_passe.trim() !== '') {
      sql += `, mot_de_passe = ?`;
      params.push(bcrypt.hashSync(mot_de_passe, 10));
    }

    sql += ` WHERE id = ?`;
    params.push(id);

    executeRun(sql, params);

    // Update or insert inscription if filiere_id or annee_academique_id is provided
    if (filiere_id) {
      const existingIns = queryOne("SELECT id FROM inscriptions WHERE etudiant_id = ? AND deleted_at IS NULL ORDER BY id DESC LIMIT 1", [id]);
      if (existingIns) {
        executeRun("UPDATE inscriptions SET filiere_id = ?, annee_academique_id = ? WHERE id = ?", [
          Number(filiere_id),
          annee_academique_id ? Number(annee_academique_id) : 1,
          existingIns.id
        ]);
      } else {
        executeRun("INSERT INTO inscriptions (etudiant_id, filiere_id, annee_academique_id, statut) VALUES (?, ?, ?, 'valide')", [
          id,
          Number(filiere_id),
          annee_academique_id ? Number(annee_academique_id) : 1
        ]);
      }
    }

    logHistory('admin', 1, 'Admin', 'Modification Étudiant', `Mise à jour des informations de l'étudiant ${nom} ${prenom} (ID ${id})`);

    res.json({ success: true });
  });

  // Soft Delete Student to Trash
  app.delete('/api/admin/etudiants/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const student = queryOne("SELECT * FROM etudiants WHERE id = ?", [id]);
    if (student) {
      moveToTrash('etudiants', id, 'Admin');
      logHistory('admin', 1, 'Admin', 'Suppression Étudiant', `Mise en corbeille de l'étudiant ${student.nom} ${student.prenom} (${student.matricule})`);
    }
    res.json({ success: true });
  });

  // Toggle Student Block / Unblock
  app.post('/api/admin/etudiants/:id/block', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const student = queryOne("SELECT * FROM etudiants WHERE id = ?", [id]);
    if (!student) {
      return res.status(404).json({ error: 'Étudiant introuvable.' });
    }

    const newBlockState = student.est_bloque === 1 ? 0 : 1;
    executeRun("UPDATE etudiants SET est_bloque = ? WHERE id = ?", [newBlockState, id]);

    logHistory(
      'admin',
      1,
      'Admin',
      newBlockState === 1 ? 'Blocage Étudiant' : 'Déblocage Étudiant',
      `Étudiant ${student.nom} ${student.prenom} (${student.matricule}) ${newBlockState === 1 ? 'bloqué' : 'débloqué'}`
    );

    res.json({ success: true, est_bloque: newBlockState });
  });

  // Filières API
  app.get('/api/admin/filieres', (_req: Request, res: Response) => {
    const filieres = queryAll("SELECT * FROM filieres WHERE deleted_at IS NULL ORDER BY code ASC");
    res.json(filieres);
  });

  app.post('/api/admin/filieres', (req: Request, res: Response) => {
    const { code, nom, prix } = req.body;
    if (!code || !nom || prix === undefined) {
      return res.status(400).json({ error: 'Le code, le nom et le prix sont obligatoires.' });
    }
    executeRun("INSERT INTO filieres (code, nom, prix) VALUES (?, ?, ?)", [code.trim().toUpperCase(), nom.trim(), Number(prix)]);
    logHistory('admin', 1, 'Admin', 'Ajout Filière', `Création de la filière ${code} - ${nom}`);
    res.json({ success: true });
  });

  app.put('/api/admin/filieres/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const { code, nom, prix } = req.body;
    executeRun("UPDATE filieres SET code = ?, nom = ?, prix = ? WHERE id = ?", [code.trim().toUpperCase(), nom.trim(), Number(prix), id]);
    logHistory('admin', 1, 'Admin', 'Modification Filière', `Mise à jour de la filière ID ${id}`);
    res.json({ success: true });
  });

  app.delete('/api/admin/filieres/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    moveToTrash('filieres', id, 'Admin');
    logHistory('admin', 1, 'Admin', 'Suppression Filière', `Mise en corbeille de la filière ID ${id}`);
    res.json({ success: true });
  });

  // Semestres API
  app.get('/api/admin/semestres', (_req: Request, res: Response) => {
    const semestres = queryAll("SELECT * FROM semestres WHERE deleted_at IS NULL ORDER BY code ASC");
    res.json(semestres);
  });

  app.post('/api/admin/semestres', (req: Request, res: Response) => {
    const { code, nom } = req.body;
    executeRun("INSERT INTO semestres (code, nom) VALUES (?, ?)", [code.trim().toUpperCase(), nom.trim()]);
    logHistory('admin', 1, 'Admin', 'Ajout Semestre', `Création du semestre ${code} - ${nom}`);
    res.json({ success: true });
  });

  app.put('/api/admin/semestres/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const { code, nom } = req.body;
    executeRun("UPDATE semestres SET code = ?, nom = ? WHERE id = ?", [code.trim().toUpperCase(), nom.trim(), id]);
    res.json({ success: true });
  });

  app.delete('/api/admin/semestres/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    moveToTrash('semestres', id, 'Admin');
    res.json({ success: true });
  });

  // Matières API
  app.get('/api/admin/matieres', (_req: Request, res: Response) => {
    const matieres = queryAll(`
      SELECT m.*, f.nom as filiere_nom, f.code as filiere_code, s.nom as semestre_nom, s.code as semestre_code
      FROM matieres m
      JOIN filieres f ON m.filiere_id = f.id
      JOIN semestres s ON m.semestre_id = s.id
      WHERE m.deleted_at IS NULL
      ORDER BY f.code, s.code, m.code
    `);
    res.json(matieres);
  });

  app.post('/api/admin/matieres', upload.single('support'), (req: Request, res: Response) => {
    const { code, nom, filiere_id, semestre_id, professeur, type_ue } = req.body;
    const filename = req.file ? req.file.filename : null;

    if (!code || !nom || !filiere_id || !semestre_id) {
      return res.status(400).json({ error: 'Veuillez remplir le code, le nom, la filière et le semestre.' });
    }

    executeRun(
      `INSERT INTO matieres (code, nom, filiere_id, semestre_id, professeur, type_ue, support_cours) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [code.trim().toUpperCase(), nom.trim(), Number(filiere_id), Number(semestre_id), professeur || null, type_ue || 'Majeure', filename]
    );

    logHistory('admin', 1, 'Admin', 'Ajout Matière', `Création de la matière LMD ${code} - ${nom} (${type_ue || 'Majeure'})`);
    res.json({ success: true });
  });

  app.put('/api/admin/matieres/:id', upload.single('support'), (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const { code, nom, filiere_id, semestre_id, professeur, type_ue } = req.body;
    const filename = req.file ? req.file.filename : undefined;

    let sql = `UPDATE matieres SET code = ?, nom = ?, filiere_id = ?, semestre_id = ?, professeur = ?, type_ue = ?`;
    const params: any[] = [code.trim().toUpperCase(), nom.trim(), Number(filiere_id), Number(semestre_id), professeur || null, type_ue || 'Majeure'];

    if (filename) {
      sql += `, support_cours = ?`;
      params.push(filename);
    }

    sql += ` WHERE id = ?`;
    params.push(id);

    executeRun(sql, params);
    logHistory('admin', 1, 'Admin', 'Modification Matière', `Mise à jour de la matière ID ${id}`);
    res.json({ success: true });
  });

  app.delete('/api/admin/matieres/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    moveToTrash('matieres', id, 'Admin');
    logHistory('admin', 1, 'Admin', 'Suppression Matière', `Mise en corbeille de la matière ID ${id}`);
    res.json({ success: true });
  });

  // Paiements API per Inscription (with automatic balance calculation: reste = prix_filiere - total_paiements)
  app.get('/api/admin/paiements', (_req: Request, res: Response) => {
    const inscriptions = queryAll(`
      SELECT 
        i.id as inscription_id,
        e.id as etudiant_id,
        e.matricule,
        e.nom as etudiant_nom,
        e.prenom as etudiant_prenom,
        f.nom as filiere_nom,
        f.code as filiere_code,
        f.prix as prix_filiere,
        a.libelle as annee_academique,
        COALESCE(SUM(p.montant), 0) as total_paye
      FROM inscriptions i
      JOIN etudiants e ON i.etudiant_id = e.id
      JOIN filieres f ON i.filiere_id = f.id
      JOIN annees_academiques a ON i.annee_academique_id = a.id
      LEFT JOIN paiements p ON p.inscription_id = i.id AND p.deleted_at IS NULL
      WHERE i.deleted_at IS NULL AND e.deleted_at IS NULL
      GROUP BY i.id
      ORDER BY i.id DESC
    `);

    // Attach payments history & calculate reste
    const data = inscriptions.map((ins: any) => {
      const payments = queryAll("SELECT * FROM paiements WHERE inscription_id = ? AND deleted_at IS NULL ORDER BY date_paiement DESC", [ins.inscription_id]);
      const reste = Math.max(0, ins.prix_filiere - ins.total_paye);
      return {
        ...ins,
        reste,
        historique_paiements: payments
      };
    });

    res.json(data);
  });

  // Record Payment
  app.post('/api/admin/paiements', (req: Request, res: Response) => {
    const { inscription_id, etudiant_id, montant, recu_num } = req.body;
    if (!inscription_id || !etudiant_id || !montant || Number(montant) <= 0) {
      return res.status(400).json({ error: 'Montant de paiement invalide.' });
    }

    const receipt = recu_num ? recu_num.trim() : `REC-${Date.now().toString().slice(-6)}`;
    executeRun(
      "INSERT INTO paiements (inscription_id, etudiant_id, montant, recu_num) VALUES (?, ?, ?, ?)",
      [Number(inscription_id), Number(etudiant_id), Number(montant), receipt]
    );

    const student = queryOne("SELECT * FROM etudiants WHERE id = ?", [etudiant_id]);
    logHistory(
      'admin',
      1,
      'Admin',
      'Paiement Enregistré',
      `Encaissement de ${Number(montant).toLocaleString()} FCFA pour l'étudiant ${student?.nom} ${student?.prenom} (${receipt})`
    );

    res.json({ success: true, recu_num: receipt });
  });

  // Edit Payment
  app.put('/api/admin/paiements/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const { montant, recu_num } = req.body;

    if (!montant || Number(montant) <= 0) {
      return res.status(400).json({ error: 'Montant invalide.' });
    }

    const existing = queryOne("SELECT * FROM paiements WHERE id = ? AND deleted_at IS NULL", [id]);
    if (!existing) {
      return res.status(404).json({ error: 'Paiement introuvable.' });
    }

    const receipt = recu_num ? recu_num.trim() : existing.recu_num;
    executeRun(
      "UPDATE paiements SET montant = ?, recu_num = ? WHERE id = ?",
      [Number(montant), receipt, id]
    );

    logHistory('admin', 1, 'Admin', 'Modification Paiement', `Modification du paiement ID ${id} (${receipt}) : ${Number(montant).toLocaleString()} FCFA`);
    res.json({ success: true });
  });

  // Delete/Cancel Payment
  app.delete('/api/admin/paiements/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const existing = queryOne("SELECT * FROM paiements WHERE id = ? AND deleted_at IS NULL", [id]);
    if (existing) {
      moveToTrash('paiements', id, 'Admin');
      logHistory('admin', 1, 'Admin', 'Annulation Paiement', `Suppression/Annulation du versement ID ${id} (${existing.recu_num})`);
    }
    res.json({ success: true });
  });

  // Réinscription Options & Action (re-enroll student or class)
  app.get('/api/admin/reinscriptions/options', (_req: Request, res: Response) => {
    const annees = queryAll("SELECT * FROM annees_academiques WHERE deleted_at IS NULL ORDER BY id DESC");
    const filieres = queryAll("SELECT * FROM filieres WHERE deleted_at IS NULL ORDER BY code ASC");
    const etudiants = queryAll("SELECT id, matricule, nom, prenom FROM etudiants WHERE deleted_at IS NULL ORDER BY nom, prenom");
    res.json({ annees, filieres, etudiants });
  });

  app.post('/api/admin/reinscription', (req: Request, res: Response) => {
    const { type, etudiant_id, filiere_source_id, nouvelle_filiere_id, nouvelle_annee_id, motif } = req.body;

    if (!nouvelle_filiere_id || !nouvelle_annee_id) {
      return res.status(400).json({ error: 'Veuillez sélectionner la nouvelle filière et la nouvelle année académique.' });
    }

    let count = 0;

    if (type === 'individuel') {
      if (!etudiant_id) {
        return res.status(400).json({ error: 'Veuillez choisir un étudiant à réinscrire.' });
      }

      // Find current active inscription
      const currentIns = queryOne(
        "SELECT * FROM inscriptions WHERE etudiant_id = ? AND deleted_at IS NULL ORDER BY id DESC LIMIT 1",
        [Number(etudiant_id)]
      );

      // Create new inscription record
      const newInsResult = executeRun(
        "INSERT INTO inscriptions (etudiant_id, filiere_id, annee_academique_id, statut) VALUES (?, ?, ?, 'valide')",
        [Number(etudiant_id), Number(nouvelle_filiere_id), Number(nouvelle_annee_id)]
      );

      if (currentIns) {
        executeRun(
          "INSERT INTO reinscriptions (inscription_precedente_id, nouvelle_inscription_id, motif) VALUES (?, ?, ?)",
          [currentIns.id, newInsResult.lastInsertRowid, motif || 'Passage en année supérieure']
        );
      }

      // Update student main record to new academic year
      executeRun("UPDATE etudiants SET annee_academique_id = ? WHERE id = ?", [Number(nouvelle_annee_id), Number(etudiant_id)]);
      count = 1;
    } else {
      // Group / Class Re-enrollment
      if (!filiere_source_id) {
        return res.status(400).json({ error: 'Veuillez choisir la classe/filière d\'origine.' });
      }

      const classStudents = queryAll(`
        SELECT DISTINCT e.id as etudiant_id, i.id as inscription_id
        FROM etudiants e
        JOIN inscriptions i ON i.etudiant_id = e.id
        WHERE i.filiere_id = ? AND i.deleted_at IS NULL AND e.deleted_at IS NULL
      `, [Number(filiere_source_id)]);

      for (const st of classStudents) {
        const newInsResult = executeRun(
          "INSERT INTO inscriptions (etudiant_id, filiere_id, annee_academique_id, statut) VALUES (?, ?, ?, 'valide')",
          [st.etudiant_id, Number(nouvelle_filiere_id), Number(nouvelle_annee_id)]
        );

        executeRun(
          "INSERT INTO reinscriptions (inscription_precedente_id, nouvelle_inscription_id, motif) VALUES (?, ?, ?)",
          [st.inscription_id, newInsResult.lastInsertRowid, motif || 'Réinscription collective']
        );

        executeRun("UPDATE etudiants SET annee_academique_id = ? WHERE id = ?", [Number(nouvelle_annee_id), st.etudiant_id]);
        count++;
      }
    }

    logHistory('admin', 1, 'Admin', 'Réinscription Effectuée', `Réinscription de ${count} étudiant(s) pour la nouvelle année.`);

    res.json({ success: true, count });
  });

  // Saisie des Notes API (Select Academic Year -> Filiere -> Semestre)
  app.get('/api/admin/notes/grid', (req: Request, res: Response) => {
    const annee_id = Number(req.query.annee_id);
    const filiere_id = Number(req.query.filiere_id);
    const semestre_id = Number(req.query.semestre_id);

    if (!annee_id || !filiere_id || !semestre_id) {
      return res.json({ matieres: [], sans_notes: [], avec_notes: [] });
    }

    // Get subjects for this program and semester
    const matieres = queryAll(
      "SELECT * FROM matieres WHERE filiere_id = ? AND semestre_id = ? AND deleted_at IS NULL ORDER BY code ASC",
      [filiere_id, semestre_id]
    );

    // Get all enrolled students in this program and year
    const enrolledStudents = queryAll(`
      SELECT DISTINCT e.id, e.matricule, e.nom, e.prenom
      FROM etudiants e
      JOIN inscriptions i ON i.etudiant_id = e.id
      WHERE i.filiere_id = ? AND i.annee_academique_id = ? AND e.deleted_at IS NULL AND i.deleted_at IS NULL
      ORDER BY e.nom, e.prenom
    `, [filiere_id, annee_id]);

    const sans_notes: any[] = [];
    const avec_notes: any[] = [];

    for (const student of enrolledStudents) {
      // Get grades for student across these matieres
      const grades = queryAll(`
        SELECT matiere_id, note_classe, note_examen, note FROM notes
        WHERE etudiant_id = ? AND filiere_id = ? AND semestre_id = ? AND annee_academique_id = ? AND deleted_at IS NULL
      `, [student.id, filiere_id, semestre_id, annee_id]);

      const gradeMap: Record<number, { note_classe: number; note_examen: number; note: number }> = {};
      grades.forEach((g: any) => {
        gradeMap[g.matiere_id] = {
          note_classe: g.note_classe ?? g.note ?? 0,
          note_examen: g.note_examen ?? g.note ?? 0,
          note: g.note ?? 0
        };
      });

      const studentData = {
        ...student,
        notes: gradeMap
      };

      if (grades.length === 0) {
        sans_notes.push(studentData);
      } else {
        avec_notes.push(studentData);
      }
    }

    res.json({ matieres, sans_notes, avec_notes });
  });

  // Save Notes Matrix
  app.post('/api/admin/notes/save', (req: Request, res: Response) => {
    const { annee_id, filiere_id, semestre_id, gradesMatrix } = req.body;
    // gradesMatrix format: [ { etudiant_id, matiere_id, note_classe, note_examen } ]

    if (!Array.isArray(gradesMatrix)) {
      return res.status(400).json({ error: 'Format de notes invalide.' });
    }

    let savedCount = 0;
    for (const item of gradesMatrix) {
      const { etudiant_id, matiere_id, note_classe, note_examen, note } = item;
      const nc = Math.min(20, Math.max(0, Number(note_classe) || 0));
      const ne = Math.min(20, Math.max(0, Number(note_examen) || 0));
      const numNote = note !== undefined && note !== null ? Math.min(20, Math.max(0, Number(note))) : Math.min(20, Math.max(0, Number((nc * 0.4 + ne * 0.6).toFixed(2))));

      const existing = queryOne(`
        SELECT id FROM notes
        WHERE etudiant_id = ? AND matiere_id = ? AND filiere_id = ? AND semestre_id = ? AND annee_academique_id = ?
      `, [etudiant_id, matiere_id, filiere_id, semestre_id, annee_id]);

      if (existing) {
        executeRun("UPDATE notes SET note_classe = ?, note_examen = ?, note = ? WHERE id = ?", [nc, ne, numNote, existing.id]);
      } else {
        executeRun(
          `INSERT INTO notes (etudiant_id, matiere_id, filiere_id, semestre_id, annee_academique_id, note_classe, note_examen, note)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [etudiant_id, matiere_id, filiere_id, semestre_id, annee_id, nc, ne, numNote]
        );
      }
      savedCount++;
    }

    logHistory('admin', 1, 'Admin', 'Saisie de Notes', `Enregistrement de ${savedCount} note(s).`);

    res.json({ success: true, count: savedCount });
  });

  app.delete('/api/admin/notes/reset', (req: Request, res: Response) => {
    const { annee_id, filiere_id, semestre_id } = req.body;
    if (!annee_id || !filiere_id || !semestre_id) {
      return res.status(400).json({ error: 'Filtres invalides pour réinitialiser.' });
    }
    executeRun(
      "DELETE FROM notes WHERE annee_academique_id = ? AND filiere_id = ? AND semestre_id = ?",
      [Number(annee_id), Number(filiere_id), Number(semestre_id)]
    );
    logHistory('admin', 1, 'Admin', 'Réinitialisation Notes', `Notes effacées pour l'année ${annee_id}, filière ${filiere_id}, semestre ${semestre_id}`);
    res.json({ success: true });
  });

  app.delete('/api/admin/notes/student', (req: Request, res: Response) => {
    const { etudiant_id, annee_id, filiere_id, semestre_id } = req.body;
    if (!etudiant_id || !annee_id || !filiere_id || !semestre_id) {
      return res.status(400).json({ error: 'Paramètres manquants pour supprimer les notes.' });
    }
    const student = queryOne("SELECT * FROM etudiants WHERE id = ?", [Number(etudiant_id)]);
    executeRun(
      "DELETE FROM notes WHERE etudiant_id = ? AND annee_academique_id = ? AND filiere_id = ? AND semestre_id = ?",
      [Number(etudiant_id), Number(annee_id), Number(filiere_id), Number(semestre_id)]
    );
    logHistory('admin', 1, 'Admin', 'Suppression Notes Étudiant', `Notes supprimées pour l'étudiant ${student?.nom || ''} ${student?.prenom || ''}`);
    res.json({ success: true });
  });

  // Historique API
  app.get('/api/admin/historique', (_req: Request, res: Response) => {
    const history = queryAll("SELECT * FROM historique ORDER BY date_action DESC LIMIT 100");
    res.json(history);
  });

  app.delete('/api/admin/historique', (_req: Request, res: Response) => {
    executeRun("DELETE FROM historique");
    logHistory('admin', 1, 'Admin', 'Purge Historique', "Historique des événements effacé.");
    res.json({ success: true });
  });

  // Administrateurs API
  app.get('/api/admin/administrateurs', (_req: Request, res: Response) => {
    const admins = queryAll("SELECT id, nom, prenom, email, role, date_creation FROM administrateurs ORDER BY id ASC");
    res.json(admins);
  });

  app.post('/api/admin/administrateurs', (req: Request, res: Response) => {
    const { nom, prenom, email, password } = req.body;
    if (!nom || !prenom || !email || !password) {
      return res.status(400).json({ error: 'Tous les champs sont requis.' });
    }
    const hash = bcrypt.hashSync(password, 10);
    executeRun("INSERT INTO administrateurs (nom, prenom, email, mot_de_passe) VALUES (?, ?, ?, ?)", [nom.trim(), prenom.trim(), email.trim(), hash]);
    logHistory('admin', 1, 'Admin', 'Ajout Admin', `Création du compte administrateur pour ${email}`);
    res.json({ success: true });
  });

  app.delete('/api/admin/administrateurs/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const count = queryOne("SELECT COUNT(*) as cnt FROM administrateurs")?.cnt || 0;
    if (count <= 1) {
      return res.status(400).json({ error: 'Impossible de supprimer le dernier compte administrateur.' });
    }
    const admin = queryOne("SELECT * FROM administrateurs WHERE id = ?", [id]);
    if (admin) {
      executeRun("DELETE FROM administrateurs WHERE id = ?", [id]);
      logHistory('admin', 1, 'Admin', 'Suppression Admin', `Suppression de l'administrateur ${admin.email}`);
    }
    res.json({ success: true });
  });

  // Années Académiques API
  app.get('/api/admin/annees', (_req: Request, res: Response) => {
    const annees = queryAll("SELECT * FROM annees_academiques WHERE deleted_at IS NULL ORDER BY id DESC");
    res.json(annees);
  });

  app.post('/api/admin/annees', (req: Request, res: Response) => {
    const { libelle } = req.body;
    if (!libelle) return res.status(400).json({ error: 'Libellé obligatoire.' });
    executeRun("INSERT INTO annees_academiques (libelle, est_active) VALUES (?, 0)", [libelle.trim()]);
    logHistory('admin', 1, 'Admin', 'Ajout Année', `Création de l'année académique ${libelle}`);
    res.json({ success: true });
  });

  app.post('/api/admin/annees/:id/activate', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    executeRun("UPDATE annees_academiques SET est_active = 0");
    executeRun("UPDATE annees_academiques SET est_active = 1 WHERE id = ?", [id]);
    logHistory('admin', 1, 'Admin', 'Activation Année', `Changement de l'année académique active (ID ${id})`);
    res.json({ success: true });
  });

  app.delete('/api/admin/annees/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const annee = queryOne("SELECT * FROM annees_academiques WHERE id = ?", [id]);
    if (!annee) {
      return res.status(404).json({ error: 'Année académique introuvable.' });
    }
    if (annee.est_active === 1) {
      return res.status(400).json({ error: 'Impossible de supprimer l\'année académique active.' });
    }
    moveToTrash('annees_academiques', id, 'Admin');
    logHistory('admin', 1, 'Admin', 'Suppression Année', `Mise en corbeille de l'année académique ${annee.libelle}`);
    res.json({ success: true });
  });

  // Corbeille API (Trash restore & permanent delete)
  app.get('/api/admin/corbeille', (_req: Request, res: Response) => {
    const items = queryAll("SELECT * FROM corbeille ORDER BY date_suppression DESC");
    res.json(items);
  });

  app.post('/api/admin/corbeille/:id/restore', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const item = queryOne("SELECT * FROM corbeille WHERE id = ?", [id]);
    if (!item) return res.status(404).json({ error: 'Élément introuvable en corbeille.' });

    // Clear deleted_at in original table
    try {
      executeRun(`UPDATE ${item.table_origine} SET deleted_at = NULL WHERE id = ?`, [item.id_origine]);
    } catch {
      // Re-insert if hard deleted
      const data = JSON.parse(item.donnees_json);
      const keys = Object.keys(data).join(', ');
      const placeholders = Object.keys(data).map(() => '?').join(', ');
      const values = Object.values(data);
      executeRun(`INSERT INTO ${item.table_origine} (${keys}) VALUES (${placeholders})`, values);
    }

    executeRun("DELETE FROM corbeille WHERE id = ?", [id]);
    logHistory('admin', 1, 'Admin', 'Restauration Corbeille', `Restauration de l'élément ID ${item.id_origine} (${item.table_origine})`);

    res.json({ success: true });
  });

  app.delete('/api/admin/corbeille/empty', (_req: Request, res: Response) => {
    const items = queryAll("SELECT * FROM corbeille");
    for (const item of items) {
      try {
        executeRun(`DELETE FROM ${item.table_origine} WHERE id = ?`, [item.id_origine]);
      } catch {}
    }
    executeRun("DELETE FROM corbeille");
    logHistory('admin', 1, 'Admin', 'Corbeille Vidée', "Corbeille entièrement vidée.");
    res.json({ success: true });
  });

  app.delete('/api/admin/corbeille/:id/permanent', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const item = queryOne("SELECT * FROM corbeille WHERE id = ?", [id]);
    if (item) {
      // Permanently delete from target table if soft deleted
      try {
        executeRun(`DELETE FROM ${item.table_origine} WHERE id = ?`, [item.id_origine]);
      } catch {}
      executeRun("DELETE FROM corbeille WHERE id = ?", [id]);
      logHistory('admin', 1, 'Admin', 'Suppression Définitive', `Purge définitive de l'élément ID ${item.id_origine} (${item.table_origine})`);
    }
    res.json({ success: true });
  });

  // Export MySQL Dump endpoint for WAMP
  app.get('/api/admin/export-mysql', (_req: Request, res: Response) => {
    try {
      const sqlDump = generateMySQLDump();
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="univ_wamp_database.sql"');
      res.send(sqlDump);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Erreur lors de la génération du dump MySQL.' });
    }
  });

  // ==========================================
  // STUDENT SPACE ROUTES
  // ==========================================

  // Student Profile
  app.get('/api/student/profil', (req: Request, res: Response) => {
    const user = getSessionUser(req);
    if (!user || user.type !== 'etudiant') return res.status(401).json({ error: 'Non autorisé' });

    const student = queryOne(`
      SELECT e.*, a.libelle as annee_academique_nom
      FROM etudiants e
      LEFT JOIN annees_academiques a ON e.annee_academique_id = a.id
      WHERE e.id = ?
    `, [user.id]);

    const activeInscription = queryOne(`
      SELECT i.*, f.nom as filiere_nom, f.code as filiere_code, f.prix as filiere_prix
      FROM inscriptions i
      JOIN filieres f ON i.filiere_id = f.id
      WHERE i.etudiant_id = ? AND i.deleted_at IS NULL
      ORDER BY i.id DESC LIMIT 1
    `, [user.id]);

    res.json({ student, inscription: activeInscription });
  });

  // Update Student Profile Details by Student
  app.put('/api/student/profile', (req: Request, res: Response) => {
    const user = getSessionUser(req);
    if (!user || user.type !== 'etudiant') return res.status(401).json({ error: 'Non autorisé' });

    const { date_naissance, lieu_naissance, sexe, telephone, email, tuteur } = req.body;

    executeRun(`
      UPDATE etudiants 
      SET date_naissance = ?, lieu_naissance = ?, sexe = ?, telephone = ?, email = ?, tuteur = ?
      WHERE id = ?
    `, [
      date_naissance || null,
      lieu_naissance || null,
      sexe || 'M',
      telephone || null,
      email || null,
      tuteur || null,
      user.id
    ]);

    const student = queryOne("SELECT * FROM etudiants WHERE id = ?", [user.id]);
    const studentName = student ? `${student.nom} ${student.prenom}` : user.nom;

    logHistory('etudiant', user.id, studentName, 'Mise à jour Profil Étudiant', `L'étudiant ${studentName} (${user.matricule || 'N/A'}) a mis à jour ses coordonnées personnelles`);

    res.json({ success: true, message: 'Informations mises à jour avec succès.' });
  });

  // Change Password (with length constraint: min 6, max 10 chars)
  app.post('/api/student/change-password', (req: Request, res: Response) => {
    const user = getSessionUser(req);
    if (!user || user.type !== 'etudiant') return res.status(401).json({ error: 'Non autorisé' });

    const { new_password } = req.body;
    if (!new_password || new_password.length < 6 || new_password.length > 10) {
      return res.status(400).json({ error: 'Le mot de passe doit comporter entre 6 et 10 caractères.' });
    }

    const hash = bcrypt.hashSync(new_password, 10);
    executeRun("UPDATE etudiants SET mot_de_passe = ? WHERE id = ?", [hash, user.id]);

    logHistory('etudiant', user.id, user.nom, 'Changement Mot de Passe', 'L\'étudiant a modifié son mot de passe');
    res.json({ success: true });
  });

  // Student Course Materials
  app.get('/api/student/supports', (req: Request, res: Response) => {
    const user = getSessionUser(req);
    if (!user || user.type !== 'etudiant') return res.status(401).json({ error: 'Non autorisé' });

    const ins = queryOne("SELECT filiere_id FROM inscriptions WHERE etudiant_id = ? AND deleted_at IS NULL ORDER BY id DESC LIMIT 1", [user.id]);
    if (!ins) return res.json([]);

    const matieres = queryAll(`
      SELECT m.*, s.nom as semestre_nom, s.code as semestre_code
      FROM matieres m
      JOIN semestres s ON m.semestre_id = s.id
      WHERE m.filiere_id = ? AND m.deleted_at IS NULL
      ORDER BY s.code, m.code
    `, [ins.filiere_id]);

    res.json(matieres);
  });

  // Student Bulletin & Report Card Calculation
  app.get('/api/student/bulletin', (req: Request, res: Response) => {
    const user = getSessionUser(req);
    if (!user || user.type !== 'etudiant') return res.status(401).json({ error: 'Non autorisé' });

    const student = queryOne("SELECT * FROM etudiants WHERE id = ?", [user.id]);
    const ins = queryOne(`
      SELECT i.*, f.nom as filiere_nom, f.code as filiere_code, a.libelle as annee_academique
      FROM inscriptions i
      JOIN filieres f ON i.filiere_id = f.id
      JOIN annees_academiques a ON i.annee_academique_id = a.id
      WHERE i.etudiant_id = ? AND i.deleted_at IS NULL
      ORDER BY i.id DESC LIMIT 1
    `, [user.id]);

    if (!ins) return res.json({ student, notes: [], moyennes: null });

    const notesRaw = queryAll(`
      SELECT n.*, m.nom as matiere_nom, m.code as matiere_code, COALESCE(m.credit, 6) as credit, COALESCE(m.type_ue, 'Majeure') as type_ue, s.code as semestre_code, s.nom as semestre_nom
      FROM notes n
      JOIN matieres m ON n.matiere_id = m.id
      JOIN semestres s ON n.semestre_id = s.id
      WHERE n.etudiant_id = ? AND n.filiere_id = ? AND n.annee_academique_id = ? AND n.deleted_at IS NULL
      ORDER BY s.code, m.code
    `, [user.id, ins.filiere_id, ins.annee_academique_id]);

    const notes = notesRaw.map((n: any) => {
      const nc = n.note_classe !== null && n.note_classe !== undefined ? n.note_classe : n.note;
      const ne = n.note_examen !== null && n.note_examen !== undefined ? n.note_examen : n.note;
      const mg = Number(((nc * 0.4) + (ne * 0.6)).toFixed(2));
      const finalNote = n.note > 0 ? n.note : mg;
      
      let mention = 'Ajourné';
      if (finalNote >= 16) mention = 'Très Bien';
      else if (finalNote >= 14) mention = 'Bien';
      else if (finalNote >= 12) mention = 'Assez Bien';
      else if (finalNote >= 10) mention = 'Passable';

      const statut = finalNote >= 10 ? 'Validé' : 'Ajourné';
      const credit = n.credit || 6;

      return {
        ...n,
        note_classe: nc,
        note_examen: ne,
        moyenne_generale: finalNote,
        note: finalNote,
        credit,
        mention,
        statut
      };
    });

    // Calculate S1 & S2 averages
    const notesS1 = notes.filter((n: any) => n.semestre_code === 'S1');
    const notesS2 = notes.filter((n: any) => n.semestre_code === 'S2');

    const moyS1 = notesS1.length > 0 ? notesS1.reduce((acc: number, val: any) => acc + val.moyenne_generale, 0) / notesS1.length : null;
    const moyS2 = notesS2.length > 0 ? notesS2.reduce((acc: number, val: any) => acc + val.moyenne_generale, 0) / notesS2.length : null;

    let totalCreditsValides = 0;
    let totalCreditsPossibles = 0;
    notes.forEach((n: any) => {
      totalCreditsPossibles += n.credit;
      if (n.moyenne_generale >= 10) {
        totalCreditsValides += n.credit;
      }
    });

    let moyAnnuelle: number | null = null;
    if (moyS1 !== null && moyS2 !== null) {
      moyAnnuelle = (moyS1 + moyS2) / 2;
    } else if (moyS1 !== null) {
      moyAnnuelle = moyS1;
    } else if (moyS2 !== null) {
      moyAnnuelle = moyS2;
    }

    let mention = 'En cours';
    let decision = 'En attente';

    if (moyAnnuelle !== null) {
      if (moyAnnuelle >= 16) mention = 'Très Bien';
      else if (moyAnnuelle >= 14) mention = 'Bien';
      else if (moyAnnuelle >= 12) mention = 'Assez Bien';
      else if (moyAnnuelle >= 10) mention = 'Passable';
      else mention = 'Ajourné';

      decision = moyAnnuelle >= 10.0 ? 'Admis' : 'Ajourné';
    }

    res.json({
      student,
      inscription: ins,
      notes,
      moyennes: {
        moyS1: moyS1 !== null ? Number(moyS1.toFixed(2)) : 'N/A',
        moyS2: moyS2 !== null ? Number(moyS2.toFixed(2)) : 'N/A',
        moyAnnuelle: moyAnnuelle !== null ? Number(moyAnnuelle.toFixed(2)) : 'N/A',
        totalCreditsValides,
        totalCreditsPossibles,
        mention,
        decision
      }
    });
  });

  // Student Payments per Enrollment Session
  app.get('/api/student/paiements', (req: Request, res: Response) => {
    const user = getSessionUser(req);
    if (!user || user.type !== 'etudiant') return res.status(401).json({ error: 'Non autorisé' });

    const inscriptions = queryAll(`
      SELECT i.*, f.nom as filiere_nom, f.code as filiere_code, f.prix as filiere_prix, a.libelle as annee_academique
      FROM inscriptions i
      JOIN filieres f ON i.filiere_id = f.id
      JOIN annees_academiques a ON i.annee_academique_id = a.id
      WHERE i.etudiant_id = ? AND i.deleted_at IS NULL
      ORDER BY i.id DESC
    `, [user.id]);

    const result = inscriptions.map((ins: any) => {
      const paiements = queryAll("SELECT * FROM paiements WHERE inscription_id = ? AND deleted_at IS NULL ORDER BY date_paiement DESC", [ins.id]);
      const totalPaye = paiements.reduce((sum: number, p: any) => sum + p.montant, 0);
      const reste = Math.max(0, ins.filiere_prix - totalPaye);

      return {
        inscription_id: ins.id,
        filiere_nom: ins.filiere_nom,
        annee_academique: ins.annee_academique,
        prix_filiere: ins.filiere_prix,
        total_paye: totalPaye,
        reste,
        historique: paiements
      };
    });

    res.json(result);
  });

  // Student Exam Results Summary
  app.get('/api/student/examen', (req: Request, res: Response) => {
    const user = getSessionUser(req);
    if (!user || user.type !== 'etudiant') return res.status(401).json({ error: 'Non autorisé' });

    const ins = queryOne("SELECT * FROM inscriptions WHERE etudiant_id = ? AND deleted_at IS NULL ORDER BY id DESC LIMIT 1", [user.id]);
    if (!ins) {
      return res.json({ moyS1: 'N/A', moyS2: 'N/A', moyAnnuelle: 'N/A', mention: 'N/A', decision: 'N/A' });
    }

    const notesS1 = queryAll("SELECT note FROM notes WHERE etudiant_id = ? AND filiere_id = ? AND annee_academique_id = ? AND semestre_id = 1 AND deleted_at IS NULL", [user.id, ins.filiere_id, ins.annee_academique_id]);
    const notesS2 = queryAll("SELECT note FROM notes WHERE etudiant_id = ? AND filiere_id = ? AND annee_academique_id = ? AND semestre_id = 2 AND deleted_at IS NULL", [user.id, ins.filiere_id, ins.annee_academique_id]);

    const moyS1 = notesS1.length > 0 ? notesS1.reduce((sum: number, n: any) => sum + n.note, 0) / notesS1.length : null;
    const moyS2 = notesS2.length > 0 ? notesS2.reduce((sum: number, n: any) => sum + n.note, 0) / notesS2.length : null;

    let moyAnnuelle: number | null = null;
    if (moyS1 !== null && moyS2 !== null) {
      moyAnnuelle = (moyS1 + moyS2) / 2;
    }

    let mention = 'Non définie';
    let decision = 'En attente';

    if (moyAnnuelle !== null) {
      if (moyAnnuelle >= 16) mention = 'Très Bien';
      else if (moyAnnuelle >= 14) mention = 'Bien';
      else if (moyAnnuelle >= 12) mention = 'Assez Bien';
      else if (moyAnnuelle >= 10) mention = 'Passable';
      else mention = 'Ajourné';

      decision = moyAnnuelle >= 10.0 ? 'Admis' : 'Ajourné';
    }

    res.json({
      moyS1: moyS1 !== null ? Number(moyS1.toFixed(2)) : 'N/A',
      moyS2: moyS2 !== null ? Number(moyS2.toFixed(2)) : 'N/A',
      moyAnnuelle: moyAnnuelle !== null ? Number(moyAnnuelle.toFixed(2)) : 'N/A',
      mention,
      decision
    });
  });

  // Student Academic Program
  app.get('/api/student/programme', (req: Request, res: Response) => {
    const user = getSessionUser(req);
    if (!user || user.type !== 'etudiant') return res.status(401).json({ error: 'Non autorisé' });

    const ins = queryOne(`
      SELECT i.*, f.nom as filiere_nom, a.libelle as annee_academique
      FROM inscriptions i
      JOIN filieres f ON i.filiere_id = f.id
      JOIN annees_academiques a ON i.annee_academique_id = a.id
      WHERE i.etudiant_id = ? AND i.deleted_at IS NULL
      ORDER BY i.id DESC LIMIT 1
    `, [user.id]);

    if (!ins) return res.json({ filiere_nom: '', annee_academique: '', matieres_by_semestre: {} });

    const matieres = queryAll(`
      SELECT m.*, s.nom as semestre_nom, s.code as semestre_code
      FROM matieres m
      JOIN semestres s ON m.semestre_id = s.id
      WHERE m.filiere_id = ? AND m.deleted_at IS NULL
      ORDER BY s.code, m.code
    `, [ins.filiere_id]);

    const grouped: Record<string, any[]> = {};
    matieres.forEach((m: any) => {
      const semKey = `${m.semestre_code} - ${m.semestre_nom}`;
      if (!grouped[semKey]) grouped[semKey] = [];
      grouped[semKey].push(m);
    });

    res.json({
      filiere_nom: ins.filiere_nom,
      annee_academique: ins.annee_academique,
      matieres_by_semestre: grouped
    });
  });

  // Export Complete PHP Source Code + SQL as ZIP
  app.get('/api/export-php-zip', async (_req: Request, res: Response) => {
    const zip = new JSZip();

    // Add SQL Database Dump
    const sqlPath = path.join(process.cwd(), 'database', 'test_univ.sql');
    if (fs.existsSync(sqlPath)) {
      zip.file('database/test_univ.sql', fs.readFileSync(sqlPath, 'utf8'));
    }

    // Recursively add /php_app/ files
    function addDirectoryToZip(dirPath: string, zipFolder: JSZip) {
      const files = fs.readdirSync(dirPath);
      for (const file of files) {
        const fullPath = path.join(dirPath, file);
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
          addDirectoryToZip(fullPath, zipFolder.folder(file)!);
        } else {
          zipFolder.file(file, fs.readFileSync(fullPath));
        }
      }
    }

    const phpAppDir = path.join(process.cwd(), 'php_app');
    if (fs.existsSync(phpAppDir)) {
      addDirectoryToZip(phpAppDir, zip.folder('php_app')!);
    }

    const content = await zip.generateAsync({ type: 'nodebuffer' });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="univergestion_php_app.zip"');
    res.send(content);
  });

  // ==========================================
  // VITE & STATIC FILES SERVING
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server UNIVERGESTION running on http://localhost:${PORT}`);
  });
}

startServer();
