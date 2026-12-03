# SCORES: Phase 4 (harsh, 1-10)

R = real problem · T = triangle fit · SD = selective-disclosure strength · N = novelty vs organizer demos · F = feasible in 36 h · W = demo wow · A = can show an attack failing · E = our team's edge (security/CTF, Python, n8n, RAG)

| # | Idea | R | T | SD | N | F | W | A | E | **Σ/80** |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Rx-Once (single-use prescription) | 7 | 9 | 8 | 8 | 7 | 8 | 10 | 9 | **66** |
| 4 | Quota Pass (UDID + OBC-NCL) | 9 | 9 | 9 | 6 | 8 | 7 | 9 | 7 | **64** |
| 17 | Crop Plot Pass + double-insurance nullifier | 8 | 8 | 6 | 9 | 7 | 8 | 9 | 7 | **62** |
| 6 | Medical cert without diagnosis | 5 | 9 | 9 | 7 | 9 | 6 | 8 | 6 | **59** |
| 5 | Scholarship eligibility + anti-double-dip | 8 | 9 | 8 | 5 | 8 | 6 | 8 | 6 | **58** |
| 13 | Verify-the-Caller | 6 | 7 | 5 | 5 | 8 | 7 | 8 | 7 | **53** |
| 16 | DPDP parental consent | 7 | 8 | 8 | 7 | 6 | 5 | 7 | 6 | **54** |
| 8 | Gig/domestic worker safe-to-hire | 7 | 8 | 8 | 7 | 8 | 6 | 5 | 6 | **55** |
| 27 | Caregiver delegation | 4 | 7 | 7 | 8 | 6 | 6 | 7 | 6 | **51** |
| 10 | Gig reputation → credit | 5 | 8 | 8 | 5 | 8 | 5 | 5 | 5 | **49** |
| 11 | Tenant pass | 5 | 7 | 8 | 5 | 7 | 5 | 6 | 5 | **48** |
| 12 | Verified landlord | 5 | 7 | 5 | 7 | 8 | 5 | 6 | 5 | **48** |

## One-line reasons (R · T · SD · N · F · W · A · E)
- **1 Rx-Once:** diversion is real and current, but no source shows *forged* prescriptions at scale (R7) · doctor/patient/pharmacy is a textbook triangle (T9) · hides diagnosis, derives age ≥ 18 (SD8) · "status = consumed" is a new use of revocation; the "suspended doctor" check overlaps the organizers' suspended-agent demo (N8) · **F7 only because it's unverified whether a verifier can write status on SETU** · second pharmacy rejected live (W8) · four attacks naturally fail (A10) · double-spend/replay is pure CTF thinking (E9).
- **4 Quota Pass:** Khedkar + 2025 UDID rackets + Centre SOP (R9) · two real issuers (T9) · hiding a diagnosis is the most humane selective-disclosure story (SD9) · feels like "government certificate verification", and the UDID portal already validates (N6) · simple predicates (F8) · less visual (W7) · unauthorised hospital rejected, expired NCL rejected (A9) · moderate (E7). **Hole:** a corrupt *authorised* doctor still issues fakes; we can only revoke fast.
- **17 Crop Plot Pass:** state-scale fraud, mostly allegations (R8) · farmer as holder fits, insurer verifier fits (T8) · insurer legitimately needs identity, so selective disclosure is only "hide owner & other holdings" (SD6) · nobody's done agri at this school as far as we know (unverified) (N9) · **nullifier needs a hash-anchor endpoint: unverified** (F7) · "same plot, second insurer → rejected" (W8) · (A9) · (E7). **Hole:** biggest frauds were insider collusion.
- **5 Scholarship:** strong sources (R8) · (T9) · (SD8) · too close to "academic" and to #4 (N5) · (F8) · (W6) · forged income PDF and ghost student (A8) · (E6).
- **6 Medical cert:** evidence mostly pre-2024 (R5) · (T9) · diagnosis hiding (SD9) · (N7) · easiest build (F9) · boring visually (W6) · fake doctor, edited dates (A8) · (E6). Best used as **stretch credential inside #1** (same doctor issuer).
- **13 Verify-the-Caller:** 2025 cases down 86% (R6) · the victim-as-verifier is under pressure and scammers just refuse to show a credential (T7) · officer's privacy isn't a compelling selective-disclosure story (SD5) · same shape as the organizers' "fake agent rejected" demo (N5).
- **16 DPDP consent:** law is real, fraud data isn't (R7) · relationship credential is novel; Aadhaar app covers age but relation coverage is **unverified** (N7) · two issuers + child binding is fiddly (F6) · dull demo (W5).
- **8 Gig/domestic:** real but vendor-sourced (R7) · the real attack (account renting) needs biometrics we can't build (A5).
- **27, 10, 11, 12:** weak or vendor/blog-only evidence (R4-5).

## Unverified claims affecting scores
| Claim | Affects | Status |
|---|---|---|
| SETU lets a verifier (or app on its behalf) mark a credential "consumed" | #1 F, A | **Unverified: check Swagger first** |
| SETU has a generic hash-anchor endpoint | #17 F, #5 nullifier | **Unverified** |
| H1 prescriptions legally single-use | #1 R | **Unverified** (no primary source) |
| No cross-pharmacy dispensing check exists today | #1 N | **Unverified** |
| UDID portal returns the full record to verifiers | #4 SD vs today | **Unverified** |
| NCL validity 1 yr vs 3 yr | #4 expiry demo | **Conflicting sources** |
| Agri use case not on SETU's CyStar use-case list | #17 N | **Unverified: site unreachable** |

Top 5 sent to red-team: **1, 4, 17, 6, 5**. Results below.

## Red-team (Phase 5): `judge-red-team` subagent, summarised
All 5 still work **without** SETU-native SD: salted per-field disclosures (RFC 9901), issuer-signed boolean claims, KB-JWT-style holder signature over verifier nonce. Never hash low-entropy IDs (Rx no., ABHA, khasra); use random secrets or issuer-keyed HMAC.

| # | Hardest judge question | Biggest hole | Fix | Verdict |
|---|---|---|---|---|
| 1 Rx-Once | "Chemists sell codeine with **no** Rx. How does single-use stop that?" | Fraud is mostly pharmacy-side diversion, not patient reuse | Add **drug inspector** (4th actor): H1 stock bought vs. `consumed` count per pharmacy DID → flag. Model Rx as **repeat counter** (Rule 65(11) allows prescriber-specified repeats, [search summary](https://future.indiankanoon.org/doc/147665881/)) | **Fix → keep** |
| 4 Quota Pass | "Karnataka fakes came from *authorised* doctors and pass the UDID portal. What does SETU add?" | Hiding disability *type* is wrong: scribe rules need it ([DEPwD](https://aicte.gov.in/sites/default/files/Guidelines%20for%20conducting%20written%20examination%20for%20persons%20with%20specified%20disabilities%20covered%20under%20the%20definition%20of%20section.pdf)); NCL ≠ income < 8L (parents' rank also counts) | Disclose category + accommodations; hide diagnosis, %, income. Issuer signs `NCL=true, FY`. Per-issuer issuance-rate anomaly flag (counts only) | **Fix** |
| 17 Crop | "PMFBY uses one insurer per cluster ([PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=1707034)). Who's the second insurer?" | Insider fraud dominates; NCIP already validates land records ([Lok Sabha](https://eparlib.sansad.in/bitstream/123456789/3021838/1/AU1669_ebhZWg.pdf)) | Reframe: owner (bank route) vs. tenant (CSC route) on the same plot; HMAC(k_revenue, ULPIN‖season) nullifier; area budget | **Fix or drop** |
| 6 Med cert | "The ₹525 cert is signed by a *real* doctor." | Only stops fake doctors and edited dates | Merge into #1 as a 2nd credential type | **Drop → merge** |
| 5 Scholarship | "NSP OTR already de-duplicates via Aadhaar ([FAQ](https://scholarships.gov.in/public/FAQ/OTR%20FAQ%20v1.4.pdf))" | Already built; fraud is institution-side | — | **Drop** |

**Organizer overlap:** "suspended/unauthorised issuer rejected" (#1, #4, #6) mirrors the organizers' suspended-agent demo, so keep it as a secondary attack, never the headline.

### Post-red-team scores
| # | Before | Change | After |
|---|---|---|---|
| 1 Rx-Once | 66 | +1 N (inspector reconciliation is new), +1 R (legal basis: Rule 65(11)) | **68** |
| 4 Quota Pass | 64 | −2 SD (category must be shown), −1 N (MCC eligibility cert already a derived yes/no) | **61** |
| 17 Crop | 62 | −2 R/T (single insurer), −1 F | **59** |
| 6 | 59 | merged into #1 | — |

### Team critique (2 Dec): "pharmacy can identify the tablet and infer the diagnosis"
**Correct.** And Rule 65(3)(h) makes the pharmacy record the **patient's name**, prescriber, drug and qty in the H1 register ([rule text](https://future.indiankanoon.org/doc/147665881/), [NHSRC](https://www.nhsrcindia.org/sites/default/files/2021-07/Attachment%20A%2C%20Schedule%20H1%20register%20and%20NDPS%20Forms.pdf)). For single-indication drugs, drug = diagnosis. Remaining SD: other line items, address/phone/ABHA/exact DOB hidden. That's data minimisation, not a derived-answer moment.

| # | SD | Σ/80 | Σ with SD ×2 |
|---|---|---|---|
| 1 Rx-Once | 8 → **4** | **64** | 68 |
| 4 Quota Pass | 7 | 61 | **68** |
| 5 | 58 | dropped | — |
