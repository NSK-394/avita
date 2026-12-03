# VALIDATION: Insurance fraud (all lines) vs. sports age fraud

Validated 3 Dec 2026. Read-only: spec via GET only; no API key; nothing created. Labels: **VERIFIED** (URL) · **UNVERIFIED** · **ASSUMPTION**. Spec = [openapi.yaml](https://api.13-126-76-180.sslip.io/openapi.yaml) v0.1.0.

**Baseline correction:** sports age fraud's *validated* score was **58/80** (VALIDATION-SPORTS.md), not 63; 63 was the pre-validation estimate. Below, sports and aircraft are **re-scored on this brief's 8 criteria** so all ideas use the same scale.

---

## 1. Verdict
**Overall recommendation: SPORTS AGE FRAUD.** Insurance loses, narrowly on points (best insurance 55 vs. sports 56) and clearly on the two things judges weigh most: a credible "why not the existing system?" and a real selective-disclosure story.

| Candidate | Score /80 | Decision | One-line reason |
|---|---|---|---|
| e. Policy-validity credential (insurer → policyholder → hospital/garage/school/bank) | 55 | **GO WITH CONDITIONS** (only as fallback) | Best Sethu fit of any idea (lapse = suspend, revival = reinstate, cancellation = revoke), but Vahan already answers "is this vehicle insured?" and no non-motor fake-policy case was found |
| a. Death-certificate credential for life claims (your idea) | 50 | **NO-GO** | Registrar can't pre-sign `death_before_policy_issue` (doesn't know the policy date); insurer legitimately needs cause of death; main Sambhal fraud was insuring the dying + insider-issued certificates |
| c. Motor accident / vehicle credential | 44 | **NO-GO** | Vahan + IIB + e-challan exist; staged-accident fraud starts at the FIR, which a credential faithfully signs |
| b. Hospital bill / discharge credential | 43 | **NO-GO** | Issuer (hospital) is the main fraudster; insurer must see the diagnosis; NHCX exists |
| d. Land + crop sowing credential | 43 | **NO-GO** | AgriStack Digital Crop Survey covers 28.5 crore plots; one insurer per cluster; insider fraud |

**Top 3 reasons insurance loses**
1. **The verifier needs the data.** Insurers must see the diagnosis (health), cause and date of death (life), and accident details (motor) to adjudicate. Selective disclosure scores ≤ 3 for every claims-side idea. Only the *policy-validity* idea has real hidden fields, because there the verifier is not the insurer.
2. **The fraud is mostly issuer-side or insider-side.** Hospitals (PMJAY: 1,114 de-empanelled), panchayat officials issuing fake death certificates (Sambhal), compromised CRS logins (Caravan), FIR collusion (Madras HC: 467 cases). Sethu's checks prove *who signed*, not that the signer told the truth.
3. **Government rails already exist for every line.** CRS QR verification (life), NHCX (health), Vahan/IIB/e-challan (motor), AgriStack + NCIP (crop), e-Insurance Accounts and the coming Bima Sugam (policies). The honest one-sentence gaps are weak (§3).

---

## 2. Fraud landscape (India)
| Line | Fraud type | Documented Indian case | Label / source |
|---|---|---|---|
| **Life** | Insuring terminally ill / already-dead people; fake or date-tampered death certificates | Sambhal (UP) syndicate from Jan 2025: "29 death certificates… completely fake", others with tampered dates; ~50 insurers hit; estimates ₹30 cr – ₹100+ cr | VERIFIED ([ThePrint](https://theprint.in/india/how-gang-busted-by-sambhal-cops-duped-terminally-ill-kin-of-recently-deceased-to-tune-of-rs-30-cr/2480346), [Outlook Money](https://www.outlookmoney.com/insurance/sambhal-insurance-scam-nationwide-racket-50-insurers-defrauded)); totals conflict |
| Life | Fake death certificates of living persons for PMJJBY claims | Bhopal/Gwalior EOW case | VERIFIED ([FPJ](https://www.freepressjournal.in/bhopal/eow-busts-massive-insurance-scam-using-fake-death-certificates-in-bhopal)); date unclear |
| Life | Faked own death / murder for payout | Latur: man killed another to fake own death for ₹1 cr | VERIFIED ([Deccan Herald](https://www.deccanherald.com/india/maharashtra/debt-ridden-latur-resident-murders-drunk-man-to-fake-his-own-death-for-rs-1-cr-insurance-arrested-3831807)) |
| Life (registry) | CRS logins compromised; fake entries whose QR resolves to "real" records | Caravan investigation | VERIFIED ([Caravan](https://caravanmagazine.in/technology/india-birth-and-death-registrations-compromised-fake-entries-corrupt-official-database-for-200)); date not confirmed |
| **Health** | Hospital-side fake/inflated claims (PMJAY) | 1,114 hospitals de-empanelled, 549 suspended (Feb 2025) | VERIFIED ([Medical Dialogues](https://medicaldialogues.in/news/health/hospital-diagnostics/rs-5624-crore-fake-claims-under-ab-pmjay-1114-hospitals-de-empanelled-549-suspended-143221)) |
| Health | Fraud, waste and abuse estimate | Up to ₹10,000 cr / yr | VERIFIED ([BCG 2025](https://www.bcg.com/publications/2025/india-rebuilding-trust-combating-fraud-waste-and-abuse-in-indias-health-insurance-ecosystem)), an estimate |
| Health | Same bill claimed from two insurers | Insurers call it fraud; **no documented case found** | VERIFIED as a rule only ([Bajaj Finserv](https://www.bajajfinservmarkets.in/insurance/health-insurance/how-to-claim-multiple-health-insurance-policies.html)); case: not found |
| **Motor** | Fake policies sold by agents / call centres | Udupi school buses (2025); Hyderabad Jeedimetla, 9 held (Mar 2026); Delhi fake call centre | VERIFIED ([Deccan Herald](https://www.deccanherald.com/india/karnataka/mangaluru/school-bus-insurance-racket-unearthed-two-arrested-in-udupi-3754439), [Telangana Today](https://telanganatoday.com/gang-arrested-for-selling-fake-vehicle-insurance-policy-in-hyderabad), [Insurance Business](https://insurancebusinessmag.com/asia/news/auto-motor/delhi-police-crack-down-on-fake-call-centre-peddling-phony-car-insurance-510018.aspx)) |
| Motor | Fabricated accident claims (MACT), planted vehicles | Madras HC: FIRs in 467 cases, > ₹105 cr, SIT (Sep 2025); SC flagged "wide racket" (Feb 2026) | VERIFIED ([Verdictum](https://www.verdictum.in/app-lite/court-updates/high-courts/madras-high-court/cholamandalam-ms-general-insurance-company-ltd-v-director-general-of-police-1591878?hasShare=1), [LiveLaw](https://www.livelaw.in/top-stories/supreme-court-takes-note-of-fake-mact-claims-with-insured-vehicles-planted-in-accidents-522705)); SC state-SIT order: UNVERIFIED (summary only) |
| Motor | Fake repair claims with insurer staff/surveyors | ~₹30 cr, Delhi | VERIFIED ([ThePrint](https://theprint.in/india/key-accused-held-in-rs-30-crore-insurance-scam-involving-fake-car-repair-claims/2596634)) |
| **Crop** | Fake tenant certs, non-existent plots, ponds insured | Hisar, Rajasthan (30k forged forms, allegation), Jhansi, Mahoba | VERIFIED (see RESEARCH.md P5) |
| **Travel** | Fake "dummy" policies for visas; forged claim documents | **No documented Indian case found**; insurer advisories only | UNVERIFIED ([Reliance General](https://www.reliancegeneral.co.in/Insurance/Knowledge-Center/Insurance-Reads/how-to-avoid-travel-insurance-scams.aspx)) |
| **Property/fire** | Staged fires, forged supplier bills | SC ordered SIT: kerosene at fire seat, 18 days after cover raised (2026); Mumbai trader convicted by CBI court; Kerala supermarket arson (2024) | VERIFIED ([Clyde & Co](https://www.clydeco.com/en/insights/2026/07/indian-supreme-court-orders-sit-probe-in-fraudulen), [Outlook Money](https://www.outlookmoney.com/insurance/mumbai-trader-gets-four-years-in-jail-for-faking-fire-to-claim-insurance), [Onmanorama](https://www.onmanorama.com/news/kerala/2024/03/16/man-sets-fire-own-shop-for-insurance-money-arrested.html)) |
| Cross-line | IRDAI Fraud Monitoring Framework Guidelines 2025: issued 9 Oct 2025, effective 1 Apr 2026; mandatory IIB fraud-tech participation, caution repository | VERIFIED (secondary: [JSA](https://www.jsalaw.com/wp-content/uploads/2025/10/JSA-Prism-Insurance-October-2025-Fraud-Monitoring-Framework.Final_.pdf), [Angel One](https://www.angelone.in/news/market-updates/irdai-issues-fraud-monitoring-guidelines-effective-from-april-2026-for-insurers-and-partners)); IRDAI text not opened |
| Cross-line | Gen Re 2025 India surveys: IIB Caution Repository "underutilized" | VERIFIED ([Gen Re life](https://www.genre.com/content/dam/generalreinsuranceprogram/documents/india-life-fraud-survey-summary-2025-en.pdf), [non-life](https://www.genre.com/content/dam/generalreinsuranceprogram/documents/india-nonlife-fraud-survey-summary-2025-en.pdf)); figures not extracted |

⚠ Don't stretch: Sambhal's core fraud was **policy-time** (insuring the dying, forged KYC). Fake death certificates were a subset. Fire cases are **arson** (a physical event), not document forgery.

---

## 3. Existing solutions and the one-sentence gap
| Fraud | What exists | "Why not existing?" | Credible? |
|---|---|---|---|
| Fake / tampered death certificate | CRS certificates carry a QR verifiable at crsorgi.gov.in (VERIFIED: MHA circular via [gconnect](https://www.gconnect.in/orders-in-brief/cbse-orders-in-brief/cbse.html)); IIB repository | "CRS QR proves a record exists, but compromised logins create real-looking records, and a Sethu credential from the same registry would sign them too." | **No.** The gap is insider entry, which we don't fix |
| Insuring the dying (Sambhal) | Underwriting, IIB, new FMF 2025 | Credentials don't detect a terminal illness the proposer hides | **No** |
| Hospital fake/inflated claims | NHCX (live, adoption "minimal", [Whalesbook](https://www.whalesbook.com/news/English/insurance/Indias-NHCX-Health-Insurance-Overhaul-Stalls-With-Slow-Adoption/69f9b511d87e3288bea940bc)); PMJAY anti-fraud unit; IIB | "NHCX moves claims, but the hospital is still the author." | **No**: we'd make the fraudster the issuer |
| Duplicate claim, two health insurers | Disclosure duty; insurer checks | "No shared claimed-status across insurers." | Weak; no documented case found |
| Fake motor policy | Vahan holds insurance status; IIB-Vahan integration; e-detection auto-challans for uninsured vehicles ([NIC](https://informatics.nic.in/files/websites/april-2026/edetection.php)) | "Vahan already shows insurer and dates by registration number." | **No** for motor |
| Staged accident / MACT | Police SITs, courts, IIB | Root is the FIR | **No** |
| Crop | AgriStack Farmer ID (8.48 cr) + Digital Crop Survey (28.5 cr plots, Kharif 2025) ([ThePrint](https://theprint.in/india/govt-using-tech-in-big-way-in-farm-sector-8-48-cr-farmers-given-digital-ids-so-far-chouhan/2847965)); NCIP | Government is digitising the exact data | **No** |
| Fake non-motor policy (travel, fire for bank loans, health for employers) | e-Insurance Accounts (policies electronic since Apr 2024: UNVERIFIED legal basis, [ETV Bharat](https://etvbharat.com/en/!business/e-insurance-is-mandatory-for-all-policy-holders-from-april-1-enn24033004447)); Bima Sugam (phased; Sep 2026 target, go-live UNVERIFIED, [Angel One](https://www.angelone.in/news/personal-finance/bima-sugam-rollout-to-begin-with-motor-insurance-as-platform-adopts-phased-launch)); insurer portals | "Outside motor there is no insurer-agnostic check a school, bank or hospital can run without seeing the whole policy, and none shows live lapse/cancellation." | **Medium**, but **no non-motor fake-policy case found** |
| Fire / arson | Forensics, surveyors | Physical event | **Unanswerable** for credentials |
| Blockchain pilots | 15 life insurers + IBM consortium (2018); Bajaj Insurechain; Bajaj Finance × Spydra | Not active VCs as far as found | VERIFIED existence ([Business Standard 2018](https://www.business-standard.com/article/finance/insurance-blockchain-to-ease-consumers-burden-118033100018_1.html), [Tribune](https://www.tribuneindia.com/news/business/bajaj-finance-and-spydra-transform-loan-insurance-reconciliation-with-blockchain-automation)) |

---

## 4. Triangle map: top 5
### Spec facts used (all PROVEN BY SPEC)
- Checks: `format, signature, issuer_did_active, issuer_approved, schema_match, validity_period, revocation_status, suspension_status, holder_binding`.
- `disclosable` = top-level claims only; no predicates, so the issuer pre-signs booleans.
- One credential per presentation; `valid_until` is always visible.
- Status writes: issuing team only.
- **Cross-team:** issuing to another team's DID stores the credential for that team too, and `POST /v1/credentials/import` exists. So issuer team ≠ holder team works. What fails cross-team is **moving a credential to a new holder** and **writing status as a verifier**.
- **Correction to the brief:** "no holder-wide credential listing" is wrong within a team: `GET /v1/credentials?role=held&did=` exists (team-scoped).

| | Issuer | Holder | Verifier | Shown (incl. pre-signed booleans) | Hidden | SD verdict |
|---|---|---|---|---|---|---|
| **a. Death cert** | Registrar (CRS) | Nominee DID (subject = nominee; claims describe the deceased, a semantic mismatch) | Life insurer | `date_of_death`, `medically_certified: true`, `registered_within_21_days: true`, `deceased_ref_hash` | Address, parents' names, informant details | **3/10.** Insurer needs date *and* cause (suicide/accident clauses: ASSUMPTION). `death_before_policy_issue` **cannot be pre-signed**: registrar doesn't know the policy date |
| **b. Hospital bill** | Hospital | Patient | Insurer/TPA | `admitted_from/to`, `final_bill`, `covered_procedure: true` | Doctor notes | **2/10.** Insurer must see diagnosis/ICD to adjudicate |
| **c. Motor** | RTO (DL/RC) + police (accident report) | Owner/driver | Insurer | `dl_valid_for_class_on_date: true`, `rc_active: true` | Address, unrelated challans | **3/10.** Insurer needs accident facts |
| **d. Crop** | Revenue dept / Digital Crop Survey | Farmer | Insurer/bank | `cultivable: true`, `crop: wheat`, `area ≥ 1 ha`, `season` | Owner (for tenants), other holdings | **4/10** |
| **e. Policy validity** | **Insurer** (trusted; not the claimant) | Policyholder | Hospital cashless desk, garage, school/fleet buyer, bank (fire cover on hypothecated stock), embassy | `insurer`, `line: motor\|health\|fire\|travel`, `covers_third_party: true`, `covers_inpatient_cashless: true`, `asset_ref_hash`, `validUntil` (policy end) | **Premium, exact sum insured, PED/health declarations, nominee, other insured members, phone/address, agent** | **6/10.** Real hidden fields because the verifier isn't the insurer |

### Endpoint mapping (same skeleton for all)
| Step | Endpoint |
|---|---|
| Issuer and holder DIDs | `POST /v1/dids` (Organization / Human) |
| Schema | `POST /v1/schemas` (disclosable top-level), then operator approval |
| Issuer approval | `POST /v1/issuers`, then operator approval |
| Issue | `POST /v1/credentials` with `valid_until` |
| Holder presents | `POST /v1/presentations` (disclose, nonce, audience) |
| Verifier checks | public `POST /v1/verify` |
| Lapse / revival / cancellation | `/suspend`, `/reinstate`, `/revoke` |
| Optional "claim token" for duplicates | Asset API (create, transfer with `expected_owner_did`) |

### Attacks × candidates (P = PROVEN BY SPEC, A = ASSUMPTION)
| Attack | a. Death | b. Bill | c. Motor | d. Crop | e. Policy |
|---|---|---|---|---|---|
| Forged document (fake issuer naming real org) | `signature`+`issuer_approved` **P** | P | P | P | P: **fake policy fails** |
| Edited field (date, amount) | digest/`signature` fails: check exists **P**, which one fires **A** | same | same | same | same |
| Unapproved issuer | `issuer_approved` **P** + app allowlist **A**. But Sambhal fakes came from *approved* panchayats | P (but issuer = fraudster) | P | P | P (IRDAI-licensed insurer list) |
| Revoked / cancelled | `revocation_status` **P** | P | P | P | P: cancellation (e.g. cheque bounce, ASSUMPTION scenario); lapse = `suspension_status` **P**; revival = reinstate **P** |
| Replay at second insurer | `holder_binding` audience **P**. **Not an attack in life:** multiple life policies legally pay on one death (ASSUMPTION, standard practice) | P | P | P | P (audience = hospital/garage ID) |
| Duplicate claim, same event | **N/A** (life is not indemnity) | Needs cross-insurer claimed-status: issuer-only status + no ledger query. Asset "claim token" transfer **A**; cross-team asset read **unknown** | Same **A** | Asset nullifier **A** (cross-team read unknown) | N/A (validity, not claims) |
| **Shown failing in demo** | 4 (forged, edited, unapproved, revoked) | 4, but meaningless (issuer lies) | 4 | 4 | **5** (+ lapse/revival) |

**Where the cross-team limit blocks the demo:** (b, c, d) duplicate-claim detection, because insurer B can't write or read insurer A's settlement status except via asset reads (unverified cross-team). (a, e) are not blocked.

---

## 5. Judge Q&A: best two candidates
### e. Policy-validity credential
| # | Question | Honest answer | Rating |
|---|---|---|---|
| 1 | What if the issuer (insurer) lies? | Insurers are IRDAI-regulated and liable for policies they issue; the fraud here is *fake* insurers/agents, which `issuer_approved` + IRDAI list stops. | **STRONG** |
| 2 | Why not the existing system (Vahan, insurer portals, e-Insurance Accounts)? | For motor, Vahan already answers; we only add hiding and live suspension. For non-motor we're the only insurer-agnostic check, but no fake non-motor case found. | **WEAK** |
| 3 | Why blockchain? | One tamper-evident status list across ~60 insurers that any verifier can read without an account. A central IIB API could do the same. | **WEAK** |
| 4 | DPDP: a hospital learns your health cover; is that minimal? | It sees only `covers_inpatient_cashless`, not PED declarations or premium. DPDP minimisation fits (UNVERIFIED: no section cited). | **STRONG** |
| 5 | Isn't this "store, issue, verify", which the organisers called run of the mill? | Partly. The value is lapse/revival as suspend/reinstate and hidden health declarations. | **WEAK** |
| 6 | A real policy for vehicle A shown for vehicle B? | `asset_ref_hash` (hash of RC no.) disclosed; verifier hashes the RC in front of them. Low-entropy hash = brute-forceable (but RC no. is not secret). | **WEAK** |
| 7 | Policy cancelled after a cheque bounced but the PDF looks valid? | `revocation_status` fails live. Strongest demo moment; **no documented Indian case found** for this scenario. | **WEAK** (evidence) |
| 8 | Who holds the policyholder's keys? | The platform, in this PoC (spec). | **UNANSWERABLE** on Sethu |
| 9 | Does the hospital need this when TPAs already confirm cover? | TPAs confirm for empanelled hospitals; non-network/small hospitals and garages are the gap (UNVERIFIED). | **WEAK** |
| 10 | Does this stop the big frauds (PMJAY, Sambhal, MACT)? | No. It stops fake/lapsed policies being shown to third parties. | **WEAK** (honest scope) |

**Tally: 2 STRONG, 7 WEAK, 1 UNANSWERABLE**

### a. Death-certificate credential
| # | Question | Honest answer | Rating |
|---|---|---|---|
| 1 | What if the issuer lies (Sambhal panchayat officials)? | Credential signs the lie; we only enable revocation and per-issuer anomaly flags ("30 certificates from one panchayat"). | **WEAK** |
| 2 | Why not CRS's existing QR verification? | CRS QR already verifies; Caravan shows compromised logins create "real" records that our credential would also sign. | **UNANSWERABLE** |
| 3 | Why blockchain? | Shared revocation if a registrar cancels an entry; CRS could expose the same via API. | **WEAK** |
| 4 | DPDP: is a dead person's data even personal data? Nominee's is. | Unclear for the deceased (UNVERIFIED); nominee's data stays off chain. | **WEAK** |
| 5 | Your derived claim `death_before_policy_issue` needs the policy date. Who signs it? | Not the registrar; it doesn't know. The insurer must compute it, so it's not a pre-signed claim. | **UNANSWERABLE** as designed |
| 6 | Insurer needs cause of death for exclusions; what's hidden? | Only family/address details. | **WEAK** |
| 7 | Multiple insurers paid on the same death; is that fraud? | No; life cover isn't indemnity (ASSUMPTION, standard practice). Our "duplicate" attack doesn't apply. | **WEAK** |
| 8 | Main Sambhal fraud was insuring the dying. Does this help? | No. | **WEAK** |
| 9 | Date-tampered genuine certificates? | Edited-field attack fails (digest). | **STRONG** |
| 10 | Who is the holder: the deceased? | The nominee; credential subject = holder DID (spec), so claims about the deceased sit under the nominee's DID. | **WEAK** |

**Tally: 1 STRONG, 7 WEAK, 2 UNANSWERABLE**

---

## 6. Scores (this brief's criteria; 10 = best, incl. "honest limits" = how well limits hold up)
| Criterion | a Death | b Bill | c Motor | d Crop | e Policy | **Sports** | Aircraft |
|---|---|---|---|---|---|---|---|
| Real problem | 9 | 9 | 8 | 8 | 7 | 8 | 8 |
| India evidence | 9 | 9 | 9 | 8 | 7 (motor only) | 8 | 2 |
| Uniqueness | 4 | 3 | 3 | 3 | 4 | 4 | 4 |
| Sethu fit | 6 | 6 | 6 | 5 | **9** | 8 | 5 |
| Selective disclosure | 3 | 2 | 3 | 4 | 6 | **7** | 2 |
| Demo strength | 7 | 5 | 6 | 6 | 7 | 7 | 7 |
| Buildable by Sat 1 PM | 8 | 7 | 6 | 6 | **9** | 8 | 6 |
| Honest limits | 4 | 2 | 3 | 3 | 6 | 6 | 4 |
| **Total /80** | **50** | **43** | **44** | **43** | **55** | **56** | **38** |

Sports on this scale = 56 (58 on the earlier scale; different criteria, same conclusion).

---

## 7. Kill-criteria check
| Criterion | a | b | c | d | e |
|---|---|---|---|---|---|
| 1. Existing system clearly solves it | Partly (CRS QR) | Partly (NHCX) | **Yes** (Vahan/e-challan) | **Yes-ish** (AgriStack DCS) | Motor: **yes** (Vahan); non-motor: no |
| 2. ≥ 3 attacks can't be shown failing | No (4 show) | No, but issuer-lies makes them moot | No | No | No (5 show) |
| 3. Core step needs a missing Sethu feature | **Yes**: derived claim needs data the issuer lacks | Duplicate claims need cross-insurer status | Same | Nullifier needs cross-team asset read | No |
| 4. No credible "why not existing" | **Yes** | **Yes** | **Yes** | **Yes** | Medium (non-motor only, no case found) |
| **Decision** | **NO-GO** | **NO-GO** | **NO-GO** | **NO-GO** | **GO WITH CONDITIONS** |

**Conditions for e (all must hold, or drop it):**
1. Find **one documented Indian case of a fake or lapsed non-motor policy** shown to a third party (bank, school, employer, embassy). Without one, it's motor-only and Vahan kills it.
2. Pick one verifier and say why it lacks a lookup today.
3. Lead with lapse → suspend → pay → reinstate, and hidden health declarations; not with "verify a policy".

**Overall: SPORTS.** It ties e on points but wins on selective disclosure (DOB of minors hidden, a derived eligibility answer) and has a credible gap (non-federation tournaments) backed by a government draft code. Keep e as the fallback if NCAAFS turns out to be live (sports condition C1).

---

## 8. Five-minute tests (priority; ⚠ = lifetime quota)
| # | Test | Decides | Quota |
|---|---|---|---|
| T1 | `GET /v1/account`: quotas | Plan fits (both ideas need ~3 DIDs, 1-2 issuers, 1-2 schemas) | none |
| T2 | Ask organisers: schema + issuer approval turnaround | Critical path | none |
| T3 | `GET /v1/schemas/approved`: any insurance or sports schema from other teams? | Overlap / reuse | none |
| T4 | `POST /v1/verify {"credential":"x"}` | Report parsing | none (public) |
| T5 ⚠ | Issue one credential `valid_until = now+3 min`; decode; verify before/after | Expiry demo; `validUntil` visibility | 1 credential |
| T6 ⚠ | Suspend → verify → reinstate → verify → revoke → verify; time writes | Lapse/revival (e) or inquiry (sports) | status writes only |
| T7 | Tamper one disclosure → which check fails | Edited-field attack | none |
| T8 | Verify with wrong `audience` | Replay attack | none |
| T9 | With a friendly team: issue to their DID, confirm it appears in their `role=held` list | Cross-team issuance (insurer team ≠ holder team) | 1 credential (theirs to accept) |
| T10 | `GET /v1/assets/{id}` on another team's asset | Only matters for b/c/d duplicate-claim tokens | none |

---

## 9. Sources
- Sethu: [openapi.yaml](https://api.13-126-76-180.sslip.io/openapi.yaml)
- Life: [ThePrint: Sambhal](https://theprint.in/india/how-gang-busted-by-sambhal-cops-duped-terminally-ill-kin-of-recently-deceased-to-tune-of-rs-30-cr/2480346) · [Outlook Money: 50 insurers](https://www.outlookmoney.com/insurance/sambhal-insurance-scam-nationwide-racket-50-insurers-defrauded) · [FPJ: Bhopal EOW](https://www.freepressjournal.in/bhopal/eow-busts-massive-insurance-scam-using-fake-death-certificates-in-bhopal) · [Deccan Herald: Latur](https://www.deccanherald.com/india/maharashtra/debt-ridden-latur-resident-murders-drunk-man-to-fake-his-own-death-for-rs-1-cr-insurance-arrested-3831807) · [Caravan: CRS compromise](https://caravanmagazine.in/technology/india-birth-and-death-registrations-compromised-fake-entries-corrupt-official-database-for-200) · [CRS QR via MHA circular](https://www.gconnect.in/orders-in-brief/cbse-orders-in-brief/cbse.html)
- Health: [Medical Dialogues: PMJAY](https://medicaldialogues.in/news/health/hospital-diagnostics/rs-5624-crore-fake-claims-under-ab-pmjay-1114-hospitals-de-empanelled-549-suspended-143221) · [BCG 2025](https://www.bcg.com/publications/2025/india-rebuilding-trust-combating-fraud-waste-and-abuse-in-indias-health-insurance-ecosystem) · [NHCX adoption](https://www.whalesbook.com/news/English/insurance/Indias-NHCX-Health-Insurance-Overhaul-Stalls-With-Slow-Adoption/69f9b511d87e3288bea940bc) · [NHCX 33 insurers](https://www.digitalhealthnews.com/33-major-health-insurance-companies-boarded-nha-s-nhcx-platform) · [Bajaj Finserv: multiple policies](https://www.bajajfinservmarkets.in/insurance/health-insurance/how-to-claim-multiple-health-insurance-policies.html)
- Motor: [Udupi](https://www.deccanherald.com/india/karnataka/mangaluru/school-bus-insurance-racket-unearthed-two-arrested-in-udupi-3754439) · [Hyderabad](https://telanganatoday.com/gang-arrested-for-selling-fake-vehicle-insurance-policy-in-hyderabad) · [Delhi call centre](https://insurancebusinessmag.com/asia/news/auto-motor/delhi-police-crack-down-on-fake-call-centre-peddling-phony-car-insurance-510018.aspx) · [Madras HC 467 cases](https://www.verdictum.in/app-lite/court-updates/high-courts/madras-high-court/cholamandalam-ms-general-insurance-company-ltd-v-director-general-of-police-1591878?hasShare=1) · [SC fake MACT](https://www.livelaw.in/top-stories/supreme-court-takes-note-of-fake-mact-claims-with-insured-vehicles-planted-in-accidents-522705) · [₹30 cr repair claims](https://theprint.in/india/key-accused-held-in-rs-30-crore-insurance-scam-involving-fake-car-repair-claims/2596634) · [NIC e-detection](https://informatics.nic.in/files/websites/april-2026/edetection.php) · [ANPR + IIB + Vahan](https://www.jurishour.in/supreme-court/anpr-based-e-challans-uninsured-vehicles/)
- Crop: [ThePrint: AgriStack](https://theprint.in/india/govt-using-tech-in-big-way-in-farm-sector-8-48-cr-farmers-given-digital-ids-so-far-chouhan/2847965) · [Lok Sabha NCIP](https://eparlib.sansad.in/bitstream/123456789/3021838/1/AU1669_ebhZWg.pdf) · RESEARCH.md P5
- Fire: [Clyde & Co: SC SIT](https://www.clydeco.com/en/insights/2026/07/indian-supreme-court-orders-sit-probe-in-fraudulen) · [Outlook Money: Mumbai](https://www.outlookmoney.com/insurance/mumbai-trader-gets-four-years-in-jail-for-faking-fire-to-claim-insurance) · [Onmanorama: Kerala](https://www.onmanorama.com/news/kerala/2024/03/16/man-sets-fire-own-shop-for-insurance-money-arrested.html)
- Travel: [Reliance General advisory](https://www.reliancegeneral.co.in/Insurance/Knowledge-Center/Insurance-Reads/how-to-avoid-travel-insurance-scams.aspx)
- Regulation/industry: [JSA: FMF 2025](https://www.jsalaw.com/wp-content/uploads/2025/10/JSA-Prism-Insurance-October-2025-Fraud-Monitoring-Framework.Final_.pdf) · [Angel One: FMF dates](https://www.angelone.in/news/market-updates/irdai-issues-fraud-monitoring-guidelines-effective-from-april-2026-for-insurers-and-partners) · [Gen Re life 2025](https://www.genre.com/content/dam/generalreinsuranceprogram/documents/india-life-fraud-survey-summary-2025-en.pdf) · [Gen Re non-life 2025](https://www.genre.com/content/dam/generalreinsuranceprogram/documents/india-nonlife-fraud-survey-summary-2025-en.pdf) · [e-Insurance Apr 2024](https://etvbharat.com/en/!business/e-insurance-is-mandatory-for-all-policy-holders-from-april-1-enn24033004447) · [Bima Sugam phases](https://www.angelone.in/news/personal-finance/bima-sugam-rollout-to-begin-with-motor-insurance-as-platform-adopts-phased-launch) · [2018 life-insurer blockchain](https://www.business-standard.com/article/finance/insurance-blockchain-to-ease-consumers-burden-118033100018_1.html) · [Bajaj × Spydra](https://www.tribuneindia.com/news/business/bajaj-finance-and-spydra-transform-loan-insurance-reconciliation-with-blockchain-automation)
- Not found / not opened: IRDAI FMF original text; crsorgi.gov.in verification page; any documented non-motor fake-policy case; any Indian travel-insurance fraud case; India-specific duplicate health-claim case.
