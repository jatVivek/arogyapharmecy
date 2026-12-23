# Hostinger Deployment Checklist (UP FSDA Hospital Pharmacy Portal)

## 1. Create MySQL Database in Hostinger hPanel
1. Log in to **Hostinger hPanel** → **Databases** → **Management**.
2. Create a new MySQL Database and Database User with a strong password.
3. Note down:
   - `DB_HOST` (usually `localhost`)
   - `DB_NAME` (e.g., `u123456789_pharmacy`)
   - `DB_USER` (e.g., `u123456789_admin`)
   - `DB_PASS`

## 2. Import `database.sql` in phpMyAdmin
1. In hPanel → **Databases** → **phpMyAdmin**, click **Enter phpMyAdmin** for your new database.
2. Go to the **Import** tab, select `database.sql`, and click **Import**.
3. Verify that 4 tables (`pharmacy_profile`, `medicines`, `users`, `audit_logs`) are created and seeded with 20 medicines.

## 3. Configure `api/config.php`
1. Open `api/config.php` and update `DB_HOST`, `DB_NAME`, `DB_USER`, and `DB_PASS` with your Hostinger credentials.

## 4. Upload Files to `public_html`
1. Upload all project files (`index.html`, `credentials.html`, `qr-standee.html`, `admin.html`, `.htaccess`, `api/`, `assets/`) to `public_html/` via **File Manager** or **FTP/SFTP**.
2. Ensure PHP version in hPanel (**Advanced → PHP Configuration**) is set to **PHP 8.3** or **PHP 8.4**.

## 5. Post-Deployment Security
1. Open `https://yourdomain.com/admin.html` and log in with `admin` / `fsda2026`.
2. **Important:** Change the default admin password after the demo by updating the `password_hash` in the `users` table (using PHP `password_hash('your_new_password', PASSWORD_DEFAULT)`).
3. Verify `https://yourdomain.com/database.sql` and `https://yourdomain.com/api/config.php` return `403 Forbidden` (protected by `.htaccess`).
