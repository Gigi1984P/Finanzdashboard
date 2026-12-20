-- Auth: Benutzerverwaltung

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255),
  role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user','admin')),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Demo-Benutzer (Passwort: "test1234")
-- Hash wird beim ersten Login oder über API erzeugt
