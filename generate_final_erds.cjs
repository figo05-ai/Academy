const fs = require('fs');
const path = require('path');
const puppeteer = require('/home/figo/Desktop/Felo/Projects/Sip-Snug/node_modules/puppeteer-core');

const mermaidJsPath = '/home/figo/Documents/Antigravity IDE/resources/app/node_modules/mermaid/dist/mermaid.min.js';
const mermaidJsContent = fs.readFileSync(mermaidJsPath, 'utf8');

const outputDirs = [
  path.join(__dirname, 'docs'),
  path.join(__dirname, 'public/images/erd'),
  '/home/figo/.gemini/antigravity/brain/20633e55-3d55-4aa9-9d7b-88d9a75f6d65'
];

outputDirs.forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const diagrams = [
  {
    id: 'v1-erd-courses-rounds',
    title: 'الأفواج والاشتراكات والإدارة (Courses, Rounds & Enrollments)',
    code: `erDiagram
    USERS ||--o{ ROUNDS : "creates (created_by_admin_id)"
    COURSES ||--o{ ROUNDS : "contains (course_id)"
    ROUNDS ||--o{ ROUND_INVITATION_LINKS : "generates (round_id)"
    ROUNDS ||--o{ ROUND_ENROLLMENTS : "enrolled_in (round_id)"
    USERS ||--o{ ROUND_ENROLLMENTS : "attends (user_id)"
    ROUND_INVITATION_LINKS ||--o{ ROUND_ENROLLMENTS : "used_by (invitation_link_id)"
    USERS ||--o{ ADMIN_COURSE_ASSIGNMENTS : "assigned_admin (user_id)"
    COURSES ||--o{ ADMIN_COURSE_ASSIGNMENTS : "scoped_course (course_id)"
    USERS ||--o{ AUDIT_LOGS : "executed_by (admin_id)"

    USERS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NULL (Public Frontend Identifier)"
        varchar name "NOT NULL"
        varchar email "UNIQUE, NOT NULL"
        varchar official_english_name "NULL, INDEX"
        boolean is_admin "NOT NULL, default false"
        boolean is_active "NOT NULL, default true"
        timestamp created_at "NULL"
    }
    COURSES {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NULL (Public Frontend Identifier)"
        varchar title "NOT NULL"
        decimal price "NOT NULL, default 0.00"
        varchar certificate_template "NOT NULL, default 'default'"
        bigint default_certificate_template_id FK "NULL"
        timestamp created_at "NULL"
    }
    ROUNDS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint course_id FK "NOT NULL"
        uint round_number "NOT NULL, UNIQUE(course_id, round_number)"
        varchar title "NOT NULL"
        enum type "online, recorded | NOT NULL"
        enum status "draft, active, closed, archived | NOT NULL, default 'draft'"
        uint capacity "MANDATORY - NO DEFAULT"
        uint enrolled_count "NOT NULL, default 0"
        datetime start_date "NOT NULL (Mandatory Datetime)"
        datetime end_date "NOT NULL (Mandatory Datetime)"
        boolean is_project_required "MANDATORY - NO DEFAULT"
        timestamp closed_at "NULL"
        bigint created_by_admin_id FK "NOT NULL"
    }
    ROUND_INVITATION_LINKS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Admin Frontend Identifier)"
        bigint round_id FK "NOT NULL"
        char token_hash "CHAR(64) SHA-256 | UNIQUE, NOT NULL (Internal Hash Only - Never exposed to frontend)"
        varchar name "NULL"
        uint max_uses "MANDATORY LIMIT - NO DEFAULT"
        uint used_count "NOT NULL, default 0"
        timestamp expires_at "MANDATORY EXPIRATION - NO DEFAULT"
        boolean is_revoked "NOT NULL, default false"
        timestamp revoked_at "NULL"
        bigint revoked_by_admin_id FK "NULL"
        bigint created_by_admin_id FK "NOT NULL"
    }
    ROUND_ENROLLMENTS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint round_id FK "NOT NULL, UNIQUE(round_id, user_id)"
        bigint user_id FK "NOT NULL"
        enum enrollment_type "link, manual_admin | NOT NULL"
        bigint invitation_link_id FK "NULL"
        bigint enrolled_by_admin_id FK "NULL"
        enum status "active, completed, cancelled | NOT NULL, default 'active'"
        timestamp enrolled_at "NOT NULL, default CURRENT_TIMESTAMP"
        timestamp cancelled_at "NULL"
        bigint cancelled_by_admin_id FK "NULL"
        varchar cancellation_reason "NULL"
    }
    ADMIN_COURSE_ASSIGNMENTS {
        bigint id PK
        bigint user_id FK "NOT NULL, UNIQUE(user_id, course_id)"
        bigint course_id FK "NOT NULL"
        bigint assigned_by_admin_id FK "NOT NULL"
        timestamp created_at "NULL"
    }
    AUDIT_LOGS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Admin Frontend Identifier)"
        bigint admin_id FK "NOT NULL, INDEX"
        varchar action "VARCHAR(64) | NOT NULL"
        varchar entity_type "VARCHAR(64) | NOT NULL"
        ubigint entity_id "NOT NULL, INDEX"
        json old_values "NULL"
        json new_values "NULL"
        varchar ip_address "VARCHAR(45) | NOT NULL"
        text user_agent "NULL"
        timestamp created_at "NOT NULL, default CURRENT_TIMESTAMP"
    }`
  },
  {
    id: 'v1-erd-projects',
    title: 'مشاريع التخرج ونظام المراجعات (Graduation Projects & 4-Tier Revisions)',
    code: `erDiagram
    ROUNDS ||--o| ROUND_PROJECT_REQUIREMENTS : "defines (round_id)"
    ROUNDS ||--o{ STUDENT_PROJECT_SUBMISSIONS : "submitted_for (round_id)"
    USERS ||--o{ STUDENT_PROJECT_SUBMISSIONS : "submits (user_id)"
    STUDENT_PROJECT_SUBMISSIONS ||--o{ PROJECT_SUBMISSION_REVISIONS : "revisions (submission_id)"
    PROJECT_SUBMISSION_REVISIONS ||--o{ PROJECT_SUBMISSION_FILES : "contains (revision_id)"
    PROJECT_SUBMISSION_REVISIONS ||--o{ PROJECT_REVIEW_LOGS : "reviewed_in (revision_id)"
    STUDENT_PROJECT_SUBMISSIONS ||--o{ PROJECT_REVIEW_LOGS : "submission_reviews (submission_id)"
    USERS ||--o{ PROJECT_REVIEW_LOGS : "reviewed_by (admin_id)"

    ROUND_PROJECT_REQUIREMENTS {
        bigint id PK
        bigint round_id FK "UNIQUE, NOT NULL"
        varchar title "NOT NULL"
        text description "NULL"
        usmallint required_images_count "NOT NULL (Explicit Required Slots - No Default)"
        usmallint max_optional_images_count "NOT NULL (Explicit Optional Slots - No Default)"
        usmallint min_images "NULL (Auto-synced with required)"
        usmallint max_images "NULL (Auto-synced with required + optional)"
        usmallint max_resubmissions "NOT NULL (Explicit Resubmissions Limit - No Default)"
        usmallint grace_period_days "NOT NULL, default 0 (Round Grace Period Days)"
        datetime grace_period_ends_at "NULL (Explicit Grace Period End Datetime)"
        timestamp submissions_open_at "NOT NULL"
        timestamp submissions_close_at "NOT NULL"
    }
    STUDENT_PROJECT_SUBMISSIONS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint round_id FK "NOT NULL, UNIQUE(round_id, user_id)"
        bigint user_id FK "NOT NULL"
        enum status "submitted, under_review, approved, rejected, resubmitted | NOT NULL, default 'submitted' (NO DRAFTS)"
        timestamp individual_deadline_extension "NULL (Canonical Personal Extension)"
        bigint extended_by_admin_id FK "NULL"
        varchar extension_reason "NULL"
        uint current_revision_number "NOT NULL, default 1"
        boolean is_published_to_works "NOT NULL, default false, INDEX"
        timestamp published_at "NULL"
        timestamp first_submitted_at "NULL"
        timestamp last_submitted_at "NULL"
    }
    PROJECT_SUBMISSION_REVISIONS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint submission_id FK "NOT NULL, UNIQUE(submission_id, revision_number)"
        uint revision_number "NOT NULL"
        varchar project_title "NULL"
        text student_notes "NULL"
        boolean is_late "NOT NULL, default false (Grace/Late tracking)"
        timestamp submitted_at "NOT NULL, default CURRENT_TIMESTAMP"
    }
    PROJECT_SUBMISSION_FILES {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint revision_id FK "NOT NULL"
        enum file_type "render, drawing, cover, other | NOT NULL, default 'render'"
        enum slot_type "required, optional | NOT NULL, default 'required'"
        varchar storage_disk "VARCHAR(32) | NOT NULL, default 'contabo_s3'"
        varchar storage_path "VARCHAR(512) | NOT NULL (Private S3)"
        varchar original_filename "VARCHAR(255) | NOT NULL"
        varchar mime_type "VARCHAR(64) | NOT NULL"
        ubigint file_size_bytes "NOT NULL"
        usmallint width "NULL"
        usmallint height "NULL"
        usmallint display_order "NOT NULL, default 0"
        boolean is_cover "NOT NULL, default false"
        boolean is_approved_for_public "NOT NULL, default false, INDEX"
        usmallint public_display_order "NULL"
    }
    PROJECT_REVIEW_LOGS {
        bigint id PK
        bigint submission_id FK "NOT NULL"
        bigint revision_id FK "NOT NULL"
        bigint admin_id FK "NOT NULL"
        enum decision "approve_and_publish, approve_only, reject | NOT NULL"
        text admin_feedback "NULL (Optional Feedback)"
        timestamp reviewed_at "NOT NULL, default CURRENT_TIMESTAMP"
    }
    ROUNDS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL"
        varchar title "NOT NULL"
        uint capacity "MANDATORY"
        datetime start_date "NOT NULL"
        datetime end_date "NOT NULL"
        boolean is_project_required "MANDATORY"
    }
    USERS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NULL"
        varchar name "NOT NULL"
    }`
  },
  {
    id: 'v1-erd-certificates',
    title: 'الشهادات والقوالب والتقييمات والتنزيل (Certificates, Templates, Evaluations & Downloads)',
    code: `erDiagram
    COURSES ||--o{ CERTIFICATE_TEMPLATES : "course_templates (course_id)"
    USERS ||--o{ CERTIFICATE_REQUESTS : "requests (user_id)"
    ROUND_ENROLLMENTS ||--o| CERTIFICATE_REQUESTS : "qualifies (round_enrollment_id)"
    CERTIFICATE_REQUESTS ||--o| CERTIFICATES : "issues (certificate_request_id)"
    USERS ||--o{ CERTIFICATES : "awarded_to (user_id)"
    ROUNDS ||--o{ CERTIFICATES : "graduated_from (round_id)"
    COURSES ||--o{ CERTIFICATES : "studies (course_id)"
    CERTIFICATE_TEMPLATES ||--o{ CERTIFICATES : "styled_with (certificate_template_id)"
    USERS ||--o{ CERTIFICATES : "claims (claimed_by_user_id)"
    USERS ||--o{ CERTIFICATES : "reviews_claim (claim_reviewed_by_admin_id)"
    USERS ||--o{ CERTIFICATES : "linked_by (ownership_linked_by_user_id)"
    CERTIFICATES ||--o| LEGACY_COURSE_EVALUATIONS : "evaluated_by (certificate_id)"
    USERS ||--o{ LEGACY_COURSE_EVALUATIONS : "submits (user_id)"
    CERTIFICATES ||--o| QUESTIONNAIRE_SUBMISSIONS : "questionnaire (certificate_id)"
    COURSES ||--o{ QUESTIONNAIRE_QUESTIONS : "questions (course_id)"
    QUESTIONNAIRE_SUBMISSIONS ||--o{ QUESTIONNAIRE_ANSWERS : "answers (submission_id)"
    QUESTIONNAIRE_QUESTIONS ||--o{ QUESTIONNAIRE_ANSWERS : "references (question_id)"
    CERTIFICATES ||--o{ CERTIFICATE_DOWNLOAD_GRANTS : "download_tokens (certificate_id)"
    USERS ||--o{ CERTIFICATE_DOWNLOAD_GRANTS : "granted_to (user_id)"

    COURSES {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NULL"
        varchar title "NOT NULL"
    }
    USERS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NULL"
        varchar name "NOT NULL"
        varchar email "UNIQUE, NOT NULL"
    }
    ROUNDS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL"
        varchar title "NOT NULL"
    }
    ROUND_ENROLLMENTS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL"
        bigint round_id FK
        bigint user_id FK
    }

    CERTIFICATE_TEMPLATES {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint course_id FK "NULL, UNIQUE(course_id, name, version)"
        varchar name "VARCHAR(128) | NOT NULL"
        varchar version "VARCHAR(32) | NOT NULL, default '1.0'"
        varchar view_path "VARCHAR(255) | NOT NULL"
        json layout_config "NULL (Coordinates/Typography)"
        varchar background_image_path "VARCHAR(512) | NULL"
        varchar uploaded_template_path "VARCHAR(512) | NULL (Uploaded PDF/Design Template)"
        varchar storage_disk "VARCHAR(32) | NOT NULL, default 'contabo_s3'"
        boolean is_active "NOT NULL, default true, INDEX"
        bigint created_by_admin_id FK "NULL"
    }
    CERTIFICATE_SEQUENCES {
        string sequence_key PK "VARCHAR(32) PRIMARY KEY ('global')"
        ubigint last_number "NOT NULL, default 0 (Monotonic across all years - Never resets)"
        timestamp updated_at "NOT NULL, default CURRENT_TIMESTAMP"
    }
    CERTIFICATE_REQUESTS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint round_enrollment_id FK "UNIQUE, NOT NULL"
        bigint user_id FK "NOT NULL"
        bigint round_id FK "NOT NULL"
        enum eligibility_source "project_approval, admin_manual, admin_exception | NOT NULL"
        enum status "awaiting_english_name, approved, processing, issued, rejected | NOT NULL"
        boolean is_exception "NOT NULL, default false"
        text exception_reason "NULL"
        bigint approved_by_admin_id FK "NULL"
        timestamp approved_at "NOT NULL, default CURRENT_TIMESTAMP"
        text notes "NULL"
    }
    CERTIFICATES {
        bigint id PK
        bigint certificate_request_id FK "NULL, UNIQUE (Nullable for historical)"
        bigint user_id FK "NULL, INDEX (Nullable for unlinked legacy)"
        bigint round_id FK "NULL (Nullable for historical)"
        bigint course_id FK "NULL, INDEX"
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Identifier & QR URL)"
        varchar certificate_number "VARCHAR(32) | UNIQUE, NOT NULL (Retains original on import)"
        ubigint numeric_sequence "NULL, UNIQUE (Nullable for historical - No sequence burn)"
        date issue_date "NOT NULL (Canonical issuance date - Historical or current)"
        usmallint issuance_year "NOT NULL"
        varchar student_name_arabic "VARCHAR(255) | NOT NULL"
        varchar student_name_english "VARCHAR(255) | NOT NULL"
        varchar course_title "VARCHAR(255) | NOT NULL"
        varchar round_title "VARCHAR(255) | NULL"
        bigint certificate_template_id FK "NULL"
        varchar template_version "VARCHAR(32) | NULL (Version Snapshot)"
        varchar template_name_snapshot "VARCHAR(128) | NULL (Name Snapshot)"
        json template_layout_snapshot "NULL (Coordinates Snapshot)"
        varchar pdf_storage_disk "VARCHAR(32) | NOT NULL, default 'contabo_s3'"
        varchar pdf_storage_path "VARCHAR(512) | NULL"
        char pdf_file_hash "CHAR(64) SHA-256 | NULL"
        timestamp pdf_generated_at "NULL"
        boolean is_historical "NOT NULL, default false, INDEX"
        varchar historical_reference "VARCHAR(100) | NULL (Legacy Archive ID)"
        varchar recipient_email "VARCHAR(255) | NULL, INDEX (Legacy Claim Email)"
        enum claim_status "unclaimed, pending_approval, approved, rejected | NOT NULL, default 'unclaimed'"
        bigint claimed_by_user_id FK "NULL"
        timestamp claim_requested_at "NULL"
        text claim_request_notes "NULL"
        bigint claim_reviewed_by_admin_id FK "NULL"
        timestamp claim_reviewed_at "NULL"
        text claim_rejection_reason "NULL"
        text claim_admin_notes "NULL"
        char claim_token_hash "CHAR(64) SHA-256 | NULL, UNIQUE (Token Claim)"
        timestamp claim_token_expires_at "NULL"
        timestamp ownership_linked_at "NULL"
        bigint ownership_linked_by_user_id FK "NULL"
        boolean is_active "NOT NULL, default true, INDEX"
        timestamp deactivated_at "NULL"
        bigint deactivated_by_admin_id FK "NULL"
        varchar deactivation_reason "NULL"
    }
    CERTIFICATE_DOWNLOAD_GRANTS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public API Identifier)"
        bigint certificate_id FK "NOT NULL"
        bigint user_id FK "NOT NULL"
        char token_hash "CHAR(64) SHA-256 | UNIQUE, NOT NULL (Internal Hash Only - Never exposed to frontend)"
        enum grant_type "initial_post_evaluation, admin_reopened | NOT NULL"
        bigint granted_by_admin_id FK "NULL"
        usmallint max_downloads "NOT NULL, default 1"
        usmallint download_count "NOT NULL, default 0"
        boolean is_used "NOT NULL, default false"
        boolean is_perpetual "NOT NULL, default false (Non-expiring initial entitlement)"
        enum status "granted, streaming, completed, expired | NOT NULL, default 'granted'"
        ubigint bytes_streamed "NOT NULL, default 0"
        timestamp completed_at "NULL"
        timestamp expires_at "NULL (Nullable for perpetual grants)"
        timestamp first_downloaded_at "NULL"
        timestamp last_downloaded_at "NULL"
        varchar last_download_ip "VARCHAR(45) | NULL"
        text last_download_user_agent "NULL"
    }
    LEGACY_COURSE_EVALUATIONS {
        bigint id PK
        bigint certificate_id FK "UNIQUE, NOT NULL"
        bigint user_id FK "NOT NULL"
        utinyint content_rating "NOT NULL (1-5)"
        utinyint instructor_rating "NOT NULL (1-5)"
        utinyint organization_rating "NOT NULL (1-5)"
        text improvement_suggestions "NULL"
        timestamp submitted_at "NOT NULL, default CURRENT_TIMESTAMP"
    }
    QUESTIONNAIRE_QUESTIONS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint course_id FK "NOT NULL"
        varchar version "VARCHAR(16) | NOT NULL, default '1.0'"
        text question_text "NOT NULL"
        varchar question_type "VARCHAR(32) | NOT NULL (star_rating, single_choice, text)"
        json options "NULL (Choice Options Array)"
        boolean is_required "NOT NULL, default true"
        usmallint sort_order "NOT NULL, default 0"
        boolean is_active "NOT NULL, default true, INDEX"
        bigint created_by_admin_id FK "NULL"
    }
    QUESTIONNAIRE_SUBMISSIONS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint certificate_id FK "UNIQUE, NOT NULL"
        bigint course_id FK "NOT NULL"
        bigint round_id FK "NULL"
        bigint user_id FK "NOT NULL"
        timestamp submitted_at "NOT NULL, default CURRENT_TIMESTAMP"
    }
    QUESTIONNAIRE_ANSWERS {
        bigint id PK
        bigint submission_id FK "NOT NULL"
        bigint question_id FK "NULL (Preserved snapshot on question delete)"
        text question_text_snapshot "NOT NULL (Immutable Question Text Snapshot)"
        varchar question_type_snapshot "VARCHAR(32) | NOT NULL"
        varchar question_version_snapshot "VARCHAR(16) | NULL"
        json options_snapshot "NULL (Immutable Choice Options Snapshot)"
        utinyint rating_value "NULL (1-5)"
        varchar selected_option "VARCHAR(255) | NULL"
        text text_answer "NULL"
    }`
  },
  {
    id: 'v1-database-erd',
    title: 'مخطط قاعدة البيانات الشامل للأكاديمية (Academy Master Database ERD)',
    code: `erDiagram
    USERS ||--o{ ROUNDS : "creates (created_by_admin_id)"
    COURSES ||--o{ ROUNDS : "contains (course_id)"
    ROUNDS ||--o{ ROUND_INVITATION_LINKS : "generates (round_id)"
    ROUNDS ||--o{ ROUND_ENROLLMENTS : "enrolled_in (round_id)"
    USERS ||--o{ ROUND_ENROLLMENTS : "attends (user_id)"
    ROUND_INVITATION_LINKS ||--o{ ROUND_ENROLLMENTS : "used_by (invitation_link_id)"
    USERS ||--o{ ADMIN_COURSE_ASSIGNMENTS : "assigned_admin (user_id)"
    COURSES ||--o{ ADMIN_COURSE_ASSIGNMENTS : "scoped_course (course_id)"
    USERS ||--o{ AUDIT_LOGS : "executed_by (admin_id)"

    ROUNDS ||--o| ROUND_PROJECT_REQUIREMENTS : "defines (round_id)"
    ROUNDS ||--o{ STUDENT_PROJECT_SUBMISSIONS : "submitted_for (round_id)"
    USERS ||--o{ STUDENT_PROJECT_SUBMISSIONS : "submits (user_id)"
    STUDENT_PROJECT_SUBMISSIONS ||--o{ PROJECT_SUBMISSION_REVISIONS : "revisions (submission_id)"
    PROJECT_SUBMISSION_REVISIONS ||--o{ PROJECT_SUBMISSION_FILES : "contains (revision_id)"
    PROJECT_SUBMISSION_REVISIONS ||--o{ PROJECT_REVIEW_LOGS : "reviewed_in (revision_id)"
    STUDENT_PROJECT_SUBMISSIONS ||--o{ PROJECT_REVIEW_LOGS : "submission_reviews (submission_id)"
    USERS ||--o{ PROJECT_REVIEW_LOGS : "reviewed_by (admin_id)"

    COURSES ||--o{ CERTIFICATE_TEMPLATES : "course_templates (course_id)"
    ROUND_ENROLLMENTS ||--o| CERTIFICATE_REQUESTS : "qualifies (round_enrollment_id)"
    USERS ||--o{ CERTIFICATE_REQUESTS : "requests (user_id)"
    CERTIFICATE_REQUESTS ||--o| CERTIFICATES : "issues (certificate_request_id)"
    USERS ||--o{ CERTIFICATES : "awarded_to (user_id)"
    ROUNDS ||--o{ CERTIFICATES : "graduated_from (round_id)"
    COURSES ||--o{ CERTIFICATES : "studies (course_id)"
    CERTIFICATE_TEMPLATES ||--o{ CERTIFICATES : "styled_with (certificate_template_id)"
    USERS ||--o{ CERTIFICATES : "claims (claimed_by_user_id)"
    USERS ||--o{ CERTIFICATES : "reviews_claim (claim_reviewed_by_admin_id)"
    USERS ||--o{ CERTIFICATES : "linked_by (ownership_linked_by_user_id)"
    CERTIFICATES ||--o| LEGACY_COURSE_EVALUATIONS : "evaluated_by (certificate_id)"
    USERS ||--o{ LEGACY_COURSE_EVALUATIONS : "submits (user_id)"
    CERTIFICATES ||--o| QUESTIONNAIRE_SUBMISSIONS : "questionnaire (certificate_id)"
    COURSES ||--o{ QUESTIONNAIRE_QUESTIONS : "questions (course_id)"
    QUESTIONNAIRE_SUBMISSIONS ||--o{ QUESTIONNAIRE_ANSWERS : "answers (submission_id)"
    QUESTIONNAIRE_QUESTIONS ||--o{ QUESTIONNAIRE_ANSWERS : "references (question_id)"
    CERTIFICATES ||--o{ CERTIFICATE_DOWNLOAD_GRANTS : "download_tokens (certificate_id)"
    USERS ||--o{ CERTIFICATE_DOWNLOAD_GRANTS : "granted_to (user_id)"

    USERS ||--o| AUTOCAD_LICENSES : "CAD Untouched (user_id)"
    USERS ||--o| SKETCHUP_LICENSES : "CAD Untouched (user_id)"
    USERS ||--o| MAXTREE_LICENSES : "CAD Untouched (user_id)"

    USERS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NULL (Public Frontend Identifier)"
        varchar name "NOT NULL"
        varchar email "UNIQUE, NOT NULL"
        varchar official_english_name "NULL, INDEX"
        boolean is_admin "NOT NULL, default false"
        boolean is_active "NOT NULL, default true"
        timestamp created_at "NULL"
    }
    COURSES {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NULL (Public Frontend Identifier)"
        varchar title "NOT NULL"
        decimal price "NOT NULL, default 0.00"
        varchar certificate_template "NOT NULL, default 'default'"
        bigint default_certificate_template_id FK "NULL"
        timestamp created_at "NULL"
    }
    ROUNDS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint course_id FK "NOT NULL"
        uint round_number "NOT NULL, UNIQUE(course_id, round_number)"
        varchar title "NOT NULL"
        enum type "online, recorded | NOT NULL"
        enum status "draft, active, closed, archived | NOT NULL, default 'draft'"
        uint capacity "MANDATORY - NO DEFAULT"
        uint enrolled_count "NOT NULL, default 0"
        datetime start_date "NOT NULL (Mandatory Datetime)"
        datetime end_date "NOT NULL (Mandatory Datetime)"
        boolean is_project_required "MANDATORY - NO DEFAULT"
        timestamp closed_at "NULL"
        bigint created_by_admin_id FK "NOT NULL"
    }
    ROUND_INVITATION_LINKS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Admin Frontend Identifier)"
        bigint round_id FK "NOT NULL"
        char token_hash "CHAR(64) SHA-256 | UNIQUE, NOT NULL (Internal Hash Only - Never exposed to frontend)"
        varchar name "NULL"
        uint max_uses "MANDATORY LIMIT - NO DEFAULT"
        uint used_count "NOT NULL, default 0"
        timestamp expires_at "MANDATORY EXPIRATION - NO DEFAULT"
        boolean is_revoked "NOT NULL, default false"
        timestamp revoked_at "NULL"
        bigint revoked_by_admin_id FK "NULL"
        bigint created_by_admin_id FK "NOT NULL"
    }
    ROUND_ENROLLMENTS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint round_id FK "NOT NULL, UNIQUE(round_id, user_id)"
        bigint user_id FK "NOT NULL"
        enum enrollment_type "link, manual_admin | NOT NULL"
        bigint invitation_link_id FK "NULL"
        bigint enrolled_by_admin_id FK "NULL"
        enum status "active, completed, cancelled | NOT NULL, default 'active'"
        timestamp enrolled_at "NOT NULL, default CURRENT_TIMESTAMP"
        timestamp cancelled_at "NULL"
        bigint cancelled_by_admin_id FK "NULL"
        varchar cancellation_reason "NULL"
    }
    ADMIN_COURSE_ASSIGNMENTS {
        bigint id PK
        bigint user_id FK "NOT NULL, UNIQUE(user_id, course_id)"
        bigint course_id FK "NOT NULL"
        bigint assigned_by_admin_id FK "NOT NULL"
        timestamp created_at "NULL"
    }
    AUDIT_LOGS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Admin Frontend Identifier)"
        bigint admin_id FK "NOT NULL, INDEX"
        varchar action "VARCHAR(64) | NOT NULL"
        varchar entity_type "VARCHAR(64) | NOT NULL"
        ubigint entity_id "NOT NULL, INDEX"
        json old_values "NULL"
        json new_values "NULL"
        varchar ip_address "VARCHAR(45) | NOT NULL"
        text user_agent "NULL"
        timestamp created_at "NOT NULL, default CURRENT_TIMESTAMP"
    }
    ROUND_PROJECT_REQUIREMENTS {
        bigint id PK
        bigint round_id FK "UNIQUE, NOT NULL"
        varchar title "NOT NULL"
        text description "NULL"
        usmallint required_images_count "NOT NULL (Explicit Required Slots - No Default)"
        usmallint max_optional_images_count "NOT NULL (Explicit Optional Slots - No Default)"
        usmallint min_images "NULL (Auto-synced with required)"
        usmallint max_images "NULL (Auto-synced with required + optional)"
        usmallint max_resubmissions "NOT NULL (Explicit Resubmissions Limit - No Default)"
        usmallint grace_period_days "NOT NULL, default 0 (Round Grace Period Days)"
        datetime grace_period_ends_at "NULL (Explicit Grace Period End Datetime)"
        timestamp submissions_open_at "NOT NULL"
        timestamp submissions_close_at "NOT NULL"
    }
    STUDENT_PROJECT_SUBMISSIONS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint round_id FK "NOT NULL, UNIQUE(round_id, user_id)"
        bigint user_id FK "NOT NULL"
        enum status "submitted, under_review, approved, rejected, resubmitted | NOT NULL, default 'submitted' (NO DRAFTS)"
        timestamp individual_deadline_extension "NULL (Canonical Personal Extension)"
        bigint extended_by_admin_id FK "NULL"
        varchar extension_reason "NULL"
        uint current_revision_number "NOT NULL, default 1"
        boolean is_published_to_works "NOT NULL, default false, INDEX"
        timestamp published_at "NULL"
        timestamp first_submitted_at "NULL"
        timestamp last_submitted_at "NULL"
    }
    PROJECT_SUBMISSION_REVISIONS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint submission_id FK "NOT NULL, UNIQUE(submission_id, revision_number)"
        uint revision_number "NOT NULL"
        varchar project_title "NULL"
        text student_notes "NULL"
        boolean is_late "NOT NULL, default false (Grace/Late tracking)"
        timestamp submitted_at "NOT NULL, default CURRENT_TIMESTAMP"
    }
    PROJECT_SUBMISSION_FILES {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint revision_id FK "NOT NULL"
        enum file_type "render, drawing, cover, other | NOT NULL, default 'render'"
        enum slot_type "required, optional | NOT NULL, default 'required'"
        varchar storage_disk "VARCHAR(32) | NOT NULL, default 'contabo_s3'"
        varchar storage_path "VARCHAR(512) | NOT NULL (Private S3)"
        varchar original_filename "VARCHAR(255) | NOT NULL"
        varchar mime_type "VARCHAR(64) | NOT NULL"
        ubigint file_size_bytes "NOT NULL"
        usmallint width "NULL"
        usmallint height "NULL"
        usmallint display_order "NOT NULL, default 0"
        boolean is_cover "NOT NULL, default false"
        boolean is_approved_for_public "NOT NULL, default false, INDEX"
        usmallint public_display_order "NULL"
    }
    PROJECT_REVIEW_LOGS {
        bigint id PK
        bigint submission_id FK "NOT NULL"
        bigint revision_id FK "NOT NULL"
        bigint admin_id FK "NOT NULL"
        enum decision "approve_and_publish, approve_only, reject | NOT NULL"
        text admin_feedback "NULL (Optional Feedback)"
        timestamp reviewed_at "NOT NULL, default CURRENT_TIMESTAMP"
    }
    CERTIFICATE_TEMPLATES {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint course_id FK "NULL, UNIQUE(course_id, name, version)"
        varchar name "VARCHAR(128) | NOT NULL"
        varchar version "VARCHAR(32) | NOT NULL, default '1.0'"
        varchar view_path "VARCHAR(255) | NOT NULL"
        json layout_config "NULL (Coordinates/Typography)"
        varchar background_image_path "VARCHAR(512) | NULL"
        varchar uploaded_template_path "VARCHAR(512) | NULL (Uploaded PDF/Design Template)"
        varchar storage_disk "VARCHAR(32) | NOT NULL, default 'contabo_s3'"
        boolean is_active "NOT NULL, default true, INDEX"
        bigint created_by_admin_id FK "NULL"
    }
    CERTIFICATE_SEQUENCES {
        string sequence_key PK "VARCHAR(32) PRIMARY KEY ('global')"
        ubigint last_number "NOT NULL, default 0 (Monotonic across all years - Never resets)"
        timestamp updated_at "NOT NULL, default CURRENT_TIMESTAMP"
    }
    CERTIFICATE_REQUESTS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint round_enrollment_id FK "UNIQUE, NOT NULL"
        bigint user_id FK "NOT NULL"
        bigint round_id FK "NOT NULL"
        enum eligibility_source "project_approval, admin_manual, admin_exception | NOT NULL"
        enum status "awaiting_english_name, approved, processing, issued, rejected | NOT NULL"
        boolean is_exception "NOT NULL, default false"
        text exception_reason "NULL"
        bigint approved_by_admin_id FK "NULL"
        timestamp approved_at "NOT NULL, default CURRENT_TIMESTAMP"
        text notes "NULL"
    }
    CERTIFICATES {
        bigint id PK
        bigint certificate_request_id FK "NULL, UNIQUE (Nullable for historical)"
        bigint user_id FK "NULL, INDEX (Nullable for unlinked legacy)"
        bigint round_id FK "NULL (Nullable for historical)"
        bigint course_id FK "NULL, INDEX"
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Identifier & QR URL)"
        varchar certificate_number "VARCHAR(32) | UNIQUE, NOT NULL (Retains original on import)"
        ubigint numeric_sequence "NULL, UNIQUE (Nullable for historical - No sequence burn)"
        date issue_date "NOT NULL (Canonical issuance date - Historical or current)"
        usmallint issuance_year "NOT NULL"
        varchar student_name_arabic "VARCHAR(255) | NOT NULL"
        varchar student_name_english "VARCHAR(255) | NOT NULL"
        varchar course_title "VARCHAR(255) | NOT NULL"
        varchar round_title "VARCHAR(255) | NULL"
        bigint certificate_template_id FK "NULL"
        varchar template_version "VARCHAR(32) | NULL (Version Snapshot)"
        varchar template_name_snapshot "VARCHAR(128) | NULL (Name Snapshot)"
        json template_layout_snapshot "NULL (Coordinates Snapshot)"
        varchar pdf_storage_disk "VARCHAR(32) | NOT NULL, default 'contabo_s3'"
        varchar pdf_storage_path "VARCHAR(512) | NULL"
        char pdf_file_hash "CHAR(64) SHA-256 | NULL"
        timestamp pdf_generated_at "NULL"
        boolean is_historical "NOT NULL, default false, INDEX"
        varchar historical_reference "VARCHAR(100) | NULL (Legacy Archive ID)"
        varchar recipient_email "VARCHAR(255) | NULL, INDEX (Legacy Claim Email)"
        enum claim_status "unclaimed, pending_approval, approved, rejected | NOT NULL, default 'unclaimed'"
        bigint claimed_by_user_id FK "NULL"
        timestamp claim_requested_at "NULL"
        text claim_request_notes "NULL"
        bigint claim_reviewed_by_admin_id FK "NULL"
        timestamp claim_reviewed_at "NULL"
        text claim_rejection_reason "NULL"
        text claim_admin_notes "NULL"
        char claim_token_hash "CHAR(64) SHA-256 | NULL, UNIQUE (Token Claim)"
        timestamp claim_token_expires_at "NULL"
        timestamp ownership_linked_at "NULL"
        bigint ownership_linked_by_user_id FK "NULL"
        boolean is_active "NOT NULL, default true, INDEX"
        timestamp deactivated_at "NULL"
        bigint deactivated_by_admin_id FK "NULL"
        varchar deactivation_reason "NULL"
    }
    CERTIFICATE_DOWNLOAD_GRANTS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public API Identifier)"
        bigint certificate_id FK "NOT NULL"
        bigint user_id FK "NOT NULL"
        char token_hash "CHAR(64) SHA-256 | UNIQUE, NOT NULL (Internal Hash Only - Never exposed to frontend)"
        enum grant_type "initial_post_evaluation, admin_reopened | NOT NULL"
        bigint granted_by_admin_id FK "NULL"
        usmallint max_downloads "NOT NULL, default 1"
        usmallint download_count "NOT NULL, default 0"
        boolean is_used "NOT NULL, default false"
        boolean is_perpetual "NOT NULL, default false (Non-expiring initial entitlement)"
        enum status "granted, streaming, completed, expired | NOT NULL, default 'granted'"
        ubigint bytes_streamed "NOT NULL, default 0"
        timestamp completed_at "NULL"
        timestamp expires_at "NULL (Nullable for perpetual grants)"
        timestamp first_downloaded_at "NULL"
        timestamp last_downloaded_at "NULL"
        varchar last_download_ip "VARCHAR(45) | NULL"
        text last_download_user_agent "NULL"
    }
    LEGACY_COURSE_EVALUATIONS {
        bigint id PK
        bigint certificate_id FK "UNIQUE, NOT NULL"
        bigint user_id FK "NOT NULL"
        utinyint content_rating "NOT NULL (1-5)"
        utinyint instructor_rating "NOT NULL (1-5)"
        utinyint organization_rating "NOT NULL (1-5)"
        text improvement_suggestions "NULL"
        timestamp submitted_at "NOT NULL, default CURRENT_TIMESTAMP"
    }
    QUESTIONNAIRE_QUESTIONS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint course_id FK "NOT NULL"
        varchar version "VARCHAR(16) | NOT NULL, default '1.0'"
        text question_text "NOT NULL"
        varchar question_type "VARCHAR(32) | NOT NULL (star_rating, single_choice, text)"
        json options "NULL (Choice Options Array)"
        boolean is_required "NOT NULL, default true"
        usmallint sort_order "NOT NULL, default 0"
        boolean is_active "NOT NULL, default true, INDEX"
        bigint created_by_admin_id FK "NULL"
    }
    QUESTIONNAIRE_SUBMISSIONS {
        bigint id PK
        char uuid "CHAR(36) | UNIQUE, NOT NULL (Public Frontend Identifier)"
        bigint certificate_id FK "UNIQUE, NOT NULL"
        bigint course_id FK "NOT NULL"
        bigint round_id FK "NULL"
        bigint user_id FK "NOT NULL"
        timestamp submitted_at "NOT NULL, default CURRENT_TIMESTAMP"
    }
    QUESTIONNAIRE_ANSWERS {
        bigint id PK
        bigint submission_id FK "NOT NULL"
        bigint question_id FK "NULL (Preserved snapshot on question delete)"
        text question_text_snapshot "NOT NULL (Immutable Question Text Snapshot)"
        varchar question_type_snapshot "VARCHAR(32) | NOT NULL"
        varchar question_version_snapshot "VARCHAR(16) | NULL"
        json options_snapshot "NULL (Immutable Choice Options Snapshot)"
        utinyint rating_value "NULL (1-5)"
        varchar selected_option "VARCHAR(255) | NULL"
        text text_answer "NULL"
    }
    AUTOCAD_LICENSES {
        bigint id PK
        bigint user_id FK "UNIQUE, NOT NULL"
        boolean is_active "NOT NULL"
        date expires_at "NULL"
        text notes "NULL"
    }
    SKETCHUP_LICENSES {
        bigint id PK
        bigint user_id FK "UNIQUE, NOT NULL"
        boolean is_active "NOT NULL"
        date expires_at "NULL"
        text notes "NULL"
    }
    MAXTREE_LICENSES {
        bigint id PK
        bigint user_id FK "UNIQUE, NOT NULL"
        boolean is_active "NOT NULL"
        date expires_at "NULL"
        text notes "NULL"
    }`
  }
];

async function render() {
  console.log('Launching headless browser via Puppeteer Core...');
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/brave-browser',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 3840, height: 2880, deviceScaleFactor: 2 });

  for (const diag of diagrams) {
    console.log(`Rendering diagram: ${diag.id} (${diag.title})...`);

    const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>${diag.title}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 40px;
      background: #0f172a;
      display: flex;
      flex-direction: column;
      align-items: center;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }
    .header {
      color: #38bdf8;
      font-size: 26px;
      font-weight: 700;
      margin-bottom: 24px;
      text-align: center;
      letter-spacing: -0.5px;
    }
    .mermaid {
      background: #1e293b;
      padding: 30px;
      border-radius: 16px;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5);
      border: 1px solid #334155;
    }
    svg {
      max-width: 100% !important;
      height: auto !important;
    }
  </style>
  <script>${mermaidJsContent}</script>
  <script>
    mermaid.initialize({
      startOnLoad: true,
      theme: 'dark',
      themeVariables: {
        darkMode: true,
        background: '#1e293b',
        primaryColor: '#0284c7',
        primaryTextColor: '#f8fafc',
        primaryBorderColor: '#38bdf8',
        lineColor: '#94a3b8',
        secondaryColor: '#334155',
        tertiaryColor: '#0f172a'
      },
      er: {
        useMaxWidth: false,
        layoutDirection: 'TB',
        fontSize: 14
      }
    });
  </script>
</head>
<body>
  <div class="header">${diag.title}</div>
  <div class="mermaid" id="diagram-container">
${diag.code}
  </div>
</body>
</html>`;

    page.on('console', msg => console.log('PAGE:', msg.text()));
    page.on('pageerror', err => console.error('PAGE ERROR:', err.message));

    await page.setContent(html, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#diagram-container svg', { timeout: 30000 });

    // Extract raw SVG
    const svgContent = await page.evaluate(() => {
      const svg = document.querySelector('#diagram-container svg');
      return svg ? svg.outerHTML : '';
    });

    // Capture screenshot of element for PNG
    const element = await page.$('.mermaid');
    const pngBuffer = await element.screenshot({ type: 'png', omitBackground: false });

    // Save files across target directories
    for (const outDir of outputDirs) {
      fs.writeFileSync(path.join(outDir, `${diag.id}.svg`), svgContent, 'utf8');
      fs.writeFileSync(path.join(outDir, `${diag.id}.png`), pngBuffer);
    }
    console.log(`Saved ${diag.id}.svg and ${diag.id}.png across all target directories.`);
  }

  await browser.close();
  console.log('All diagrams rendered and saved successfully!');
}

render().catch(err => {
  console.error('Rendering failed:', err);
  process.exit(1);
});
