export interface AdminUser {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role?: string;
}

export interface StudentUser {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  filiere_id?: number;
}

export interface AuthSession {
  authenticated: boolean;
  user?: {
    type: 'admin' | 'etudiant';
    id: number;
    nom: string;
    prenom: string;
    email?: string;
    matricule?: string;
    filiere_id?: number;
  };
}

export interface AnneeAcademique {
  id: number;
  libelle: string;
  est_active: number;
  deleted_at?: string;
}

export interface Filiere {
  id: number;
  code: string;
  nom: string;
  prix: number;
  deleted_at?: string;
}

export interface Semestre {
  id: number;
  code: string;
  nom: string;
  deleted_at?: string;
}

export interface Matiere {
  id: number;
  code: string;
  nom: string;
  filiere_id: number;
  filiere_nom?: string;
  filiere_code?: string;
  semestre_id: number;
  semestre_nom?: string;
  semestre_code?: string;
  professeur?: string;
  type_ue?: 'Majeure' | 'Mineure' | string;
  credit?: number;
  support_cours?: string;
  deleted_at?: string;
}

export interface Note {
  id?: number;
  etudiant_id: number;
  matiere_id: number;
  matiere_nom?: string;
  matiere_code?: string;
  filiere_id: number;
  semestre_id: number;
  semestre_code?: string;
  semestre_nom?: string;
  annee_academique_id: number;
  note_classe: number;
  note_examen: number;
  note: number; // calculated: note_classe * 0.4 + note_examen * 0.6
  credit?: number;
  type_ue?: string;
}

export interface Etudiant {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  annee_academique_id: number;
  annee_academique_nom?: string;
  date_naissance?: string;
  lieu_naissance?: string;
  sexe: 'M' | 'F';
  telephone?: string;
  email?: string;
  tuteur?: string;
  statut: string;
  est_bloque: number;
  deleted_at?: string;
}

export interface InscriptionPaiement {
  inscription_id: number;
  etudiant_id: number;
  matricule: string;
  etudiant_nom: string;
  etudiant_prenom: string;
  filiere_nom: string;
  filiere_code: string;
  prix_filiere: number;
  annee_academique: string;
  total_paye: number;
  reste: number;
  historique_paiements: Array<{
    id: number;
    montant: number;
    date_paiement: string;
    recu_num: string;
  }>;
}

export interface ActionHistorique {
  id: number;
  utilisateur_type: string;
  utilisateur_nom: string;
  action: string;
  details: string;
  ip: string;
  date_action: string;
}

export interface CorbeilleItem {
  id: number;
  table_origine: string;
  id_origine: number;
  donnees_json: string;
  supprime_par: string;
  date_suppression: string;
}
