# VALIDATION: SafeStaff (police-issued child-facing clearance credential)

Validated 3 Dec 2026. Read-only: spec via GET; no API key; nothing created; no installs. Labels: **VERIFIED** (URL) · **UNVERIFIED** · **CONTRADICTED** · **ASSUMPTION**. Spec = [openapi.yaml](https://api.13-126-76-180.sslip.io/openapi.yaml) v0.1.0. Same 8 criteria as VALIDATION-INSURANCE.md.

---

## 1. Verdict: **GO WITH CONDITIONS.** Weaker than the research said: **54/80 as proposed (≈ 6.8/10, not 8.5)**, 57/80 if conditions C1-C4 are adopted.

| Idea | As proposed | With fixes | Note |
|---|---|---|---|
| **SafeStaff** | 54 | **57** | Best demo and the clearest gap in India; worst legal/ethics exposure |
| Sports age band | 56 | 56 | Safe; but "age" is the facilitators' own example, and NCAAFS overlap |
| Caste/category validity | 55 | 55 | **Not re-validated in this pass** (scored from earlier research); same family as the organisers' income-certificate demo |

Totals are within ±3, which is noise. The decision rests on the reasons below, not on the points.

**Recommendation: SafeStaff, *only* with C1-C4 below; otherwise sports age band.**

**Top 3 reasons**
1. **The gap is real and primary-sourced.** The Delhi Police PCC FAQ says "There is no date of validity is fixed for issued PCC", because it covers "his /her past period not for his /her upcoming period" (Q21). Verification happens via QR/portal, with a download window of one year (Q25, Q28). VERIFIED ([FAQ PDF](https://pcccvr.delhipolice.gov.in/ClientApp/documents/FAQ_PCC.pdf)). **No Indian system was found that tells a school when an already-cleared worker is later charged.** NSW (Australia) and the FBI already run exactly that service, so the concept is proven elsewhere and missing here.
2. **Sethu fits the core mechanic natively.** Suspend/reinstate/revoke; **re-verifying a stored presentation reads the chain at the current time**, so a school can re-check nightly without a new presentation; status carries no reason field. PROVEN BY SPEC (§4).
3. **But the idea as written has legal/ethical defects that a judge will find:**
   - Suspending on *any* FIR conflicts with how the Supreme Court tells employers to treat pending cases (*Avtar Singh*).
   - A "parent at the gate" verifier turns a suspension into public stigma.
   - The hidden `record_summary` should not be in the credential at all.
   - Sethu's **public status list lets anyone who ever saw the credential watch it** after the worker leaves.

**Conditions (must all hold, or pick sports)**
| # | Condition |
|---|---|
| C1 | Suspend only on a **chargesheet / court cognizance for a child-safety offence** (POCSO, sexual offences, offences against children), after review by the issuing unit and notice to the worker. Not on any FIR. |
| C2 | Every verifier UI shows only **"Cleared" / "Not currently cleared"**: suspended, revoked and expired collapse into one state. No reason, ever. **Drop "parent at the gate"** as a verifier; keep school HR and the van-operator registry. |
| C3 | **Data minimisation:** remove `dob`, `guardian_name`, `address`, `id_document_reference`, `record_summary` from the credential entirely. No verifier needs them; "hidden but present" is a liability (the holder can be pressured to disclose). |
| C4 | Synthetic data only; issuer labelled **"SIMULATED police unit"**; no real FIRs, names or photos. |
| C5 | Tonight, T1-T2 (§9) must pass, and organisers must OK the topic (message in §9). |

---

## 2. Claim re-verification
| # | Claim | Finding | Label |
|---|---|---|---|
| 1 | POCSO Rules 2020, Rule 3(4): "police verification and background check on periodic basis" of staff, regular or contractual | Secondary sources agree: institutions must run police verification and background checks "on a periodic basis" for every employee who has contact with children, teaching or non-teaching, regular or contractual. Gazette text **not read** | **UNVERIFIED** exact wording; substance VERIFIED secondary ([Business Standard](https://www.business-standard.com/article/pti-stories/centre-notifies-new-pocso-rules-making-law-for-sexual-offences-against-children-more-stringent-120031300398_1.html), [comparison table](https://fighttrafficking.org/wp-content/uploads/2020/06/POCSO-Rules-Comparison-table_FINAL.pdf)) |
| 1b | MoE School Safety Guidelines 2021 / NCPCR 2021 manual specify a renewal interval | Guidelines exist and states were directed to implement them (2024); **no renewal interval found**; NCPCR manual not found | UNVERIFIED ([DoSEL PDF](https://dsel.education.gov.in/sites/default/files/update/guidelines_sss.pdf), [AIR](https://www.newsonair.gov.in/education-ministry-directs-all-states-uts-to-implement-guidelines-on-school-safety)) |
| 2 | Delhi PCC has "no date of validity" | FAQ Q21: "There is no date of validity is fixed for issued PCC". It covers the past, "not for his /her upcoming period" | **VERIFIED** (primary, [FAQ](https://pcccvr.delhipolice.gov.in/ClientApp/documents/FAQ_PCC.pdf)) |
| 2b | How a PCC is verified | Q28: "through the PCC web portal either by using Q.R. Code facility" or printed details. Q25: "PCC Confirmation/Status" option, one-year window | **VERIFIED** (primary) |
| 2c | What a PCC discloses | Q29: if criminal involvement is found, case details and present status "will be printed in the certificate". **Today = full disclosure** | **VERIFIED** (primary). Strong today-vs-Sethu contrast |
| 2d | Delhi school-staff PCC | Delhi requires verification of all school staff since 2017; 72k applications verified; a "PCC for school" portal exists (now migrated; page refused automated fetch) | VERIFIED existence ([Millennium Post](https://www.millenniumpost.in/delhi/since-2017-72k-applications-of-school-staff-verified-338221), [Tribune 2017](https://www.tribuneindia.com/news/archive/nation/delhi-govt-directs-schools-to-verify-staff-members-465891)); renewal/notification features UNVERIFIED |
| 2e | Other states' expiry / QR / DigiLocker / status API | Only vendor/forum claims ("6 months" convention, "QR common"); Karnataka moved verification online (Seva Sindhu). **No state status/revocation API found** | UNVERIFIED ([Deccan Herald: Karnataka](https://www.deccanherald.com/india/karnataka/bengaluru/background-verification-in-karnataka-goes-digital-1202957.html), [NoBroker forum](https://www.nobroker.in/forum/how-long-pcc-is-valid)) |
| 3 | Any Indian system that notifies an employer when a cleared person is later named in an FIR | **None found** (CCTNS/ICJS are police-internal; Maharashtra GR is pre-appointment; MV Aggregator Guidelines 2025 mandate driver police verification, but no recurring/notify feature found) | VERIFIED by absence (limited search) ([Maharashtra GR coverage](https://www.theweek.in/wire-updates/national/2025/05/14/bom5-mh-schools-guidelines.html), [MV Aggregator Guidelines 2025](https://morth.gov.in/sites/default/files/circulars_document/MV-Aggregators-Guidelines-2025%20-%20English%20and%20Hindi.pdf)) |
| 3b | Maharashtra GR 13 May 2025 | Police verification of all teaching and non-teaching staff before appointment; contractors and transport staff too; CCTV; a 6 Jun 2025 transport GR adds driver background checks | VERIFIED (secondary; GR text not read) ([The Week](https://www.theweek.in/wire-updates/national/2025/05/14/bom5-mh-schools-guidelines.html), [Careers360](https://news.careers360.com/maharashtra-school-safety-guidelines-attendance-thrice-cctv-good-bad-touch-training-staff-verification-badlapur-sexual-abuse-case)) |
| 4 | Pune ATS: 41 fake PCCs (Dec 2024) | It was **Pimpri-Chinchwad ATS**, at a telecom company in Dighi. Count conflicts: 41 ([Bridge Chronicle](https://www.thebridgechronicle.com/news/pimpri-chinchwad-ats-busts-fake-police-verification-certificate-racket-two-agents-booked)) vs 31 ([Punekarnews, 11 Dec 2024](https://www.punekarnews.in/over-30-fake-police-clearance-certificates-found-at-tata-communications-in-pimpri-chinchwad/)); agents "booked" vs "arrested" | **VERIFIED with conflicts** (not school staff; telecom contract workers) |
| 4b | Delhi Police constable fake-PCC case | **Not found** | UNVERIFIED |
| 5 | Nigdi school rehire (Aug 2024) | PE teacher previously booked/arrested under molestation and POCSO, "served time in jail" (one report says convicted ~2018); school took him back; arrested again Aug 2024 with principal and trustees | **VERIFIED** ([Business Standard](https://www.business-standard.com/india-news/teacher-7-others-held-for-sexual-harassment-of-12-year-old-girl-in-pune-124082400343_1.html), [India TV](https://www.indiatvnews.com/maharashtra/pune-school-principal-pt-teacher-seven-arrested-student-sexual-harassment-case-pocso-act-investigation-police-repeat-offender-nigdi-police-station-2024-08-24-948473)) |
| 5b | ⚠ Does Nigdi show *stale verification* harm? | **No.** The record pre-dated the rehire; a one-time PCC at rehire would have shown it. It shows *no check / school ignored it*, not continuous-status failure | **CONTRADICTED** as evidence for the continuous-status feature |
| 6 | NDSO accessible only to law enforcement | MHA: "accessible only to the law enforcement agencies"; Rajya Sabha reply: "exclusively for… law enforcement agencies" via ICJS | **VERIFIED** ([PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=1546835), [MHA RS reply](https://www.mha.gov.in/MHA1/Par2017/pdfs/par2019-pdfs/rs-02012019/2314.pdf)) |
| 7 | Statistic on abuse by staff with prior records / unverified staff | **None exists in what I found.** NCRB 2024: 96.6% of POCSO penetrative-assault accused were known to the victim; no breakdown for school staff or prior records | **No statistic** (NCRB figure VERIFIED via [India Today NE](https://www.indiatodayne.in/national/story/close-acquaintances-behind-966-per-cent-of-child-sexual-abuse-cases-ncrb-1388512-2026-05-07)) |

---

## 3. Existing systems
| System | What it does | Gap left | Label |
|---|---|---|---|
| Delhi Police PCC (incl. school-staff route) | Point-in-time record check (SCRB, CCTNS, ICJS); QR/portal confirmation for 1 yr; prints case details if found | No validity, no later status, full disclosure | VERIFIED ([FAQ](https://pcccvr.delhipolice.gov.in/ClientApp/documents/FAQ_PCC.pdf)) |
| Other state PCC portals (MH, KA, TN) | Online application; QR claimed | Status/notify: not found | UNVERIFIED |
| NDSO | Sex-offender registry | Law enforcement only; employers can't query | VERIFIED |
| **NSW Working With Children Check** | **Continuous monitoring**; once an employer verifies a worker, "we will let you know immediately" if barred | **This is the feature SafeStaff proposes**: works in NSW, absent in India | **VERIFIED** ([OCG NSW](https://ocg.nsw.gov.au/working-children-check/organisation/role-employer)) |
| **UK DBS Update Service** | Employer runs a free instant **status check** (subscription + consent); "should not be considered continuous monitoring" | Pull, not push: same as Sethu's re-verify | **VERIFIED** ([gov.uk employer guide](https://www.gov.uk/government/publications/dbs-update-service-employer-guide/dbs-update-service-employer-guide)) |
| **FBI Rap Back** | Notifies the enrolling agency if an enrolled employee is later arrested (childcare cited) | Arrest-triggered, the same fairness critique as FIR-suspension | **VERIFIED** ([FBI PIA](https://www.fbi.gov/file-repository/pia-ngi-rap-back-service.pdf), [Maryland](https://dpscs.maryland.gov/publicservs/rap_back.shtml)) |
| Verifiable-credential police clearance pilots | — | **None found** | — |

**One-sentence "why not existing":** *Indian police clearances are point-in-time certificates with no validity date and no post-issue status, so a school never learns that a cleared worker was later charged; NSW and the FBI solve this with notification services, and SafeStaff gives Indian schools a revocable "cleared / not currently cleared" answer that discloses less than today's PCC.*
**Credibility: MEDIUM-STRONG**, but vulnerable to "police could add a status API" (Q1, §6).

---

## 4. Sethu feasibility map
| Step | Endpoint | Label |
|---|---|---|
| Police unit issuer DIDs (≥ 2 to show multi-issuer) | `POST /v1/dids {subject_type: Organization, role: issuer}` | PROVEN; count limited by `issuer_dids` quota (value unknown) |
| Worker DID | `POST /v1/dids {subject_type: Human}` | PROVEN |
| Schema v1 / v2 | `POST /v1/schemas` (each a new `schema_id` + `version`; pending until operator approves) | PROVEN |
| Issuer approval per schema | `POST /v1/issuers` (operator approves/revokes) | PROVEN; the same DID requesting a 2nd schema does **not** use another `issuer_dids` slot |
| Issue | `POST /v1/credentials` with `valid_until` (+12 months) | PROVEN |
| Present | `POST /v1/presentations` (disclose, nonce, audience) | PROVEN |
| Verify | public `POST /v1/verify` | PROVEN |
| FIR/charge → discharge → conviction | `/suspend` → `/reinstate` → `/revoke` (reinstate after revoke = 409) | PROVEN |

**Settled questions**
| Q | Answer | Label |
|---|---|---|
| a. Stored presentation re-verified after suspension fails `suspension_status`? | Yes. Verify "runs… against the chain with the server's current time"; checks include `suspension_status`. Report includes `credential_id` (status appears as check results, no separate field). Re-check needs no new presentation: same string + same nonce/audience passes `holder_binding` again (equality only) | **PROVEN BY SPEC** (confirm in T1) |
| b. Freshness by issue time? | Nothing in the spec checks presentation age; only nonce, audience, validity, status | **ASSUMPTION** (absence; T4) |
| c. Reason on suspend/revoke? Visible? | **No request body at all** → no reason stored; status is a bitstring | **PROVEN BY SPEC** |
| c2. ⚠ Leak | Verifier sees *which* check failed: suspended (= case pending) vs revoked (= convicted). And `GET /status/{list_id}` is **public, no auth**, so anyone holding the credential can keep watching its bit after the worker leaves | **PROVEN** (public endpoint, separate checks); per-credential index visibility = ASSUMPTION (T2). Mitigate in UI (C2) and with 12-month expiry |
| d. Disclosable types / top-level / names + photo | `disclosable` = top-level properties of a JSON Schema (any JSON type). Claims **not** listed are always visible, so "hidden" fields must be disclosable-and-withheld, or (better, C3) absent | PROVEN (top-level); always-visible semantics = **ASSUMPTION** (spec: "may disclose selectively") |
| e. Several issuer DIDs; rogue issuer fails `issuer_approved` | Quota-bound. Platform **refuses to issue** for an unapproved DID (403 `ISSUER_NOT_APPROVED`), so a verify-time `issuer_approved` failure needs a credential signed outside the platform (e.g. `did:key`) | Refusal **PROVEN**; verify-time failure **ASSUMPTION** (T7) |
| f. Schema v2 | New approval + new `schemas` slot. **`schema_match` will NOT fail a valid v1**: it checks a credential against its own schema. "v2 required after cutoff" = app rule on `report.schema_id` | **PROVEN** (report has `schema_id`); enforcement = app |
| g. Human subject; `holder_binding` for a different subject | Holder must be the credential subject and in the presenting team (else 404). KB-JWT over nonce/audience | **PROVEN**. Custodial keys: binding proves the platform key, not the face |
| h. App stores used nonces / presentation hashes | Nothing prevents it; verifier supplies its own nonce | **PROVEN** (absence of enforcement) |

**Attacks**
| Attack | What fails it | Label |
|---|---|---|
| 1 Forged clearance naming a real station | `signature` + `issuer_approved`; app maps DID → police unit | PROVEN (checks); mapping = ASSUMPTION |
| 2 `valid_until` / `cleared_child_facing` edited | `validUntil` in signed payload → `signature`; disclosed claim edit → digest mismatch | PROVEN check exists; which check fires = ASSUMPTION (T5) |
| 3 Issuer not approved | Issuance refused 403; verify-time `issuer_approved` | Refusal PROVEN; verify-time ASSUMPTION (T7) |
| 4 Suspend → reinstate → revoke | `suspension_status` / `revocation_status` | **PROVEN** |
| 5 Replay at second school | `holder_binding` audience mismatch (app must always send audience) | **PROVEN** |
| 6 Impostor with colleague's credential | Presentation must come from subject DID (PROVEN); face vs disclosed photo | Face check = ASSUMPTION (human). **Weakest** |
| 7 v1 after v2 cutoff | App rejects `schema_id ≠ v2` | ASSUMPTION (app); `schema_match` won't do it |

**Lifetime quota estimate:** DIDs ~5 (2 police units, 3 workers incl. impostor); issuer_dids 2; schemas 2 (v1, v2); credentials ~5. Fits only if `GET /v1/account` shows at least these (values unknown).

---

## 5. Legal, ethics, privacy
| Issue | Finding | Label | Safest design |
|---|---|---|---|
| Suspending on an FIR | *Avtar Singh* (2016) 8 SCC 471: a pending case isn't an automatic bar; employers must weigh "gravity of the offence". Automatic suspension on any FIR is harder to defend | VERIFIED (secondary: [LiveLaw](https://www.livelaw.in/suppression-information-employeecandidates-sc-issues-guidelines), [SC order citing para 38.4](https://api.sci.gov.in/jonew/bosir/orderpdf/2829270.pdf)) | **C1:** chargesheet/cognizance for child-safety offences, reviewed by the unit, worker notified |
| Presumption of innocence / Art. 21 / defamation | A public "suspended" signal before conviction risks stigma and defamation | ASSUMPTION (legal reasoning, not a cited ruling) | **C2:** one "not currently cleared" state, no reason, no parent verifier |
| Today's baseline | Delhi PCC already **prints** pending-case details (FAQ Q29) | VERIFIED | SafeStaff discloses **less** than today. Lead with this |
| DPDP: employer storing verification | Section 7(i) "employment purposes" is a legitimate use; scope for pre-employment checks unclear; Rules say legitimate uses apply from 13 May 2027 | VERIFIED (secondary: [Bar & Bench](https://www.barandbench.com/view-point/navigating-legitimate-use-exemption-employee-data-digital-personal-data-protection-act-2023), [Mondaq](https://www.mondaq.com/india/data-protection/1755320/is-consent-required-to-process-employees-personal-data-under-the-dpdp-act)); date UNVERIFIED | Store only result + credential_id + date; no record data |
| DPDP: criminal-record data | No separate category found in the Act or commentary | UNVERIFIED (absence) | Never put record data in the credential (C3) |
| DPDP: children's data | Data principals here are adult workers; children's data isn't processed | ASSUMPTION | — |
| Who may issue | Only state police (Special Branch / SCRB) issue PCCs; schools and students can't | VERIFIED for Delhi ([FAQ](https://pcccvr.delhipolice.gov.in/ClientApp/documents/FAQ_PCC.pdf)) | Demo issuer is a **simulation**, labelled on screen |
| Safe demo | Synthetic workers ("Test Driver 03"), generated avatar photos, fictional FIR numbers, "SIMULATED" banner | — | C4 |

**Harms to innocent workers and mitigations**
| Harm | Mitigation |
|---|---|
| False/malicious FIR → loss of livelihood | C1 trigger + human review + fast reinstate |
| Name-match false positive | Issuer-side identity binding; worker notice and appeal before suspend |
| Stigma at the gate | C2: no parent verifier, single neutral state |
| Ex-employer keeps watching a public status bit | 12-month expiry; reissue gives a new status index (ASSUMPTION); disclose the limit |
| Coerced disclosure of hidden fields | C3: don't include them |
| Permanent blacklisting after acquittal | Revoke only on conviction; reinstate on discharge |
| Exclusion of migrants who can't get a PCC | Out of scope; state it |

---

## 6. Judge Q&A
| # | Question | Honest answer | Rating |
|---|---|---|---|
| 1 | Why can't the police just add expiry and a status API to their own portal? | They could, per state. SafeStaff's value is one format across 36 police forces, verifiable by any school without accounts, disclosing only a boolean. A national police API would match it. | **WEAK** |
| 2 | Most abusers have no record, so isn't this false assurance? | Yes for first offenders; no Indian statistic either way (96.6% known to victim, not record status). It closes the known-record and post-hire-charge gaps only. Must be said on stage. | **WEAK** |
| 3 | Suspending on an FIR punishes the innocent. | Agreed; we trigger on chargesheet for child-safety offences, reviewed, with notice and reinstate. The verifier sees only "not currently cleared". Today's PCC prints the case details. | **STRONG** (with C1/C2) |
| 4 | Can a corrupt constable issue a clean clearance? | Yes; the credential signs what the unit decides. We add per-unit DIDs, revocation, and an audit trail of who issued. Not prevention. | **WEAK** |
| 5 | Does any state want this? | Mandates exist (POCSO Rule 3(4) periodic checks; Delhi since 2017; Maharashtra GR May 2025), but no state has asked for continuous status. | **WEAK** |
| 6 | How does the school learn of a suspension after hiring? | It stores each worker's presentation and re-verifies nightly; the chain is read at current time (spec). Pull, like the UK DBS Update Service; no push like NSW. | **STRONG** |
| 7 | Why Sethu and not a database? | Federated issuers (many police units), tamper-evident issuer approval, public status without accounts. A national DB could do it; we show the trust and privacy model. | **WEAK** |
| 8 | Isn't criminal-record data too sensitive for a student hackathon? | No record data exists in the credential or our DB (C3); synthetic data only; issuer simulated and labelled. | **STRONG** |
| 9 | Your status list is public. Can an ex-employer watch a worker forever? | Within validity, yes (Sethu design). Mitigated by 12-month expiry and the single neutral state. A Sethu-level limitation we disclose. | **WEAK** |
| 10 | Isn't "suspended actor rejected" the organisers' AI-agent demo? | Same status mechanism, different domain and trigger; the novelty is the legal design and the post-hire re-check. | **WEAK** |

**Tally: 3 STRONG, 7 WEAK, 0 UNANSWERABLE** (vs sports 2 STRONG, insurance-e 2 STRONG).

---

## 7. Scores (1-10; reasoning inline)
| Criterion | SafeStaff | Caste/category validity* | Sports age band |
|---|---|---|---|
| Real problem | **7**: mandates are real; Pimpri-Chinchwad fake PCCs; no harm statistic for stale verification | 8: Khedkar, fake SC certs | 8 |
| India evidence | **7**: primary Delhi FAQ; Nigdi supports "check at all", not continuous status | 8 | 8 |
| Uniqueness | **7**: no Indian continuous status; proven abroad (NSW, FBI); no organiser overlap except the status pattern | 4: same family as the organisers' income-certificate demo; DigiLocker hosts caste certificates (UNVERIFIED) | 4 |
| Sethu fit | **7**: suspend/reinstate/revoke and re-verify native; no push; public status list; rogue-issuer demo needs a workaround | 8 | 8 |
| Selective disclosure | **6**: real derived boolean vs today's printed case details; but suspended-vs-revoked leaks via checks; name+photo must show | 6: category must be shown | 7 |
| Demo strength | **8**: charge → red at the school; discharge → green; conviction → revoked; v2 cutoff | 7 | 7 |
| Buildable by Sat 1 PM | **8**: 2 schemas, 2 issuers; approval latency risk | 8 | 8 |
| Honest limits | **4** as proposed / **7** with C1-C4 | 6 | 6 |
| **Total /80** | **54** (57 with fixes) | **55** | **56** |

\*Caste was **not re-validated** in this pass; scored from RESEARCH.md / Quota Pass work.

---

## 8. Kill-criteria check (SafeStaff)
| # | Criterion | Holds? |
|---|---|---|
| 1 | Existing system already solves it | **No** in India (none found); yes abroad (NSW, FBI), which supports the concept |
| 2 | ≥ 3 attacks can't be shown failing | **No**: 1, 2, 4, 5 spec-backed; 3 partly (issuance refusal proven); 6 human; 7 app |
| 3 | Core step needs a missing Sethu feature | **No**: push notification missing, but re-verify polling works (spec) |
| 4 | No credible "why not existing" | **No**: medium-strong with the Delhi FAQ quote |
| 5 | Unresolvable legal/ethical problem | **Partly**: FIR trigger, parent verifier and record_summary are fixable (C1-C3); the public status list is a Sethu limit, mitigated not solved |

---

## 9. Tests for tonight (priority; ⚠ = lifetime quota)
Prerequisites for T1: an approved schema + approved issuer (⚠ 1 schema, 1 issuer DID, 2 DIDs). Check `GET /v1/account` quotas first (no quota).

| # | Test | Decides | Quota |
|---|---|---|---|
| **T1** ⚠ | Issue a test credential → present (nonce N, audience "School-A") → verify (valid) → **store the presentation string** → **suspend** → **verify the stored presentation again** → expect `suspension_status` false → reinstate → verify again → valid. Time each write | The core mechanic (Q6) | 1 credential + status writes |
| T2 | Decode T1's credential: is the status list ID + index visible? `GET /status/{list_id}` with no auth → public? | Ex-employer surveillance risk (Q9) | none |
| T3 | Verify T1's stored presentation with audience "School-B" → `holder_binding` false | Replay | none |
| T4 | Re-verify T1's presentation after ≥ 1 h → still valid? | Freshness (b) | none |
| T5 | Flip one char in a disclosure → which check fails | Tamper attack | none |
| T6 | Revoke T1 → verify → `revocation_status` false; reinstate → expect 409 | Conviction path | status writes |
| T7 | Verify a `did:key`-signed VC (needs a tiny signing script, so do it only if time allows) → `issuer_approved` false? | Rogue issuer at verify time | none |
| T8 ⚠ | Register schema v2 → approval → issue v2; app rejects v1 by `schema_id` | Schema v2 cutoff | 1 schema, 1 credential |
| T9 | Re-verify 20 stored presentations in a loop; watch for 429 | Nightly re-check feasibility | none |

**Message to the organisers (send tonight):**
> Hi, team [name] here. We're considering a **police-clearance credential for school staff and school-van drivers**: a simulated state police unit issues "cleared for child-facing work"; the school re-verifies it; status changes (suspend pending a chargesheet, reinstate, revoke on conviction) flow through Sethu's status list. All data will be synthetic and the police issuer clearly labelled as simulated; no real FIRs or names. Two questions: (1) Is this topic acceptable, given it touches criminal-record and child-safety data? (2) Has another team already claimed it? Also: roughly how long do schema and issuer approvals take tonight? Thanks!

---

## 10. Sources
- Sethu: [openapi.yaml](https://api.13-126-76-180.sslip.io/openapi.yaml) (verify description and checks, suspend/revoke without body, public `/status/{list_id}`, issuer approval, schema registration)
- Delhi Police: [PCC FAQ (primary; Q21, Q25, Q28, Q29)](https://pcccvr.delhipolice.gov.in/ClientApp/documents/FAQ_PCC.pdf) · [PCC for school (refused fetch)](https://pcc.delhipolice.gov.in/pcc_for_school/) · [72k school staff verified](https://www.millenniumpost.in/delhi/since-2017-72k-applications-of-school-staff-verified-338221) · [Tribune 2017](https://www.tribuneindia.com/news/archive/nation/delhi-govt-directs-schools-to-verify-staff-members-465891)
- POCSO / MoE: [Business Standard](https://www.business-standard.com/article/pti-stories/centre-notifies-new-pocso-rules-making-law-for-sexual-offences-against-children-more-stringent-120031300398_1.html) · [POCSO comparison table](https://fighttrafficking.org/wp-content/uploads/2020/06/POCSO-Rules-Comparison-table_FINAL.pdf) · [DoSEL guidelines](https://dsel.education.gov.in/sites/default/files/update/guidelines_sss.pdf) · [AIR 2024](https://www.newsonair.gov.in/education-ministry-directs-all-states-uts-to-implement-guidelines-on-school-safety)
- Maharashtra: [The Week](https://www.theweek.in/wire-updates/national/2025/05/14/bom5-mh-schools-guidelines.html) · [Careers360](https://news.careers360.com/maharashtra-school-safety-guidelines-attendance-thrice-cctv-good-bad-touch-training-staff-verification-badlapur-sexual-abuse-case)
- Cases: [Bridge Chronicle: 41 fake PCCs](https://www.thebridgechronicle.com/news/pimpri-chinchwad-ats-busts-fake-police-verification-certificate-racket-two-agents-booked) · [Punekarnews: 31](https://www.punekarnews.in/over-30-fake-police-clearance-certificates-found-at-tata-communications-in-pimpri-chinchwad/) · [Business Standard: Nigdi](https://www.business-standard.com/india-news/teacher-7-others-held-for-sexual-harassment-of-12-year-old-girl-in-pune-124082400343_1.html) · [India TV: Nigdi](https://www.indiatvnews.com/maharashtra/pune-school-principal-pt-teacher-seven-arrested-student-sexual-harassment-case-pocso-act-investigation-police-repeat-offender-nigdi-police-station-2024-08-24-948473)
- NDSO: [PIB 2018](https://pib.gov.in/PressReleasePage.aspx?PRID=1546835) · [MHA Rajya Sabha reply](https://www.mha.gov.in/MHA1/Par2017/pdfs/par2019-pdfs/rs-02012019/2314.pdf)
- NCRB: [India Today NE: 96.6%](https://www.indiatodayne.in/national/story/close-acquaintances-behind-966-per-cent-of-child-sexual-abuse-cases-ncrb-1388512-2026-05-07)
- Abroad: [NSW WWCC employer role](https://ocg.nsw.gov.au/working-children-check/organisation/role-employer) · [UK DBS Update Service employer guide](https://www.gov.uk/government/publications/dbs-update-service-employer-guide/dbs-update-service-employer-guide) · [FBI Rap Back PIA](https://www.fbi.gov/file-repository/pia-ngi-rap-back-service.pdf) · [Maryland Rap Back](https://dpscs.maryland.gov/publicservs/rap_back.shtml)
- Legal: [LiveLaw: Avtar Singh guidelines](https://www.livelaw.in/suppression-information-employeecandidates-sc-issues-guidelines) · [SC order citing para 38.4](https://api.sci.gov.in/jonew/bosir/orderpdf/2829270.pdf) · [Bar & Bench: DPDP employment](https://www.barandbench.com/view-point/navigating-legitimate-use-exemption-employee-data-digital-personal-data-protection-act-2023) · [Mondaq: DPDP employee consent](https://www.mondaq.com/india/data-protection/1755320/is-consent-required-to-process-employees-personal-data-under-the-dpdp-act)
- Drivers: [MV Aggregator Guidelines 2025](https://morth.gov.in/sites/default/files/circulars_document/MV-Aggregators-Guidelines-2025%20-%20English%20and%20Hindi.pdf)
- Not found / not reachable: POCSO Rules gazette text; NCPCR 2021 manual; renewal intervals; other states' PCC status APIs; Delhi constable fake-PCC case; any statistic on stale-verification harm; any VC police-clearance pilot.
