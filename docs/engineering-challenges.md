# Engineering Challenges & Technical Solutions — Academy LMS & CAD Licensing Engine

> **Platform:** Laravel 13.x, PHP 8.3/8.5, MySQL 8.0, Desktop CAD Plugins (SketchUp & AutoCAD), RFC 8628 Device Flow, Tailwind CSS v4, Blade  
> **Client:** The Technical Office for Landscaping Works (`the-technical-office-for-landscaping-works.com`)  
> **Source Repository:** Private Source  
> **Case Study Slug:** `/work/academy-lms`

---

## 1. RFC 8628 Device Authorization Flow for Desktop CAD Plugins

### 🔴 The Problem
The academy distributes proprietary 3D and architectural extensions for Windows desktop applications (SketchUp RBZ plugins and AutoCAD tools). Traditional browser OAuth redirects cannot run directly inside embedded Ruby (SketchUp) or .NET (AutoCAD) sandboxes without spawning insecure local HTTP listening ports or prompting users to store permanent master database credentials in local workstation scripts. If a student's workstation is compromised or shared, credentials could leak.

### 🟢 The Technical Solution
- Implemented an **OAuth2 Device Authorization Grant (RFC 8628)** protocol:
  1. The desktop plugin generates a cryptographically random 10-character alphanumeric pairing code (`\A[A-F0-9]{10}\z`) and submits its SHA-256 hash (`code_hash`) to the server with an expiration timestamp (`expires_at`).
  2. The student opens `/sketchup/authorize?code=...` in their authenticated web browser.
  3. The web backend enforces HTTPS (`abort_unless($request->isSecure(), 400)`), verifies that the pairing code is unconsumed and unexpired (`whereNull('consumed_at')->where('expires_at', '>', now())`), and verifies student active standing (`abort_unless($request->user()->is_active, 403)`).
  4. Upon approval, the server links the user's ID to the device request atomically (`update(['user_id' => $request->user()->id])`).
  5. The plugin confirms the pairing lease, activating the desktop CAD features without the student ever exposing their password to the local CAD environment.
- Enforced zero-caching security headers: `Cache-Control: no-store` and `Referrer-Policy: no-referrer`.

### 🔬 Evidence in Code
- Controller: `App\Http\Controllers\SketchupAuthorizationController` (`show`, `approve` methods)
- Tables: `sketchup_device_requests`, `sketchup_licenses`
- Routes: `routes/web.php` (`/sketchup/authorize`, `/sketchup/approve`)

---

## 2. Decoupled Tool Licensing Modularity & Independent Expiry

### 🔴 The Problem
Students frequently enroll in specific course tracks that require different software bundles (e.g., SketchUp only, AutoCAD only, or the Maxtree 3D block library). Storing licensing status as a simple boolean column on the `users` table prevents granular license expiration, multi-device tracking, or tool-specific revocation.

### 🟢 The Technical Solution
- Modeled desktop software entitlements as dedicated, normalized 1:1 relations:
  - `sketchupLicense`: Tracks active status, expiration date, and SketchUp RBZ compatibility.
  - `autocadLicense`: Tracks active status, expiration date, and AutoCAD tool binding.
  - `maxtreeLicense`: Tracks Maxtree 3D block library entitlement.
- Developed an administrative licensing dashboard (`AdminUserController` and `AdminSketchupLicenseController`) allowing administrators to activate, extend expiration dates, or revoke individual software tools per student independently from general course access.

### 🔬 Evidence in Code
- Model: `App\Models\User` (`sketchupLicense()`, `autocadLicense()`, `maxtreeLicense()`)
- Controllers: `App\Http\Controllers\Admin\AdminSketchupLicenseController`, `App\Http\Controllers\Admin\AdminAutocadLicenseController`, `App\Http\Controllers\Admin\AdminUserController`

---

## 3. Cryptographic Distribution Integrity via SHA-256 Digest Verification

### 🔴 The Problem
Distributing compiled `.rbz` (Ruby Zip) plugins over HTTP leaves downloads vulnerable to network corruption or malicious tampering. If an altered plugin binary is loaded into SketchUp, it could crash CAD projects or introduce security vulnerabilities on engineering workstations.

### 🟢 The Technical Solution
- Packaged the official signed plugin binary within secure private disk storage: `storage/app/public/sketchup/releases/Technical_Office_Tools_v0.6.7.rbz.zip`.
- Hardcoded and verified the expected SHA-256 digest in `config/sketchup.php` (`SKETCHUP_RELEASE_SHA256`).
- The download controller verifies the file checksum before streaming the payload to the client, guaranteeing that only authentic, untampered extension binaries reach user workstations.

### 🔬 Evidence in Code
- Controller: `App\Http\Controllers\SketchupDownloadController`
- Configuration: `config/sketchup.php`
- Documentation: `START_HERE_AR.md`, `integration-docs/Academy_SketchUp.patch`

---

## 4. Sequential Learning State Machine & Completion Telemetry

### 🔴 The Problem
In architectural engineering courses, subsequent lectures build directly on techniques demonstrated in prerequisite sessions. Allowing students to skip ahead leads to incomplete comprehension and redundant support requests.

### 🟢 The Technical Solution
- Structured curricula into hierarchical modules (`courses`, `course_sessions`).
- Progress tracking is recorded in a `session_user` pivot table with an `is_completed` boolean and timestamps.
- The classroom view calculates sequential unlock states dynamically:
  ```php
  // Unlocks next session only when current is verified completed
  $unlockedSessionIndex = $userCompletedSessionsCount;
  ```
- Overall course completion percentage is computed dynamically across enrolled modules (`$overallProgressPercentage`) and presented on the student dashboard KPI cards.

### 🔬 Evidence in Code
- Views: `resources/views/Admin/users/dashboard.blade.php`, `resources/views/Admin/users/course_details.blade.php`
- Model: `App\Models\User::sessions()`
- Tables: `course_sessions`, `session_user`
