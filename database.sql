-- UP FSDA-Compliant Hospital Pharmacy Portal
-- Circular: FSDA/OC/2026-27/3208
-- Compatible with MySQL 8.0+ / MariaDB 10.4+ (Hostinger phpMyAdmin)

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+05:30";

CREATE TABLE IF NOT EXISTS `pharmacy_profile` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `address` TEXT NOT NULL,
  `phone` VARCHAR(40) NOT NULL,
  `maps_url` VARCHAR(500) NOT NULL,
  `licences_json` JSON NOT NULL,
  `pharmacists_json` JSON NOT NULL,
  `last_updated` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `medicines` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `brand_name` VARCHAR(200) NOT NULL,
  `generic_name` VARCHAR(255) NOT NULL,
  `manufacturer` VARCHAR(200) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `ptr` DECIMAL(10,2) NOT NULL,
  `ptc` DECIMAL(10,2) NOT NULL,
  `mrp` DECIMAL(10,2) NOT NULL,
  `stock_status` ENUM('In Stock', 'Low Stock', 'Out of Stock') NOT NULL DEFAULT 'In Stock',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_brand` (`brand_name`),
  INDEX `idx_generic` (`generic_name`),
  INDEX `idx_category` (`category`),
  INDEX `idx_stock` (`stock_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(80) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(40) NOT NULL DEFAULT 'admin',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(80) NOT NULL,
  `action_type` VARCHAR(50) NOT NULL,
  `description` TEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed Pharmacy Profile
INSERT INTO `pharmacy_profile` (`id`, `name`, `address`, `phone`, `maps_url`, `licences_json`, `pharmacists_json`, `last_updated`) VALUES
(1,
 'Arogya Multispeciality Hospital Pharmacy (24×7 In-Patient & Retail)',
 'Sector 12, Gomti Nagar, Lucknow, Uttar Pradesh – 226010',
 '+91 522 400 1234',
 'https://maps.google.com/?q=Sector+12+Gomti+Nagar+Lucknow+226010',
 '[
   {"form": "Form 20 (Retail Drug Licence)", "number": "UP/LKO/20/2024/0841", "valid_till": "2029-12-31", "status": "Active"},
   {"form": "Form 21 (Schedule C & C1 Retail)", "number": "UP/LKO/21/2024/0842", "valid_till": "2029-12-31", "status": "Active"},
   {"form": "Form 20B / 21B (Wholesale & Hospital Supply)", "number": "UP/LKO/20B-21B/2024/0843", "valid_till": "2029-12-31", "status": "Active"}
 ]',
 '[
   {"name": "Dr. Ramesh Kumar Verma", "reg_no": "UP-PH/2018/45210", "shift": "Day Shift: 8:00 AM – 8:00 PM", "qualification": "M.Pharm, Reg. Pharmacist"},
   {"name": "Priya Singh", "reg_no": "UP-PH/2021/61892", "shift": "Night Shift: 8:00 PM – 8:00 AM", "qualification": "B.Pharm, Reg. Pharmacist"}
 ]',
 NOW()
) ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

-- Seed Default Admin User: admin / fsda2026
-- Password hash generated with PHP password_hash('fsda2026', PASSWORD_DEFAULT)
INSERT INTO `users` (`username`, `password_hash`, `role`) VALUES
('admin', '$2b$12$DJ38JjAgchwGb2fxjGnHu.1olQ1FsM47ohYbYnH0SKeotD8X/rypS', 'admin')
ON DUPLICATE KEY UPDATE `username` = VALUES(`username`);

-- Seed 20 Realistic Indian Hospital Medicines
INSERT INTO `medicines` (`brand_name`, `generic_name`, `manufacturer`, `category`, `ptr`, `ptc`, `mrp`, `stock_status`) VALUES
('Augmentin 625 Duo', 'Amoxycillin 500mg + Clavulanic Acid 125mg', 'GlaxoSmithKline', 'Antibiotics', 142.50, 171.00, 204.80, 'In Stock'),
('Monocef 1g Inj', 'Ceftriaxone 1000mg Injection', 'Aristo Pharmaceuticals', 'Antibiotics', 44.20, 53.04, 66.50, 'In Stock'),
('Azithral 500', 'Azithromycin 500mg Tablet (5s)', 'Alembic Pharmaceuticals', 'Antibiotics', 84.00, 100.80, 119.50, 'In Stock'),
('Dolo 650', 'Paracetamol 650mg Tablet (15s)', 'Micro Labs Ltd', 'Analgesics', 21.80, 26.16, 33.75, 'In Stock'),
('Zerodol-SP', 'Aceclofenac 100mg + Paracetamol 325mg + Serratiopeptidase 15mg', 'Ipca Laboratories', 'Analgesics', 88.40, 106.08, 128.00, 'In Stock'),
('Pan-D', 'Pantoprazole 40mg + Domperidone 30mg SR', 'Alkem Laboratories', 'Gastro', 136.00, 163.20, 199.00, 'In Stock'),
('Pantocid IV 40mg', 'Pantoprazole 40mg Injection', 'Sun Pharma', 'Gastro', 34.50, 41.40, 52.00, 'In Stock'),
('Telma 40', 'Telmisartan 40mg Tablet (15s)', 'Glenmark Pharmaceuticals', 'Cardiac', 148.00, 177.60, 224.00, 'In Stock'),
('Ecosprin 75', 'Aspirin 75mg Gastro-resistant (14s)', 'USV Pvt Ltd', 'Cardiac', 4.10, 4.92, 6.20, 'In Stock'),
('Atorva 20', 'Atorvastatin 20mg Tablet (15s)', 'Zydus Cadila', 'Cardiac', 135.00, 162.00, 212.00, 'Low Stock'),
('Glycomet-GP 2', 'Glimepiride 2mg + Metformin 500mg SR (15s)', 'USV Pvt Ltd', 'Diabetes', 146.50, 175.80, 216.00, 'In Stock'),
('Huminsulin 30/70', 'Human Insulin 40IU/ml (10ml Vial)', 'Eli Lilly / Lupin', 'Diabetes', 128.00, 153.60, 176.40, 'In Stock'),
('NS 0.9% 500ml', 'Sodium Chloride 0.9% w/v IV Infusion', 'Fresenius Kabi', 'IV Fluids', 22.50, 27.00, 38.00, 'In Stock'),
('RL 500ml', 'Ringer Lactate Solution IV 500ml', 'Baxter India', 'IV Fluids', 26.00, 31.20, 44.50, 'In Stock'),
('DNS 500ml', 'Dextrose 5% + Sodium Chloride 0.9% 500ml', 'Otsuka Pharmaceutical', 'IV Fluids', 24.80, 29.76, 42.00, 'Low Stock'),
('Budecort 0.5mg Respules', 'Budesonide 0.5mg/2ml Nebuliser Suspension', 'Cipla Ltd', 'Respiratory', 92.00, 110.40, 134.50, 'In Stock'),
('Asthalin Respules', 'Salbutamol 2.5mg/2.5ml Nebuliser Solution', 'Cipla Ltd', 'Respiratory', 28.50, 34.20, 43.00, 'In Stock'),
('Adrenaline 1mg/ml Inj', 'Epinephrine 1mg/ml Ampoule', 'Neon Laboratories', 'Emergency', 11.20, 13.44, 18.50, 'In Stock'),
('Atropine Sulphate Inj', 'Atropine 0.6mg/ml Ampoule', 'Neon Laboratories', 'Emergency', 9.80, 11.76, 16.00, 'In Stock'),
('Meronem 1g Inj', 'Meropenem 1000mg IV Injection', 'AstraZeneca', 'Antibiotics', 640.00, 768.00, 980.00, 'Out of Stock'),
('Piptaz 4.5g Inj', 'Piperacillin 4000mg + Tazobactam 500mg IV', 'Cipla Ltd', 'Antibiotics', 210.00, 252.00, 325.00, 'In Stock'),
('Clexane 40mg/0.4ml', 'Enoxaparin Sodium 40mg Prefilled Syringe', 'Sanofi India', 'Cardiac', 345.00, 414.00, 498.00, 'In Stock'),
('Lasix 2ml Inj', 'Furosemide 20mg/2ml Injection', 'Sanofi India', 'Cardiac', 8.50, 10.20, 14.00, 'In Stock'),
('Shelcal 500', 'Calcium 500mg + Vitamin D3 250IU (15s)', 'Torrent Pharmaceuticals', 'Supplements', 98.00, 117.60, 144.00, 'In Stock'),
('Neurobion Forte', 'Vitamin B1 + B6 + B12 + Nicotinamide (30s)', 'Procter & Gamble Health', 'Supplements', 31.20, 37.44, 46.50, 'In Stock'),
('Calpol 250mg/5ml Syrup', 'Paracetamol 250mg/5ml Paediatric Suspension (60ml)', 'GlaxoSmithKline', 'Pediatrics', 32.00, 38.40, 48.00, 'In Stock'),
('Ondem Syrup 30ml', 'Ondansetron 2mg/5ml Oral Solution', 'Alkem Laboratories', 'Pediatrics', 29.50, 35.40, 45.00, 'In Stock'),
('Levipil 500', 'Levetiracetam 500mg Tablet (10s)', 'Sun Pharma', 'Neurology', 104.00, 124.80, 152.00, 'In Stock'),
('Pregalin 75', 'Pregabalin 75mg Capsule (10s)', 'Torrent Pharmaceuticals', 'Neurology', 118.00, 141.60, 174.00, 'Low Stock'),
('Moxiflox Eye Drops', 'Moxifloxacin 0.5% w/v Ophthalmic Solution (5ml)', 'Sun Pharma', 'Ophthalmology', 68.00, 81.60, 99.00, 'In Stock'),
('Betadine 10% Ointment', 'Povidone Iodine 10% w/w (20g Tube)', 'Win-Medicare', 'Dermatology', 72.00, 86.40, 108.00, 'In Stock'),
('T-Bact Ointment', 'Mupirocin 2% w/w Topical Ointment (5g)', 'GlaxoSmithKline', 'Dermatology', 89.00, 106.80, 132.00, 'In Stock');

INSERT INTO `audit_logs` (`username`, `action_type`, `description`) VALUES
('system', 'SEED', 'Initial UP FSDA Circular FSDA/OC/2026-27/3208 database seeded with 20 medicines.');

COMMIT;
