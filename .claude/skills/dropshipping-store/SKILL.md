---
name: dropshipping-store
description: Build a US-facing Shopify dropshipping store end to end (product import and cleanup, theme design, bundle discounts, cart upsells, tracking, policies, Meta ads with broad targeting, launch checklist). Distilled from the BARIO (single-product tire inflator) and Glowtual (beauty tools) projects. Use when starting, rebuilding or auditing a dropshipping store.
---

# Dropshipping store playbook (BARIO + Glowtual lessons)

Reply to the user in **Hebrew** only. Never ask for passwords or credentials. Don't bypass bot verification.

## Hard rules
- No fake reviews, fake timers, fake scarcity, inflated "before" prices (FTC risk), or medical/regulatory claims. Imported reviews need a visible disclosure line.
- Confirm before outward-facing actions. No permanent deletion without explicit approval (detach and set to DRAFT first; delete only after a yes).
- Edit **only unpublished themes**: duplicate the live theme, edit the copy, name it "מוכן לפרסום". The user publishes. Writes to the live theme are blocked.
- Never publish or activate ad campaigns yourself. Don't build marketing until the user says so.

## Phase 1: product and pricing
- Pick products with a clear visual demo, impulse-buy price and room for margin. Price at about 2.5x cost or more, rounded to .95 (BARIO: $44.95 single item).
- One hero product (BARIO style) converts and tests faster than a 40-product catalog; a catalog (Glowtual) needs far more cleanup work.
- Check shipping time and supplier reliability before spending on ads.

## Phase 2: catalog cleanup (imported products)
1. Rename variants so they don't look like supplier codes; delete irrelevant variants and images (with approval).
2. Detach supplier banners ("US Seller"), duplicates and images with foreign brand text.
3. Build a clean main image (cutout on a cream/neutral background).
4. Descriptions in a fixed structure: benefit headline, what it does, how to use, specs, what's in the box.
5. Fill SEO title and meta description; set vendor; tidy collections and collection images.
6. Duplicates and risky products (e.g. hair-loss claims) go to DRAFT, not deleted.
7. Check stock; flag items with 1-3 units.

## Phase 3: theme and conversion
- Full-width photo hero with overlaid text; avoid half-image/half-text and generic narrow sections. Widen content on large screens. Check mobile separately.
- Add-to-cart only: remove "Buy now" (override `blocks/accelerated-checkout.liquid` with an empty block) and open the cart as a side drawer.
- Quantity bundle, automatic: 2 items 10%, 3+ items 15% (`discountAutomaticBasicCreate`). Show it on the product page, cart progress bar, announcement bar and a banner.
- Also: guarantee section, FAQ, trust lines, sticky add-to-cart, complementary-product upsell in the cart.
- Use real photos (Pexels, free for commercial use) or the user's own; never invent claims in imagery.

## Phase 4: store settings before launch
- Set the store name (not the default "My Store N") and a **business email**; recreate policies so the personal email isn't exposed.
- Decide return policy (e.g. 30 days) honestly; shipping policy with real times.
- Pick a plan, enable payments, remove the store password.
- Enable abandoned-checkout emails.

## Phase 5: tracking (before any ad spend)
- Meta pixel + Conversions API, GA4, Microsoft Clarity (leave "Shop with AI" agent off).
- Verify events (ViewContent, AddToCart, InitiateCheckout, Purchase) with a real test purchase.

## Phase 6: Meta ads (Daniel's method, used for BARIO)
- Optimize for **Purchase**. Targeting: country only, ages 18-65+, all genders, no interests, Advantage+ placements. Creative does the targeting.
- Several ads per ad set (different angles/hooks); judge after several days, not hours.
- Naming: campaign "Testing – [Product]", ad set "Broad · M+W · 18+".
- Kill rules used on BARIO: cut an ad at ~₪80 with no add-to-cart; cut an ad set at ~₪190 with no purchase; review the campaign after ~4 days / ~₪650.
- Creatives: UGC-style video, problem/demo hooks, static benefit cards. Reels can be made with ffmpeg plus Playwright text overlays.
- Beauty: no medical/acne/hair-loss claims; add patch-test notes.

## Phase 7: organic and extras
- Instagram has no native scheduling via API (use scheduled tasks); Facebook supports `scheduled_publish_time`.
- Reviews app (Judge.me) with disclosure; affiliate app (GoAffPro) if wanted.

## Tooling gotchas (Shopify Admin GraphQL)
- `themeFilesUpsert` works only on unpublished themes. After `themeDuplicate`, wait for `processing:false`.
- Writes can fail **silently**: always compare `checksumMd5` with the local `md5sum` (JSON files get reformatted, so verify content). A schema setting with `"default": ""` makes a section upload fail silently.
- Deprecated: `collectionUpdate(input:)` (use `collection:`), `productByHandle` (use `productByIdentifier`).
- Images: `stagedUploadsCreate` then multipart upload then `fileCreate`; filename must match the URL extension. Detach with `fileUpdate referencesToRemove`; `fileDelete` is permanent.
- `productVariantsBulkUpdate` accepts `mediaId`; `productReorderMedia` reports `mediaUserErrors`.
- `switch-shop` revokes the previous store's token; warn the user first.
- Preview locally with python-liquid mocks + Playwright, but real Horizon blocks (product page, collection grid) can't be rendered locally.
- Meta Ads MCP calls need `client_conversation_id` (20 chars), `advertiser_job`, `advertiser_request`.

## Pre-launch checklist
Store name and business email set; policies recreated; plan and payments active; password removed; pixel/CAPI/GA4/Clarity verified by a test purchase; bundle discounts live; "Buy now" removed; mobile checked; stock checked; no unsupported claims; theme published by the user.
