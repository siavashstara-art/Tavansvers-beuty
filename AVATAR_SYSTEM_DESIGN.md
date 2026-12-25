# Avatar System Design

## 1. Strict Dual-System Separation

TAVANAverse Beauty separates two distinct avatar systems:

| Aspect | Internal Avatar Production (`avatar-production`) | My Dream Avatar (`user-avatar-customization`) |
|---|---|---|
| Audience | Internal team & admins only | End users (entertainment & styling) |
| Access Control | Admin RBAC required | Standard user account |
| Asset Scope | Private internal libraries & drafts | Only published catalog items (`publishedToUsers: true`) |
| Core Purpose | Define base models, build compatibility graphs, generate & curate avatar libraries | Customize looks, explore styles, save personal Avatar DNA |

## 2. Internal Avatar Production

- Base categories: Female base models (initial target: 5–6) and Male base models (initial target: 5–6).
- Component dimensions: face, body, skin, hair, styling variants.
- Compatibility matrix governing which components combine cleanly.
- Batch configuration generation and reusable internal profile templates.
- Private model library management and explicit user-release toggles.

## 3. My Dream Avatar — User Entertainment Builder

- Choose from available published base avatars (explicitly fictional adult characters).
- Customize hair, skin tone, and hairstyle.
- Customize eyes, eyebrows, nose, lips, and facial appearance.
- Customize body appearance and proportions.
- Select clothing outfits (9 extensible categories) and accessories (9 extensible categories).
- Style presets: `gaming`, `fashion`, `fantasy`, `everyday`, `formal`.
- Persistent **Avatar Profile / Avatar DNA** (`src/core/types/avatar.ts`) preserving all configuration choices.
- Generate multiple distinct looks while locking the same base avatar identity.
