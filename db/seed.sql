-- Akun admin awal (password: admin123 — segera ganti setelah login)
INSERT INTO lms.users (username, password_hash, nama, role) VALUES
 ('admin', '$2b$10$b0HPkx96syJTeFHcx6utVOJMeGLCdARhSeO.kOWiGUHvpiGlccO/K', 'Administrator', 'admin')
ON CONFLICT (username) DO NOTHING;
