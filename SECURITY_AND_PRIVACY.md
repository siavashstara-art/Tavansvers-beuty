# Security, Safety & Privacy Architecture

## 1. Mandatory Privacy Checkpoints

Privacy & Identity Protection (`privacy-protection`) is a mandatory shared capability enforced at four checkpoints:
1. **Before Editing** — Verify `processingConsent` and detect faces/identifying regions on ingest.
2. **During Editing** — Maintain live privacy overlays (blur/pixelate/mask/selective concealment) and track newly appearing faces in video.
3. **In Preview** — Provide anonymized preview toggle alongside identifying mark/background review.
4. **Before Export** — Strip EXIF/GPS/device metadata, verify privacy check completion, and confirm separate `publishConsent` if marked for sharing.

## 2. Storage Isolation

Original private media (`private-originals/`) is architecturally separated from working project assets (`working-projects/`) and anonymized exports (`anonymized-exports/`). Export paths cannot accidentally overwrite or expose original media.

## 3. Separate Consent Scopes

- `processing`: Authorizes temporary/project visual transformation on the specified asset.
- `publishing`: Separate explicit permission required before sharing, marketing, or public export.
- `voice`: Separate rights attestation required before voice/character styling.

## 4. Safety Guardrails

- Strictly prohibit non-consensual intimate imagery and deceptive identity misuse.
- Distinguish **fictional adult characters** (e.g., My Dream Avatar) from **real identifiable people**.
- Beauty clinic simulations must always carry an explicit visual disclaimer: *"Visual simulation only — not a guaranteed medical or surgical outcome."*
- Never claim accurate physical body measurements from ordinary uncalibrated photographs.

## 5. Security Controls (Planned for Phases 2 & 7)

- Authentication and session management
- Role-based access control (User, Professional Workspace Member/Owner, Internal Admin)
- Strict media ownership checks
- Private galleries & signed short-lived URLs
- Export and permanent deletion controls
- Immutable audit logs
- Secure file validation (MIME, size, magic-byte inspection)
- Hashed API keys, scopes, rate limits, and resource quotas
- Zero hardcoded secrets or client-side private keys
