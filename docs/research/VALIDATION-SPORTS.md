# VALIDATION: Federation-issued age credential for junior sports (India)

Validated 3 Dec 2026. Read-only: spec read via GET; no API key; nothing created. Labels: **VERIFIED** (URL) · **UNVERIFIED** · **ASSUMPTION**. Spec citations = [openapi.yaml](https://api.13-126-76-180.sslip.io/openapi.yaml) v0.1.0.

---

## 1. Verdict: **GO WITH CONDITIONS** (58/80 vs. aircraft 38/80)

**Top 3 reasons**
1. **Sethu does every core step natively.** Suspend (inquiry) → reinstate (cleared) / revoke (proven fraud) maps exactly to the fraud-case lifecycle. Also native: `validity_period` (age-out), `issuer_approved` (empanelled hospital), `holder_binding` with `audience` (per-tournament). PROVEN BY SPEC.
2. **Real, current, Indian, and the government wants it.**
   - The draft National Code against Age Fraud in Sports (NCAAFS) 2025 proposes a verified-age portal linked to the National Sports Repository System (NSRS), plus Integrity Officers (VERIFIED via press, [Tribune](https://www.tribuneindia.com/news/sports/union-sports-ministry-puts-draft-national-code-against-age-fraud-in-sports-in-public-domain-invites-suggestions), [The Bridge](https://thebridge.in/news/national-code-against-age-fraud-sports-explained-52495)).
   - Cases: BCCI two-year ban after three birth certificates; WFI suspended 11 wrestlers for fake/edited certificates (VERIFIED, secondary).
3. **Biggest risk is novelty, not feasibility.** The government's own NCAAFS portal (status unknown), FIFA Connect ID and W3C OpenTrack already cover parts of this. Win by positioning as **the privacy-preserving way to build what NCAAFS proposes**, not as a rival.

**Conditions (all must hold)**
| # | Condition |
|---|---|
| C1 | Confirm NCAAFS 2025 is still not notified, or that no live organiser-facing lookup exists. If it is live, re-evaluate. |
| C2 | **Fix the DOB leak:** `valid_until` is always visible (§3), so set it to a **season boundary** (e.g. 31 Mar 2027), never the player's personal age-out date. |
| C3 | Never claim to stop fake birth certificates. Claim: fraud becomes non-portable, two-evidence, and revocable everywhere at once. |
| C4 | Synthetic data only; parental consent mocked; no X-ray images, real names or photos. |
| C5 | Run T1-T3 (§7) tonight. Operator approval of 2 schemas + 2 issuers is the critical path. |

---

## 2. Existing solutions
| System | What it does | Gap | Label |
|---|---|---|---|
| **Draft NCAAFS 2025** (MYAS) | 3 mandatory documents (birth cert, ID, school cert); TW3/MRI/dental tests when age is doubted; Integrity Officers; NSRS-linked portal for verification data | Draft. Released 12 Mar 2025, "set for Cabinet approval" Aug 2025, **no notification found**. Whether organisers get a privacy-preserving lookup: UNVERIFIED | VERIFIED (press: [Tribune](https://www.tribuneindia.com/news/sports/union-sports-ministry-puts-draft-national-code-against-age-fraud-in-sports-in-public-domain-invites-suggestions), [Daily Excelsior](https://www.dailyexcelsior.com/?p=2040819), [The Bridge](https://thebridge.in/news/national-code-against-age-fraud-sports-explained-52495)). Primary PDF **unreachable** (TLS error on [yas.gov.in](https://yas.gov.in/sites/default/files/Draft%20%20National%20Code%20against%20Age%20Fraud%20in%20Sports%20%28NCAAFS%29%202025.pdf)). "QR ID cards in DigiLocker": UNVERIFIED (single search summary) |
| SAI empanelled age-verification hospitals | SAI invites hospitals for age verification tests (AVT) | Results go to SAI/Khelo India; not portable to other organisers | VERIFIED existence ([SAI EOI](https://sportsauthorityofindia.gov.in/sai_new/public/assets/uploads/tenders/1743740021_EOI%20for%20AVT_RC%20Chandigarh.pdf)); data-use terms UNVERIFIED |
| Khelo India / NSRS ID | Athlete profile + unique NSRS ID ("digital sports resume") | Not an age-eligibility proof; no revocation status for organisers (UNVERIFIED) | VERIFIED ([Khelo India guide](https://dashboard.kheloindia.gov.in/public/front/assets/become_kia/How%20to%20become%20a%20Khelo%20India%20Athlete.pdf)) |
| Khelo India certificates on DigiLocker | Games certificates in DigiLocker | Achievement docs, full disclosure | VERIFIED ([SAI](https://www.sportsauthorityofindia.gov.in/sai/assets/news/1681193457_Sports%20Authority%20of%20India%20integrates%20Khelo%20India%20games%20certificates%20with%20DigiLocker.pdf)) |
| BCCI age verification | TW3 bone test + "+1 factor"; second bone test allowed from 2025 | Internal to BCCI; **inquiry into U-16 bone-test anomalies** shows the issuer side fails too | VERIFIED ([Deccan Herald](https://www.deccanherald.com/sports/cricket/bcci-to-conduct-an-additional-bone-test-for-age-determination-in-junior-cricket-3588075), [Outlook](https://www.outlookindia.com/sports/cricket/bcci-bone-test-investigation-probe-u-16-cricket-discrepancies-age-fraud-reports)) |
| BCCI player ID / biometrics | — | **Not found** in search | — |
| AIFF | TW3 programme; rating "recorded with the AIFF"; Central Registration System (CRS) | Football only; TW3 waived for state/national championships for a year (undated report) | VERIFIED ([AIFF guidelines](https://www.the-aiff.com/media/uploads/2021/03/AIFF-Skeletal-Maturity-Determination-Program-Guidelines-2019-20.pdf), [Goal](https://www.goal.com/en-in/news/india-aiff-tw3-age-verification-isl-i-league/1t63twtl6ugxl1i5jmdsyobees)) |
| FIFA Connect ID | Unique ID for players ≥ 10; duplicate detection on name, DOB, nationality | Football, federation-internal; exposes DOB to the federation | VERIFIED ([FIFA ID overview](https://fifaconnect.freshdesk.com/en/support/solutions/articles/7000044678-fifa-id-overview)) |
| World Athletics ID | Unique ID for elite athletes | Elite only; not junior age eligibility | VERIFIED (via [W3C OpenTrack](https://w3c.github.io/opentrack-cg/spec/credentials-uc)) |
| W3C OpenTrack / Open Athletics CG | Draft use cases: federations issue licences, medical clearances to athlete wallets | **Draft use cases, not deployed**; nothing on age verification found | VERIFIED ([use cases](https://w3c.github.io/opentrack-cg/spec/credentials-uc), [2026 post](https://www.w3.org/community/opentrack/2026/04/03/use-cases-of-decentralized-sports-credentials/)) |
| Identfy | — | **Not found** | — |
| Aadhaar app age check | Age ≥ 18 etc. | Proves birth-registry age, not sports eligibility + medical evidence + inquiry status | VERIFIED ([PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2219790)) |

**One-sentence "why not existing":**
*Federation databases and the planned NSRS portal answer age questions for insiders, but the school, state and private tournaments that actually get cheated have no live way to check "U-17 eligible this season, not under inquiry" without collecting the child's birth certificate.*
**Credibility: MEDIUM.** It holds only while NCAAFS is unnotified (C1). **Kill risk: PARTIAL.**

---

## 3. Feasibility from the spec
| Step | Endpoint | Note |
|---|---|---|
| Federation issuer DID | `POST /v1/dids {subject_type: Organization, role: issuer}` | `issuer_dids` quota |
| Hospital issuer DID | same | 2nd issuer DID |
| Player DID | `POST /v1/dids {subject_type: Human, role: holder}` | **Key held by platform in our team wallet** (custodial) |
| Organiser | No DID needed: public `POST /v1/verify`; `audience` = tournament ID string | — |
| Schemas | `POST /v1/schemas` ×2: `AgeEligibility`, `BoneTest`; `disclosable` = top-level only | Operator approval (pending → active) |
| Become issuer | `POST /v1/issuers` ×2 | Operator approval |
| Issue | `POST /v1/credentials {issuer_did, schema_id, holder_did, claims, valid_until}` | `valid_until` must be > now; becomes `validUntil` |
| Present | `POST /v1/presentations {credential_id, holder_did, disclose:["eligible_u17_2026_27"], nonce, audience}` | **One credential per presentation** (no multi-credential) |
| Verify | `POST /v1/verify {credential, nonce, audience}` | Report: `valid, issuer, holder, credential_id, claims, checks[]` |
| Inquiry / cleared / fraud | `POST /v1/credentials/{id}/suspend` → `/reinstate` / `/revoke` | Issuing team only; revoke permanent |

**DOB leak (important).** `valid_until` "becomes `validUntil`" (PROVEN BY SPEC). Only top-level `credentialSubject` properties are disclosable (PROVEN BY SPEC). So `validUntil` is visible to every verifier (ASSUMPTION, strong; confirm in T5 by decoding the JWS). A birthday-based age-out date = the DOB. **Use season-end dates** (condition C2).

**Second leak:** disclosing both `eligible_u14` and `eligible_u17` narrows the birth window. Disclose only the band the tournament asks for.

### Attacks
| Attack | What makes it fail | Label |
|---|---|---|
| Edited DOB / edited eligibility claim | DOB is not in the credential. Editing a disclosed boolean breaks the SD digest → `signature` (or `format`) fails | Check exists: **PROVEN BY SPEC**; which check fires: **ASSUMPTION** (T8) |
| Expired age band | `validity_period` vs. `validUntil` (season end) | **PROVEN BY SPEC** (check + `valid_until`); demo with `now + 3 min` |
| Revoked fake certificate | `revocation_status` | **PROVEN BY SPEC** |
| Under inquiry | `suspension_status`; reinstate clears it | **PROVEN BY SPEC** |
| Replay at second tournament | `holder_binding`: presentation `audience` ≠ tournament B's audience | **PROVEN BY SPEC** (equality check). Same-tournament nonce reuse: **app stores used nonces** (spec doesn't consume nonces) |
| Duplicate registration (two federations / three birth certs) | Issuer checks its own registry before issuing (dedup key = HMAC of APAAR/Aadhaar, off chain); Sethu has no ledger query | **ASSUMPTION** (app-level). Cross-federation dedup **unsolved** without a shared issuer (e.g. SAI) |
| Bone test from another person | App requires bone-test and eligibility presentations with the **same `holder`** (report field exists). The physical swap at the hospital is **not** stoppable on chain; the hospital must bind the X-ray to a face/biometric check at test time | Same-holder check: **PROVEN BY SPEC** (field); swap: **UNSOLVED**. Swaps are real: "athlete submitted the bone test of someone else" ([SCMP/Reuters](https://www.scmp.com/sport/other-sport/article/3366246/india-grapples-endemic-menace-age-fraud-sports-experts-want-stiffer-sanctions)) |
| Unapproved hospital | `issuer_approved` + app allowlist of SAI-empanelled hospitals | **PROVEN BY SPEC** (check) + ASSUMPTION (allowlist) |

**Gaps that matter:** no multi-credential presentation, so two presentations + an app-side same-holder check (workable). Keys are custodial: who controls a 13-year-old's wallet is a judge question (Q6).

---

## 4. Garbage in: issuer design
**Issuer = federation age-verification cell**, issuing only when *independent* evidence agrees:
| Gate | Rule | Source |
|---|---|---|
| G1 Documents | 3 documents must agree on DOB (birth cert, ID, school cert); the NCAAFS draft requires exactly these three | VERIFIED (press) |
| G2 Late registration flag | Birth registered > 1 yr after birth → no doc-only credential; medical evidence required. WFI found 95 delayed registrations among suspects | ASSUMPTION (rule) / VERIFIED ([The Bridge](https://thebridge.in/wrestling/wfi-suspends-11-wrestlers-fake-birth-certificates-54121)) |
| G3 Medical evidence | Separate `BoneTest` credential from an **empanelled** hospital (2nd issuer), bound to the same holder DID, with photo/biometric check at X-ray (off chain) | ASSUMPTION |
| G4 Consistency | Bone age within band (with margin) AND documents agree → `eligible_*: true`. Disagreement → no credential; case opened | ASSUMPTION |
| G5 Evidence level | Disclosable claim `evidence: "docs" \| "docs+medical"` so organisers can demand the stronger one | ASSUMPTION |
| G6 Dedup | HMAC(APAAR/Aadhaar) lookup in the issuer DB before issuing; never on chain | ASSUMPTION |

**What remains unsolved (say it before a judge does):**
- **Genuine-but-false birth certificates:** a real registrar issues a certificate with a false date. Digital birth registration only covers births from 1 Oct 2023 ([Business Standard](https://www.business-standard.com/india-news/birth-certificate-to-be-single-document-for-aadhaar-admissions-from-oct-1-123091400429_1.html)), so today's U-14/U-17 players have old paper records.
- **Bone tests can't resolve one year:** the Supreme Court treats radiological age as ±2 years and "not conclusive" ([Mukarrab, (2017) 2 SCC 210](https://mphc.gov.in/PDF/web_pdf/JJC/UPLOADED/Mukarrabandors.%20v.%20State%20of%20U.P.,%20(2017)%202%20SCC%20210.pdf), [Business Standard 2016](https://business-standard.com/article/pti-stories/ossification-test-can-t-be-considered-conclusive-sc-116120101354_1.html)). BCCI uses a narrower ±6 months for TW3 ([ESPNcricinfo](https://www.espncricinfo.com/story/_/id/22253405/bcci-adopts-new-age-verification-method)). Science limit, not ours.
- **Corrupt authorised issuer** (BCCI U-16 bone-test anomalies, VERIFIED [Outlook](https://www.outlookindia.com/sports/cricket/bcci-bone-test-investigation-probe-u-16-cricket-discrepancies-age-fraud-reports)): we only make revocation instant and bulk.
- **Test-time impersonation:** physical, off chain.

---

## 5. Children's data (DPDP)
| Point | Label |
|---|---|
| DPDP Rules notified 13 Nov 2025; verifiable parental consent needed before processing a child's (< 18) data | VERIFIED ([LiveLaw](https://www.livelaw.in/amp/top-stories/digital-personal-data-protection-rules-2025-notified-309928), [DSCI FAQ](https://www.dsci.in/files/content/documents/2025/FAQs-on-Children-and-PwD-personal-data.pdf)) |
| Rule number: Rule 10 (consent) vs. Rule 11/12 (exemptions): **sources conflict** | UNVERIFIED (check gazette) |
| Fourth Schedule exempts educational institutions, crèches, child transport, with conditions; **sports federations not named** | VERIFIED for listed entities ([Storyboard18](https://www.storyboard18.com/digital/dpdp-rules-carve-out-key-exemptions-for-healthcare-providers-schools-and-childcare-services-processing-childrens-data-84208.htm)); sports absence: VERIFIED by absence in sources seen |
| Child-data provisions take effect 13 May 2027 | UNVERIFIED (single source, [SCC Online](https://www.scconline.com/blog/post/2025/12/26/digital-personal-data-protection-rules-2025-key-highlights/)) |
| Platform licence is "Test data only" | VERIFIED (spec `info.license`) |

**Safe demo approach:**
- **Data:** synthetic players only ("Test Player 07"); no real names, photos, DOBs, Aadhaar or X-rays.
- **Credential contents:** booleans plus season only. The bone-test credential discloses `bone_age_within_band: true`, never the bone age.
- **Parental consent:** a mocked guardian-consent receipt in the app DB, shown as a UI step before issuance. Say plainly that it is mocked; DPDP verifiable parental consent would come via the guardian's DigiLocker/Aadhaar token.
- **Chain:** holds only DIDs, schema hash and status bits (spec: platform "never puts personal data on chain").

---

## 6. Judge Q&A
| # | Question | Honest answer | Rating |
|---|---|---|---|
| 1 | A fake birth certificate goes in; doesn't your credential just certify the lie? | Three-document consistency + independent medical issuer + late-registration flag. A *genuine-but-false* certificate still passes if the bone test is within margin. | **WEAK** |
| 2 | Bone tests are ±2 years per the Supreme Court. How can you decide U-17? | We can't beat the science; medical evidence only catches gross fraud. Credential = federation's decision, made revocable. | **WEAK** |
| 3 | The NCAAFS draft already proposes a verified-age portal. Why you? | If it ships, we're its privacy layer: no DOB to organisers, live suspension status, works for non-federation events. If it already does this, we lose. | **WEAK** (depends on C1) |
| 4 | Why blockchain, not a federation API? | Shared revocation/suspension status that any organiser checks without an account; tamper-evident issuer list. A well-run central API could do most of it. | **WEAK** |
| 5 | What if the empanelled hospital lies (BCCI U-16 anomalies)? | Two-issuer rule, bulk revocation of that issuer's credentials, per-issuer rate anomaly flags. Detection is still human. | **WEAK** |
| 6 | Who controls a 13-year-old's wallet and keys? | In this PoC the platform holds keys (spec). Real: guardian-controlled wallet with verifiable parental consent. Not demonstrable on Sethu (no delegation). | **UNANSWERABLE** (on Sethu) |
| 7 | Doesn't `validUntil` leak the DOB? | It would. We set season-end expiry; the disclosed band reveals only the cohort. | **STRONG** |
| 8 | A kid shows his older friend's credential at the venue? | Holder binding proves the key, not the face. Disclose a photo claim for a manual match at check-in (PII stays off chain). | **WEAK** |
| 9 | Who suspends during an inquiry, and is it fair? | Federation Integrity Officer (NCAAFS draft role) suspends; reinstate is reversible and leaves no permanent mark; revoke only on a proven case. | **STRONG** |
| 10 | Isn't this the facilitators' "above 18" bar example? | It's a season-window eligibility with two issuers and an inquiry lifecycle (suspend/reinstate), not a birthday check. The core predicate is still age. | **WEAK** |

**Tally: 2 STRONG (Q7, Q9), 7 WEAK, 1 UNANSWERABLE. Better than aircraft (0 STRONG), still mostly WEAK.**

---

## 7. Scores
| Criterion | Aircraft | Sports | Sports reason |
|---|---|---|---|
| Real-world problem | 8 | 8 | BCCI, WFI, Subroto Cup, "endemic" (secondary); NCAAFS draft proves government priority |
| Uniqueness | 4 | **4** | NCAAFS portal planned, FIFA ID, OpenTrack drafts; age is the canonical example |
| Sethu fit | 5 | **8** | Native status lifecycle; minus no multi-credential presentation, custodial minor keys |
| Selective-disclosure story | 2 | **7** | DOB, documents, bone age hidden; cohort still inferable; `validUntil` must be fixed |
| Demo strength | 7 | **7** | Inquiry → suspend → reinstate → revoke is visual; "3 birth certificates" hook |
| Buildable in ~36 h | 6 | **8** | 2 schemas, 2 issuers; approval latency is the risk |
| Domain risk (10 = low) | 3 | **7** | Bone-test science contested; children's data |
| India relevance | 3 | **9** | Indian federations, Indian draft code |
| **Total /80** | **38** | **58** | |

**Kill-criteria check (sports)**
| # | Criterion | Holds? |
|---|---|---|
| 1 | Existing system clearly solves it | **No** (NCAAFS unnotified; others are sport-internal). Partial risk → C1 |
| 2 | ≥ 3 of 6 attacks can't be shown failing | **No**: edited, expired, revoked, replay fail by spec; duplicate is app-level; bone-swap fails only the same-holder check |
| 3 | Core step needs a missing Sethu feature | **No**: multi-credential presentation → two presentations |
| 4 | "Why not existing" not credible | **Medium**; conditional on C1 |

---

## 8. Five-minute tests (priority order; ⚠ = uses lifetime quota)
| # | Test | Decides | Quota |
|---|---|---|---|
| T1 | `GET /v1/account`: read quotas. Need ≥ 3 DIDs, 2 issuer DIDs, 2 schemas, ~8 credentials | Whether the plan fits | none |
| T2 | Ask organisers: schema + issuer approval turnaround tonight | Critical path | none |
| T3 | `GET /v1/schemas/approved`: any age/sports schema already there? (spec lets us issue against another team's approved schema) | Overlap, reuse | none |
| T4 | `POST /v1/verify {"credential":"x"}`: report shape | Parser | none (public) |
| T5 ⚠ | Issue with `valid_until = now+3 min`; decode JWS: is `validUntil` visible? Verify before/after expiry | DOB-leak fix, expiry demo | 1 credential |
| T6 ⚠ | Present with `audience=T-A`, verify with `audience=T-B` → `holder_binding` false | Replay attack | 0 (reuse T5 credential) |
| T7 ⚠ | Suspend → verify → reinstate → verify → revoke → verify; time each write | Inquiry demo, latency | status writes on T5 credential |
| T8 | Flip one char in a disclosure of T5's SD-JWT → which check fails | Tamper attack | none |
| T9 ⚠ | Second credential (BoneTest) to the same holder; verify both, compare `holder` | Bone-swap mitigation | 1 credential |
| T10 | Read NCAAFS status on yas.gov.in from a browser (the TLS error may be ours) | C1 | none |

---

## 9. Sources
- Sethu: [openapi.yaml](https://api.13-126-76-180.sslip.io/openapi.yaml) (checks enum, `valid_until`→`validUntil`, top-level `disclosable`, presentations, suspend/reinstate/revoke, licence "Test data only")
- NCAAFS 2025: [draft PDF, unreachable](https://yas.gov.in/sites/default/files/Draft%20%20National%20Code%20against%20Age%20Fraud%20in%20Sports%20%28NCAAFS%29%202025.pdf) · [Tribune](https://www.tribuneindia.com/news/sports/union-sports-ministry-puts-draft-national-code-against-age-fraud-in-sports-in-public-domain-invites-suggestions) · [The Bridge](https://thebridge.in/news/national-code-against-age-fraud-sports-explained-52495) · [Daily Excelsior](https://www.dailyexcelsior.com/?p=2040819) · [Outlook](https://www.outlookindia.com/sports/others/ncaafs-2025-sports-ministry-takes-action-on-age-fraud-releases-draft-for-feedback)
- Cases: [Outlook: Rohit Yadav](https://www.outlookindia.com/sports/age-fraud-bcci-rohit-yadav-cricket-association-of-bengal) · [The Bridge: WFI](https://thebridge.in/wrestling/wfi-suspends-11-wrestlers-fake-birth-certificates-54121) · [Khel Now](https://khelnow.com/football/indian-football-instances-age-fraud-202512) · [SCMP/Reuters](https://www.scmp.com/sport/other-sport/article/3366246/india-grapples-endemic-menace-age-fraud-sports-experts-want-stiffer-sanctions)
- Federations: [BCCI second bone test](https://www.deccanherald.com/sports/cricket/bcci-to-conduct-an-additional-bone-test-for-age-determination-in-junior-cricket-3588075) · [BCCI anomalies probe](https://www.outlookindia.com/sports/cricket/bcci-bone-test-investigation-probe-u-16-cricket-discrepancies-age-fraud-reports) · [BCCI TW3 2012](https://www.espncricinfo.com/story/_/id/22253405/bcci-adopts-new-age-verification-method) · [AIFF TW3 guidelines](https://www.the-aiff.com/media/uploads/2021/03/AIFF-Skeletal-Maturity-Determination-Program-Guidelines-2019-20.pdf) · [Goal: AIFF waiver](https://www.goal.com/en-in/news/india-aiff-tw3-age-verification-isl-i-league/1t63twtl6ugxl1i5jmdsyobees) · [SAI AVT EOI](https://sportsauthorityofindia.gov.in/sai_new/public/assets/uploads/tenders/1743740021_EOI%20for%20AVT_RC%20Chandigarh.pdf) · [Khelo India guide](https://dashboard.kheloindia.gov.in/public/front/assets/become_kia/How%20to%20become%20a%20Khelo%20India%20Athlete.pdf) · [SAI DigiLocker](https://www.sportsauthorityofindia.gov.in/sai/assets/news/1681193457_Sports%20Authority%20of%20India%20integrates%20Khelo%20India%20games%20certificates%20with%20DigiLocker.pdf)
- International: [FIFA ID overview](https://fifaconnect.freshdesk.com/en/support/solutions/articles/7000044678-fifa-id-overview) · [W3C OpenTrack use cases](https://w3c.github.io/opentrack-cg/spec/credentials-uc) · [OpenTrack 2026 post](https://www.w3.org/community/opentrack/2026/04/03/use-cases-of-decentralized-sports-credentials/)
- Law: [Mukarrab (2017) 2 SCC 210](https://mphc.gov.in/PDF/web_pdf/JJC/UPLOADED/Mukarrabandors.%20v.%20State%20of%20U.P.,%20(2017)%202%20SCC%20210.pdf) · [SC 2016 ossification](https://business-standard.com/article/pti-stories/ossification-test-can-t-be-considered-conclusive-sc-116120101354_1.html) · [Umesh Yadav 2025](https://www.verdictum.in/court-updates/supreme-court/umesh-yadav-v-the-state-of-bihar-2025-insc-1336-ossification-test-margin-of-error-school-records-juvenility-1598732) · [RBD Amendment 2023](https://www.business-standard.com/india-news/birth-certificate-to-be-single-document-for-aadhaar-admissions-from-oct-1-123091400429_1.html) · DPDP: [LiveLaw](https://www.livelaw.in/amp/top-stories/digital-personal-data-protection-rules-2025-notified-309928), [DSCI FAQ](https://www.dsci.in/files/content/documents/2025/FAQs-on-Children-and-PwD-personal-data.pdf), [Storyboard18](https://www.storyboard18.com/digital/dpdp-rules-carve-out-key-exemptions-for-healthcare-providers-schools-and-childcare-services-processing-childrens-data-84208.htm), [SCC Online](https://www.scconline.com/blog/post/2025/12/26/digital-personal-data-protection-rules-2025-key-highlights/)
- Not reachable / not found: NCAAFS PDF (TLS), Identfy, BCCI biometric registration, DigiLocker QR ID claim, NCAAFS notification.
