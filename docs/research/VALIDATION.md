# VALIDATION: "Forged aircraft-part release certificates in India"

Validated 3 Dec 2026. Read-only: Sethu spec fetched with GET only; no API key used; no DID/schema/credential created.
Labels: **VERIFIED** (source) · **UNVERIFIED** (claimed somewhere, not confirmed) · **ASSUMPTION** (my reasoning).

---

## 1. Verdict: **NO-GO** for aircraft parts. Validate the backup (sports age fraud) next; on the evidence so far it is **GO WITH CONDITIONS**.

**Top 3 reasons**
1. **The selective-disclosure story collapses.** The brief says SD "hides price and supplier data". A release certificate carries **no price**, and the "supplier" *is* the issuer, whom the buyer must see. Receiving inspection needs every Form 1 field (part no., serial, status/work, remarks, approval ref). SD is the organisers' highlight, and here it scores 2/10. ASSUMPTION based on the form's structure ([FAA 8130-3](https://www.faa.gov/documentlibrary/media/form/8130-3.pdf), [CA Form 1 is the Indian ARC](https://www.scribd.com/document/350383496/CAR-21-rev-pdf), the latter an unofficial copy).
2. **The industry is already digitising this, and "why not the existing system?" is not credible in one sentence.** Electronic ARCs exist via ATA Spec 2000 Ch.16, which regulators accept (VERIFIED, [A4A](https://publications.airlines.org/products/spec-2000-authorized-release-certificate-ch-16-revision-2019-1)). EASA AMC 21A.163(c) covers electronic Form 1 (VERIFIED, [EASA](https://www.easa.europa.eu/en/downloads/66699/en)). In the post-AOG coalition, 70% of respondents are moving to digital ARCs (VERIFIED, [GE Aerospace, Sep 2025](https://www.geaerospace.com/news/press-releases/aviation-coalition-report-shows-progress-implementing-recommendations-prevent)). Blockchain part traceability already exists: SkyThread (AFI KLM E&M + Parker) and MagChain (UNVERIFIED vendor claims, [GA Telesis](https://www.gatelesis.com/how-blockchain-technology-is-transforming-aircraft-parts-traceability/), [Military Aerospace](https://www.militaryaerospace.com/commercial-aerospace/news/55414704/magnaghi-group-launches-magchain-for-aircraft-component-traceability)).
3. **No India evidence, and the Sethu fit is awkward.** I found no Indian case of forged ARCs or counterfeit parts. The only Indian case is Air India Express *maintenance-record* forgery, which is a different problem (VERIFIED, [Business Today](https://www.businesstoday.in/india/story/dgca-slams-air-india-express-for-delay-in-engine-fix-alleges-forged-maintenance-logs-483129-2025-07-04)). In Sethu a credential cannot follow a part to a new owner on another team (§3). The asset-custody flow is also close to the organisers' **artisan-provenance** demo.

**What would flip it:** an Indian forged-ARC case, a real field the buyer legitimately should *not* see, and a clear gap left by Spec 2000 e-ARCs. I found none of the three.

---

## 2. Evidence

### 2.1 Is certificate forgery real? **Yes, globally. Not found in India.**
| Claim | Label | Source |
|---|---|---|
| AOG Technics sold parts with forged ARCs; ~£6.9 M of parts, Jan 2019 – Jul 2023 | VERIFIED (SFO) | [SFO conviction](https://www.gov.uk/government/news/sfo-secures-conviction-in-international-aircraft-fraud), [SFO sentence](https://www.gov.uk/government/news/sfo-secures-4-year-prison-sentence-for-aircraft-parts-fraud) |
| Director sentenced to 4 yrs 8 months | VERIFIED (per search summary of SFO release; date not confirmed) | [SFO sentence](https://www.gov.uk/government/news/sfo-secures-4-year-prison-sentence-for-aircraft-parts-fraud) |
| EASA SUP notice: CFM56 parts "supplied with a falsified" ARC | VERIFIED | [EASA SUP](https://www.easa.europa.eu/en/domains/aircraft-products/suspected-unapproved-parts/aircraft-parts-distributed-aog-technics) |
| Forgeries **named real organisations**: fake Safran Form 1s, fake GE 8130-3s | VERIFIED (secondary) | [The Drive](https://www.thedrive.com/news/supplier-caught-distributing-fake-parts-for-worlds-top-selling-jet-engine), [AvWeb](https://avweb.com/flight-safety/counterfeit-engine-parts-scheme-uncovered/) |
| Detected when an airline asked Safran to check a certificate | VERIFIED (secondary) | [Aviation Week](https://aviationweek.com/air-transport/safety-ops-regulation/uk-serious-fraud-office-secures-conviction-aog-technics-case) |
| **Classification:** AOG = *documentation fraud* (forged ARCs; parts' true origin unknown). **Not** proven counterfeit parts. | VERIFIED: EASA says the source of the parts wasn't provided | [EASA SUP](https://www.easa.europa.eu/en/domains/aircraft-products/suspected-unapproved-parts/aircraft-parts-distributed-aog-technics) |
| India: Air India Express altered **maintenance records** for an engine AD | VERIFIED (secondary; DGCA memo via Reuters) | [Business Today](https://www.businesstoday.in/india/story/dgca-slams-air-india-express-for-delay-in-engine-fix-alleges-forged-maintenance-logs-483129-2025-07-04), [ThePrint](https://theprint.in/india/govt-memo-reveals-dgcas-march-warning-to-air-india-about-delay-on-airbus-engine-fix-forging-records/2679871) |
| India: any forged ARC / counterfeit part case | **Not found** (1 targeted search) | — |
| India: any Indian operator received AOG Technics parts | **Not found** | — |

⚠ Do not stretch the Air India Express case (maintenance records) into "forged part certificates in India". A judge will catch it.

### 2.2 How release certificates work in India
| Fact | Label | Source |
|---|---|---|
| CA Form 1 is India's Authorised Release Certificate, listed alongside EASA Form 1 / FAA 8130-3 | UNVERIFIED (unofficial copy) | [CAR-M copy](https://www.scribd.com/document/535640326/CAR-M) |
| CAR-145 Appendix I covers "use of the CA Form 1 for maintenance" | UNVERIFIED (unofficial copy) | [CAR-145 copy](https://www.scribd.com/doc/75285785/Car-145) |
| CAR-145 approval lets an org issue release certificates for items in its approval schedule | VERIFIED (real approval cert) | [Jet Aviation DGCA approval](https://www.jetaviation.com/wp-content/uploads/2024/02/Approval-India-IND.FAMO_.0000000073-Due-Date-10.APR-2027.pdf) |
| Electronic signature / exchange of CA Form 1 addressed in a Dec 2023 DGCA advisory circular (AMC to 21.163(c)) | UNVERIFIED (search summary; circular not opened) | — |
| Rule: no component installed without CA Form 1 | UNVERIFIED (study notes) | [CAR-M note](https://fr.slideshare.net/ABDULLAKHAN12/car-m-note) |

**What we'd model:** CA Form 1 issued by a CAR-145 organisation for a *maintained* (repaired/overhauled) component. It's the Indian document, and AOG's forgeries were of the equivalent EASA/FAA forms. ASSUMPTION.

### 2.3 Who verifies today and where it fails
| Fact | Label | Source |
|---|---|---|
| Receiving inspection must identify unapproved parts and prevent acceptance | VERIFIED | [FAA AC 21-29D](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_21-29D.pdf) |
| EASA tells holders to contact the approving organisation to verify a certificate's origin | VERIFIED | [EASA SUP](https://www.easa.europa.eu/en/domains/aircraft-products/suspected-unapproved-parts/aircraft-parts-distributed-aog-technics) |
| Real user: stores / receiving inspector at the airline or MRO (quality dept) | ASSUMPTION | — |
| Failure point: paper/PDF ARC accepted at face value; verification means emailing the issuer, which few do (AOG ran ~4 yrs) | ASSUMPTION (consistent with SFO timeline) | — |

### 2.4 What already exists
| System | What it does | Gap left | Label |
|---|---|---|---|
| ATA Spec 2000 Ch.16 e-ARC | Electronic Form 1 / 8130-3 exchange, regulator-recognised | Revocation/recall status and custody: **UNVERIFIED whether covered** | VERIFIED existence ([A4A](https://publications.airlines.org/products/spec-2000-authorized-release-certificate-ch-16-revision-2019-1), [FAA Order 8130.21H](https://www.faa.gov/documentLibrary/media/Order/FAA_Order_8130.21H.pdf)) |
| EASA AMC 21A.163(c) | Computer-generated signature, electronic Form 1 | Same | VERIFIED ([EASA](https://www.easa.europa.eu/en/downloads/66699/en)) |
| Aviation Supply Chain Integrity Coalition (Feb 2024) | 13 recommendations incl. digital ARCs; 70% acting by Sep 2025 | Industry already converging on the same fix | VERIFIED ([report PDF](https://www.aviationsuppliers.org/asa/files/cclibraryfiles/filename/000000005402/Aviation%20Supply%20Chain%20Integrity%20Coalition%20-%20Report%20-%20FINAL.pdf), [GE](https://geaerospace.com/news/press-releases/coalition-delivers-report-help-prevent-future-unapproved-parts-entering-aviation)) |
| SkyThread (AFI KLM E&M + Parker) | Blockchain component data sharing | Already the "blockchain for parts" answer | UNVERIFIED (vendor) |
| MagChain (Magnaghi) | Verification data on chain, docs off chain | Same pattern as ours | UNVERIFIED (vendor) |
| EASA blockchain study | Costs/benefits of blockchain part tracking | Regulator already studying it | UNVERIFIED (doc not opened) ([EASA](https://www.easa.europa.eu/en/downloads/140370/en)) |
| DGCA digitisation of CA Form 1 | — | Not found | — |

### 2.5 "Why isn't an existing system enough?"
Best one-sentence attempt: *"e-ARCs prove who signed a certificate, but not whether it was later recalled or which buyer currently owns that serial; Sethu adds live revocation and a shared custody record."*
**Credibility: WEAK.** Spec 2000's revocation coverage is unverified, and SkyThread/MagChain already claim the custody and traceability half. **Flagged as a kill risk.**

---

## 3. Feasibility map (from `/openapi.yaml`, VERIFIED unless marked)
Spec: [openapi.yaml](https://api.13-126-76-180.sslip.io/openapi.yaml), v0.1.0, OpenAPI 3.1. The platform "generates and keeps every private key".

| Step | Endpoint | Notes |
|---|---|---|
| Issuer DID (CAR-145 org) | `POST /v1/dids` `{subject_type: "Organization", role: "issuer"}` | Lifetime quota `dids`, `issuer_dids` |
| Part DID | `POST /v1/dids` `{subject_type: "NonHuman"}` | NonHuman exists in enum |
| Schema w/ disclosable fields | `POST /v1/schemas` (`json_schema` draft 2020-12; `disclosable` = **top-level only**) | Starts `pending` until **operator approves** |
| Become issuer | `POST /v1/issuers` | Operator approves; `issuer_approved` check depends on it |
| Issuance | `POST /v1/credentials` `{issuer_did, schema_id, holder_did, claims, valid_until}` | `vc+sd-jwt` if disclosable; revocation + suspension entries auto-created |
| Presentation | `POST /v1/presentations` `{credential_id, holder_did, disclose, nonce, audience}` | **`holder_did` must be the team's DID *and* the credential subject.** Single credential only |
| Verify | `POST /v1/verify` `{credential, nonce?, audience?}` (public) | Report has `valid, issuer, holder, schema_id, credential_id, claims, checks[]` |
| Revoke / suspend / reinstate | `POST /v1/credentials/{id}/revoke · /suspend · /reinstate` | Issuing team only; revoke permanent; reinstate on revoked = 409 |
| Status | `GET /v1/credentials/{id}/status`, public `GET /status/{list_id}` | Bitstring status list |
| Asset create | `POST /v1/assets` `{asset_id, creator_did, owner_did?, metadata_hash, media_hash, *_uri?}` | Hash = `0x` + 64 hex: accepts our SHA-256 |
| Asset transfer | `POST /v1/assets/{id}/transfer` `{new_owner_did, expected_owner_did?}` | Current owner must be **calling team's** DID; mismatch on expected owner = 409, no write |
| History / proof-bundle | `GET /v1/assets/{id}/history`, `/proof-bundle` | Team key required; **cross-team readability not specified** |

**Structural problem (VERIFIED from spec, consequence is ASSUMPTION):** keys live in the issuing team's wallet, and a presentation can only be made by the team holding the subject DID. When a part is sold to an MRO on another team, that MRO **cannot present** the part's credential. Workaround: skip presentations. The seller forwards the SD-JWT (anyone can drop disclosures), the buyer verifies it, and ownership comes from the asset record. This loses holder binding, and the chain has **no link between asset and credential**, so the app must bind them via `metadata_hash = H(credential)`.

**Your "known gaps" vs. the spec:**
| Gap | Status |
|---|---|
| No derived predicates | VERIFIED: only top-level `disclosable` properties |
| No multi-credential presentation | VERIFIED: single `credential_id` |
| No delegation chains | VERIFIED by absence |
| No verifier-initiated request flow | VERIFIED by absence (corrects my earlier CLAUDE.md, which assumed one from the transcript) |
| No single-use nonce enforcement | VERIFIED: verify only checks nonce *equals* the given value; nothing consumes it |
| No ledger audit queries | VERIFIED for team routes (credential metadata listing is admin-only) |

### Six attacks
| Attack | Sethu check that fails it | Proven by spec? |
|---|---|---|
| (a) Forged cert naming a real org | `signature` + `issuer_approved`: a forger can't sign with the real org's DID; their own DID isn't approved for the schema | **Spec** (checks exist); app must also map DID → DGCA approval no. (ASSUMPTION) |
| (b) Serial edited after issue | SD-JWT disclosure digest no longer matches the signed payload | **ASSUMPTION** about *which* check fails; test T4 |
| (c) Unapproved issuer | `issuer_approved` | **Spec** |
| (d) Revoked / suspended | `revocation_status`, `suspension_status` | **Spec** |
| (e) Replay at second buyer | `holder_binding` with buyer-specific `audience`; app stores used nonces | **Spec** for audience; nonce reuse = app. **But presentations are unusable across teams (above)** |
| (f) Same part sold twice | Transfer requires current owner; `expected_owner_did` → 409 | **Spec** within one team; across teams depends on asset readability (T5) |

---

## 4. Five-minute tests (for tonight; ⚠ = consumes lifetime quota)
| # | Test | Decides |
|---|---|---|
| T1 | `GET /v1/account`: read `quotas` (dids, issuer_dids, schemas, credentials) | Whether any plan fits |
| T2 | `POST /v1/verify {"credential":"x"}`: check report shape (only failed `format`) | Report parsing |
| T3 | Verify a real presentation with a wrong `audience` → expect `holder_binding` false | Attack (e) |
| T4 | Flip one char in an SD-JWT disclosure, verify → which check fails | Attack (b) |
| T5 | `GET /v1/assets/{id}` on an asset **another team** created → 200 or 404 | Attack (f) cross-team |
| T6 ⚠ | Issue to a `NonHuman` DID; then `createPresentation` from a different team → expect 404 | Holder model |
| T7 ⚠ | Suspend → verify → reinstate → verify; time each write | Demo latency (spec: writes wait for block, 10 s timeout) |
| T8 | Transfer with wrong `expected_owner_did` → 409, no write | Double-sale |
| T9 | Ask organisers: typical schema / issuer **approval latency** | Critical path |
| T10 | `GET /v1/schemas/approved`: any aviation/provenance schema already there? | Overlap |

## Limits vs. plan
| Limit | Label | Impact |
|---|---|---|
| Body ≤ 256 KiB | VERIFIED (spec) | Fine |
| Rate limits: token bucket per team / per client IP for public reads | VERIFIED (spec) | **Numbers (≈60/min) UNVERIFIED**; fine for a demo |
| Claim value ≤ 1000 chars | **UNVERIFIED**: not in spec | Fine for Form 1 fields |
| Lifetime quotas (dids, active_dids, issuer_dids, schemas, credentials) | VERIFIED exist; values UNVERIFIED (T1) | Each part = 1 DID + 1 credential + 1 asset; keep demo ≤ 5 parts |
| Writes synchronous, 10 s outbound timeout | VERIFIED (spec) | 1-2 s writes UNVERIFIED (T7) |
| Schema + issuer need operator approval | VERIFIED (spec) | **Blocks the demo if approval is slow (T9)** |
| DID label ≤ 20 chars | VERIFIED (spec) | Cosmetic |

---

## 5. Judge Q&A (hostile, aviation + security)
| # | Question | Honest answer | Rating |
|---|---|---|---|
| 1 | What if an **approved** organisation lies? | The credential faithfully signs the lie. We only make revocation fast after detection. AOG wasn't an approved org, so we cover that case, not insiders. | **WEAK** |
| 2 | Why blockchain? | A shared revocation and custody record across competing MROs, with no single owner. But SkyThread/MagChain already do this, and e-ARCs cover signatures. | **WEAK** |
| 3 | Who runs the issuer registry in real life? | DGCA (approval holders). Our app's allowlist stands in for it. Without DGCA, it's a club list. | **WEAK** |
| 4 | Does this need DGCA to adopt it? | Yes. CA Form 1 is a regulated document; a parallel credential has no legal standing. | **UNANSWERABLE** (without DGCA) |
| 5 | What stops a forged physical part carrying a real certificate? | Nothing in the credential. It needs physical-digital binding (data plate, tag). Only a *duplicate serial* clash on chain is caught. | **WEAK** |
| 6 | What does this do that a signed PDF with a QR code doesn't? | Live recall/suspension status, issuer-approval check, custody record. Only STRONG if Spec 2000 e-ARCs lack revocation (unverified). | **WEAK** |
| 7 | Where is the selective disclosure? | Price isn't on a Form 1, and the buyer needs every field. Possible reframe: hide prior operators, show "non-incident: true", "cycles remaining" (UNVERIFIED that the industry wants this). | **WEAK** |
| 8 | The platform holds every private key, so can the operator sign as Safran? | Yes, in this PoC (spec: platform "generates and keeps every private key"). Production needs org-held keys. | **UNANSWERABLE** (PoC limit) |
| 9 | When the part is sold, how does the new owner present its credential? | They can't on Sethu (keys don't leave a team). We verify the forwarded SD-JWT and check the chain owner; holder binding is lost. | **WEAK** |
| 10 | Has a forged ARC ever been found in India? | None found. Our only Indian case is maintenance-record forgery. | **UNANSWERABLE** |
| 11 | Isn't this the organisers' artisan-provenance demo with jet parts? | Same asset create/transfer/history pattern; the difference is the regulated issuer. | **WEAK** |

**Score: 0 STRONG, 8 WEAK, 3 UNANSWERABLE.**

---

## 6. Scores (1-10; for domain risk, 10 = low risk)
| Criterion | Aircraft parts | Reason | Sports age fraud | Reason |
|---|---|---|---|---|
| Real-world problem | 8 | AOG Technics, SFO-convicted | 8 | BCCI 2-yr ban after 3 birth certificates ([Outlook](https://www.outlookindia.com/sports/age-fraud-bcci-rohit-yadav-cricket-association-of-bengal)); WFI suspended 11 for fake/edited certificates ([The Bridge](https://thebridge.in/wrestling/wfi-suspends-11-wrestlers-fake-birth-certificates-54121)); ~20 Subroto Cup teams expelled ([Khel Now](https://khelnow.com/football/indian-football-instances-age-fraud-202512)); "endemic" ([SCMP](https://www.scmp.com/sport/other-sport/article/3366246/india-grapples-with-endemic-menace-age-fraud-sports-experts-want-stiffer-sanctions)). All secondary. |
| Uniqueness | 4 | e-ARCs, coalition, SkyThread; artisan-provenance overlap | 5 | Age predicate is the facilitators' own bar example and the Aadhaar app does age; season eligibility window + suspension during inquiry is the new part |
| Sethu fit | 5 | Credential can't follow the part across teams; asset↔credential link is app-side | 9 | Pre-signed `u17_eligible_2026_27`, `valid_until` = age-out date, suspend/reinstate during inquiry, revoke on fraud: all native |
| Selective-disclosure story | 2 | No price on ARC; buyer needs all fields | 8 | Hides DOB, Aadhaar, parents, address. Small leak: an eligibility band implies a ~2-yr birth window |
| Demo strength | 7 | AOG hook; attacks fail visibly | 7 | "Three birth certificates" story; inquiry → suspend → reinstate is visual |
| Buildable in ~36 h | 6 | Domain learning + cross-team workaround | 9 | One schema, one credential type, no assets |
| Domain risk | 3 | Aviation judges will catch form/regulation errors | 8 | Rules are public and simple |
| India relevance | 3 | No Indian forged-ARC case found | 9 | Indian federations, Indian cases |
| **Total /80** | **38** | | **63** | |

**Backup's own risks (not yet red-teamed):**
- **Garbage in:** if the root birth certificate is fake, the credential certifies the lie. The issuer must be the federation's age-verification cell (documents + medical test), not the registrar alone. UNVERIFIED how federations verify today.
- **"Why not the federation's own registration DB?"** Draft answer: those DBs aren't shared with the thousands of school/state/private tournaments that get cheated. UNVERIFIED.
- **Duplicate identities across federations** need a dedup design. ASSUMPTION.
- **Run this same validation on it before building.**

---

## 7. Kill-criteria check (aircraft parts)
| # | Criterion | Holds? | Why |
|---|---|---|---|
| 1 | An existing system clearly solves it | **PARTLY** | e-ARCs (Spec 2000 Ch.16, EASA AMC) solve forged *signatures*; industry is moving to them; blockchain traceability exists |
| 2 | ≥ 3 of 6 attacks can't be shown failing | **No** | a, c, d spec-backed; e, f work within one team; b needs T4 |
| 3 | A core step needs a feature Sethu lacks | **PARTLY** | Cross-team credential custody / presentation by new owner impossible; workaround drops holder binding |
| 4 | "Why not existing" answer not credible | **Yes** | See §2.5 |

**Two criteria hold (one fully, two partly), and selective disclosure, the judges' highlight, scores 2/10: NO-GO.**

---

## 8. Sources
- SFO: [conviction](https://www.gov.uk/government/news/sfo-secures-conviction-in-international-aircraft-fraud) · [sentence](https://www.gov.uk/government/news/sfo-secures-4-year-prison-sentence-for-aircraft-parts-fraud) · [charge](https://gov.uk/government/news/sfo-charges-global-aircraft-parts-supplier-with-fraud-offence)
- EASA: [AOG Technics SUP notice](https://www.easa.europa.eu/en/domains/aircraft-products/suspected-unapproved-parts/aircraft-parts-distributed-aog-technics) · [AMC 21A.163(c)](https://www.easa.europa.eu/en/downloads/66699/en) · [blockchain study](https://www.easa.europa.eu/en/downloads/140370/en)
- FAA: [AC 21-29D](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_21-29D.pdf) · [Order 8130.21H](https://www.faa.gov/documentLibrary/media/Order/FAA_Order_8130.21H.pdf) · [Form 8130-3](https://www.faa.gov/documentlibrary/media/form/8130-3.pdf)
- Industry: [A4A Spec 2000 Ch.16](https://publications.airlines.org/products/spec-2000-authorized-release-certificate-ch-16-revision-2019-1) · [Coalition report](https://www.aviationsuppliers.org/asa/files/cclibraryfiles/filename/000000005402/Aviation%20Supply%20Chain%20Integrity%20Coalition%20-%20Report%20-%20FINAL.pdf) · [GE coalition progress](https://www.geaerospace.com/news/press-releases/aviation-coalition-report-shows-progress-implementing-recommendations-prevent) · [Aviation Week](https://aviationweek.com/air-transport/safety-ops-regulation/uk-serious-fraud-office-secures-conviction-aog-technics-case) · [The Drive](https://www.thedrive.com/news/supplier-caught-distributing-fake-parts-for-worlds-top-selling-jet-engine) · [AvWeb](https://avweb.com/flight-safety/counterfeit-engine-parts-scheme-uncovered/) · [GA Telesis](https://www.gatelesis.com/how-blockchain-technology-is-transforming-aircraft-parts-traceability/) · [MagChain](https://www.militaryaerospace.com/commercial-aerospace/news/55414704/magnaghi-group-launches-magchain-for-aircraft-component-traceability)
- India aviation: [Business Today: AIX records](https://www.businesstoday.in/india/story/dgca-slams-air-india-express-for-delay-in-engine-fix-alleges-forged-maintenance-logs-483129-2025-07-04) · [ThePrint](https://theprint.in/india/govt-memo-reveals-dgcas-march-warning-to-air-india-about-delay-on-airbus-engine-fix-forging-records/2679871) · [Jet Aviation DGCA approval](https://www.jetaviation.com/wp-content/uploads/2024/02/Approval-India-IND.FAMO_.0000000073-Due-Date-10.APR-2027.pdf) · CAR copies (unofficial): [CAR-21](https://www.scribd.com/document/350383496/CAR-21-rev-pdf), [CAR-145](https://www.scribd.com/doc/75285785/Car-145), [CAR-M](https://www.scribd.com/document/535640326/CAR-M)
- Sports: [Outlook: Rohit Yadav](https://www.outlookindia.com/sports/age-fraud-bcci-rohit-yadav-cricket-association-of-bengal) · [The Bridge: WFI](https://thebridge.in/wrestling/wfi-suspends-11-wrestlers-fake-birth-certificates-54121) · [Khel Now](https://khelnow.com/football/indian-football-instances-age-fraud-202512) · [SCMP](https://www.scmp.com/sport/other-sport/article/3366246/india-grapples-with-endemic-menace-age-fraud-sports-experts-want-stiffer-sanctions)
- Sethu: [openapi.yaml](https://api.13-126-76-180.sslip.io/openapi.yaml) · [docs](https://api.13-126-76-180.sslip.io/docs)
- Not reachable / not opened: DGCA CAR originals on dgca.gov.in; Dec 2023 DGCA advisory circular; Spec 2000 Ch.16 text (paywalled).
