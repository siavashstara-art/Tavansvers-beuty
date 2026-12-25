# Database Design (Planned — Phase 2)

> Status: `PLANNED`. No database instance is provisioned or connected in Phase 1.

## 1. Selection Criteria

Primary persistence should support:
- Strong ownership/RBAC enforcement per user, workspace, and internal admin role.
- Strict separation between private media records and anonymized exports.
- Versioned JSON structures for `AvatarDNA`, `MorphDocument`, and project undo histories.
- Immutable audit log records.

Recommended candidate for Phase 2 (subject to owner approval): PostgreSQL (structured RBAC + audit logs + relational workspaces) or Firebase Firestore (if fast mobile/PWA sync is prioritized). No paid service will be provisioned without explicit owner authorization.

## 2. Core Logical Entities

| Entity | Responsibility | Privacy Class |
|---|---|---|
| `users` | Account identity, locale (`fa`/`en`/etc.), role (`user`, `pro`, `admin`) | Private |
| `workspaces` | Personal or professional workspace (`beauty_salon`, `hair_salon`, `fashion_boutique`, `bridal_studio`, `photographer`, `content_creator`, `beauty_clinic`) | Tenant-scoped |
| `workspace_members` | RBAC memberships and permissions | Tenant-scoped |
| `consents` | Separate `processing` and `publishing` consent records with timestamps & revocation | Immutable log |
| `projects` | Organized photo/video transformation projects | Private |
| `media_assets` | References to `private-originals/`, `working-projects/`, or `anonymized-exports/` | Strictly zone-tagged |
| `morph_versions` | Versioned continuous morph parameters, proportional vs shape flags, undo/redo snapshots | Private |
| `internal_avatar_models` | Internal admin base models (female/male, ~5–6 starter each) & component release flags | Admin-only |
| `internal_avatar_components` | Face, body, skin, hair, clothing, accessory compatibility graph | Admin-only |
| `user_avatar_dna` | Persistent My Dream Avatar profiles (`AvatarDNA`) owned by end users | Private |
| `fashion_catalog_items` | Extensible clothing (9 categories) & accessory (9 categories) metadata | Shared/Licensed |
| `video_jobs` | Frame ranges, tracking anchors, occlusion maps, failed-frame diagnostics | Private |
| `audit_logs` | Access, transformation, export, consent, and deletion events | Append-only |
| `api_keys` | Hashed partner API keys, engine scopes, rate limits | Secret-hashed |
