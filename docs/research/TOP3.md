# TOP 3: Phase 6

Shared selective-disclosure (SD) engine for all three (SETU is assumed to have no native SD):
- Issuer signs a **set of salted per-field digests** (SD-JWT style, [RFC 9901](https://rfc-editor.org/rfc/rfc9901)) plus **issuer-computed predicate claims** (`age_gte_18: true`, `income_lt_8L: true`).
- Holder reveals chosen `(salt, value)` pairs + signs the presentation with their key over the verifier's **nonce + audience** (key binding).
- SETU holds only: DIDs, schema hash, `hash(credential)` anchor, status. **Never a hash of low-entropy PII** (brute-forceable).

---

## #1 Rx-Once: single-use prescriptions for habit-forming drugs
**Problem.** Codeine syrup and H1 drugs are diverted through pharmacies and e-pharmacies ([Punjab: 71 firms raided, 15 licences cancelled](https://theprint.in/india/ncb-flags-second-wave-of-pharmaceutical-opioids-in-punjab/3096841/); [Hyderabad NDPS case: sold without prescription](https://medicaldialogues.in/amp/news/industry/pharma/illegal-diversion-of-codeine-cough-syrups-busted-in-hyderabad-3-arrested-147186); [e-pharmacy apps dispense without checks](https://www.outlookindia.com/national/easy-pills-fast-delivery-the-grey-market-of-online-medicines)). A paper prescription can be reused at N pharmacies, edited, or written by a fake doctor ([fake MBBS racket](https://medicaldialogues.in/news/health/doctors/fake-mbbs-degree-racket-police-arrest-alleged-mastermind-from-bhopal-171005)). It also shows the pharmacist your diagnosis.

| | Today | With SETU |
|---|---|---|
| What pharmacist sees | Whole paper Rx: name, diagnosis, everything | Drug, strength, qty, valid-till, `prescriber_active`, `age_gte_18`. **No diagnosis, no name** |
| Is the doctor real? | Trust the letterhead | Issuer DID must hold an active `PractitionerLicence` from an accredited council DID (app-validated) |
| Used elsewhere already? | Unknowable | Shared status on SETU: `active → consumed`. Any pharmacy sees it, nobody sees who the patient is |
| Edited quantity? | Undetectable | Digest mismatch → rejected |
| Pharmacy sells H1 with **no** Rx | Paper register, checked rarely | Drug inspector compares H1 stock bought (wholesale invoices) vs. `dispensed` records signed by that pharmacy's DID → mismatch flagged |

**Legal hook.** Drugs Rules Rule 65(11): no dispensing more than once unless the prescriber specifies repeats; the seller must endorse the Rx ([search summary, verify gazette](https://future.indiankanoon.org/doc/147665881/)). Rx-Once is the digital form of a duty pharmacists already have. H1 records kept 3 yrs ([NTEP](https://ntep.in/node/938)). ABDM pharmacy-side e-Rx use is "extremely low" ([HMPI, Jul 2026](https://hmpi.org/2026/07/09/from-infrastructure-to-impact-operationalizing-indias-ayushman-bharat-digital-mission/)).

**Actors.** Issuer = registered doctor (accredited by State Medical Council DID). Holder = patient. Verifier = pharmacy / e-pharmacy. Auditor = drug inspector.
**Credential state = repeat counter**, not a boolean: `repeats_left: 2 → 1 → 0`. Nullifier = hash of a 256-bit random `rx_secret` inside the credential, **never** a hash of the Rx number/ABHA ID.
**SD moment.** Pharmacy requests `diagnosis` too; patient's wallet shows it unticked; pharmacy still gets a green "valid, prescriber active, adult, 1 repeat left" without it.

**3 attacks that must FAIL live:**
1. Same Rx at a second pharmacy after the last repeat → `CONSUMED`.
2. Qty edited 10 → 100 in the QR payload → `TAMPERED_DISCLOSURE`.
3. Screenshot of a patient's presentation QR replayed by someone else → `REPLAY` (nonce + holder key binding).
Then the closer: **inspector view**: Pharmacy X bought 500 bottles, chain shows 40 dispensed → `STOCK_MISMATCH`. Answers "what about pharmacies that never ask for an Rx?"
Secondary only (organizer pattern): self-made "doctor" DID → `UNTRUSTED_ISSUER`; doctor suspended 14:00 → Rx issued 14:05 rejected, 13:00 Rx still valid.
Stretch: same doctor issues a **sick-leave cert without diagnosis** (old idea #6) to show schema reuse.

**MVP flow (8 steps):**
1. Create DIDs: doctor, patient, pharmacy (+ council if quota allows; else council = app trust list).
2. Register schemas: `Prescription v1`, `PractitionerLicence v1` (v2 later: `partial_dispense_qty`).
3. Council issues licence to doctor; app adds doctor to trusted-issuer registry.
4. Doctor issues Rx → app builds salted digests, signs, anchors `hash(VC)`, status `active`.
5. Patient wallet gets notification and views the Rx.
6. Pharmacy creates a request (fields + nonce) and shows it as a QR.
7. Patient picks disclosures, signs presentation → pharmacy verifies (sig, issuer chain, status, expiry, nonce, holder key).
8. Pharmacy dispenses → signed dispense record → status `repeats_left−1` / `consumed` on SETU → attack panel runs 1-3 → inspector dashboard shows stock mismatch.

**Task split.**
| Person | Owns |
|---|---|
| P1 (Nikhil) | SD/crypto layer: digests, signatures, nonce, holder binding + all attack tests |
| P2 | SETU client: DIDs, schemas, anchor, status; issuer-registry validation |
| P3 | FastAPI backend + SQLite (PII stays here) + notifications |
| P4 | 3 role UIs: doctor, patient wallet, pharmacy (QR scan/show) |
| P5 | Inspector dashboard (stock vs. dispensed) + pitch: today-vs-SETU slide, demo script, citations, rehearsal timer |

**30-min validation test (after seeing the PoC/Swagger):**
| Check | Pass | If fail |
|---|---|---|
| Can a non-issuer (pharmacy/app) write status, or only the issuer DID? | Either works | App holds a custodial "consume" key for the issuer and acts on a pharmacy-signed dispense receipt |
| Does status support custom values (`consumed`) or only revoke/suspend? | Any | Use `revoked` with reason=`dispensed` stored off-chain |
| Status write latency | < 5 s | Pre-record step 8 for the demo |
| Can we create > 3 DIDs? | Yes | Council = app-side trust list |
| Does SETU's presentation API force full disclosure? | No | Bypass it: our SD presentation + SETU for status/keys only |

---

## #2 Quota Pass: disability (UDID ≥ 40%) + OBC-NCL in one presentation
**Problem.** 2025 wave of fake disability certificates for MBBS seats and jobs ([Karnataka: 21 aspirants, 3 doctors arrested](https://medicaldialogues.in/amp/state-news/karnataka/disability-quota-fraud-3-doctors-arrested-in-karnataka-mbbs-admission-scam-155703); [Solapur ₹3-5 L per cert](https://www.medboundtimes.com/healthcare-corruption/solapur-fake-disability-certificate-racket-8-arrested); [Maharashtra 719 complaints](https://www.lokmattimes.com/national/maha-govt-receives-719-complaints-over-alleged-use-of-fake-disability-certificates)); the Khedkar case used two disability certs + an NCL cert despite family assets ([ThePrint](https://theprint.in/india/more-trouble-for-puja-khedkar-delhi-police-book-trainee-ias-over-fake-disability-obc-certificates/2181533), allegations). Genuine candidates must hand over their diagnosis and family income.

| | Today | With SETU |
|---|---|---|
| Exam body sees | Full certificate: diagnosis, %, family income | `benchmark_disability: true`, `category: locomotor`, `scribe_eligible: true`, `comp_time: true`, `NCL: true (FY26-27)`. **Category is shown** (scribe rules need it, [DEPwD](https://aicte.gov.in/sites/default/files/Guidelines%20for%20conducting%20written%20examination%20for%20persons%20with%20specified%20disabilities%20covered%20under%20the%20definition%20of%20section.pdf)); diagnosis, exact %, income, parents' posts hidden |
| Corrupt but authorised doctor | Invisible | Per-issuer issuance-rate counter (counts only, on chain) flags a board issuing 10× district norm |
| Unauthorised hospital cert | Accepted unless manually checked | Issuer not in medical-board registry → rejected |
| Corrupt doctor caught later | Re-verify thousands by hand | Batch-revoke every credential signed by that board member after date X → re-checks flip red |
| Last year's NCL | Often accepted | `expired` |

**Actors.** Issuers = District Medical Board, Tahsildar. Holder = candidate. Verifier = exam body / college.
**SD moment.** Two issuers, one presentation, zero diagnosis/income revealed; "scribe eligible" is a derived claim.

**3 attacks that must FAIL:** private-hospital cert (unregistered issuer) → `UNTRUSTED_ISSUER`; NCL from FY 2024-25 → `EXPIRED`; board member revoked after racket → previously-green credential → `REVOKED`.

**MVP flow:** 1 DIDs (board, tahsildar, candidate, exam body) → 2 schemas `Disability v1`, `NCL v1` → 3 both issue → 4 candidate wallet holds both → 5 exam body requests predicates + nonce → 6 candidate approves (diagnosis off) → 7 verify both issuers, status, expiry → 8 batch revocation demo.
**Task split:** same skeleton as #1 (P1 SD+attacks, P2 SETU+registry, P3 backend, P4 3 UIs, P5 pitch).
**30-min validation:** can one presentation carry 2 credentials? Can the issuer revoke in batch (or loop fast enough)? Does schema allow boolean predicate fields? Are 4 DIDs allowed?

---

## #3 Crop Plot Pass: block double insurance of the same plot
**Problem.** PMFBY fraud via fake tenant certs and non-existent plots ([Hisar](https://www.tribuneindia.com/news/haryana/pm-scheme-fraud-hisar-admin-orders-probe-into-crop-insurance), [Rajasthan 30k forged forms, allegation](https://www.tribuneindia.com/news/rajasthan/rs-122-crore-crop-insurance-scam-unearthed-in-rajasthan-1-7-lakh-farmers-claims-forged-agri-minister-kirodi-lal-meena), [Mahoba pond insured as mustard](https://www.freepressjournal.in/amp/uttar-pradesh/uttar-pradesh-news-crop-insurance-claimed-on-water-filled-belasagar-pond-in-mahoba-under-pmfby)).

| | Today | With SETU |
|---|---|---|
| Plot exists & cultivable? | Agent uploads land records | Revenue-dept credential: `cultivable: true`, `area_ha`, `season` |
| Tenant farmer | Paper tenant certificate (forged in Hisar) | Tenancy credential co-signed by owner + revenue DID |
| Same plot insured twice | Owner insures via bank-loan route, tenant via CSC route; nobody cross-checks in time | Issuer embeds `N = HMAC(k_revenue, ULPIN‖season)`; first policy anchors N + insured area; second sees N and area budget exhausted → rejected. Keyed, so not brute-forceable (plain `H(khasra‖season)` ≈ 10⁹ space, crackable in minutes, per red-team estimate) |

⚠ Red-team: PMFBY uses **one insurer per cluster** ([PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=1707034)), so the story must be owner-vs-tenant on one plot, not two insurers. NCIP already validates land records ([Lok Sabha](https://eparlib.sansad.in/bitstream/123456789/3021838/1/AU1669_ebhZWg.pdf)), so "why not NCIP?" is a hard question.

**Actors.** Issuer = revenue dept (+ landowner co-sign). Holder = farmer. Verifier = insurer / bank.
**SD moment.** Weaker: insurer sees area, crop, season, village code; **not** landowner identity or the farmer's other holdings.
**3 attacks that must FAIL:** second insurer same plot-season → `ALREADY_INSURED`; water-body plot → `PREDICATE_FALSE`; tenancy cert without owner co-sign → `UNTRUSTED_ISSUER`.
**MVP flow:** DIDs → schemas `Plot v1`, `Tenancy v1` → issue → farmer presents to Insurer A → anchor N → present to Insurer B → reject → pond plot → reject.
**30-min validation:** does SETU expose a generic anchor/lookup endpoint for N? If not, this idea loses its best demo.

---

## ⚠ Update (2 Dec, team critique): recommendation now leans **Quota Pass**
The pharmacist sees the drug, and for H1 drugs must also record the patient's name (Rule 65(3)(h), [text](https://future.indiankanoon.org/doc/147665881/)), so for single-indication drugs "diagnosis hidden" is cosmetic. Rx-Once is an *integrity* app (no reuse, no tamper, stock reconciliation); its selective disclosure is only data minimisation. Since judges call SD the highlight, Quota Pass (income, parents' posts, %, diagnosis hidden; derived `NCL valid`, `scribe_eligible`; category revealed only if the verifier's rules need it) is the stronger pick. Rx-Once's SD engine, nonce/key binding, attack tests and anomaly dashboard all carry over. **Awaiting team decision.**

## Original recommendation (before critique): **Rx-Once** (68/80). Fallback: Quota Pass (61).

**Why.**
- **The chain does real work.** Thousands of independent pharmacies must agree on one write-once "dispensed" state without pooling patient data. A central DB owned by one pharmacy chain can't do that politically, and DigiLocker/ABDM don't do it (ABDM pharmacy use is "extremely low").
- **Hits every judging cue.** Narrow triangle; diagnosis hidden + derived `age ≥ 18` (selective disclosure); no PII on chain (random-secret nullifier); app validates the doctor's accreditation; change handled by repeat counter, expiry, doctor suspension, and schema v2 for partial dispense.
- **It's an attack demo**, which is your edge: replay, tamper, double-dispense and stock reconciliation all fail live.
- **No overlap with organizer demos** as long as "suspended doctor" stays secondary.

**Honest weaknesses.**
- Evidence is about **diversion and no-Rx sales**, not forged prescriptions. The inspector reconciliation is what makes the pitch honest. Without it, a judge's first question sinks you.
- A pharmacy buying from illegal supply (no invoices) is out of scope. Say so before a judge does.
- **Gating unknown:** can a non-issuer (pharmacy, or the app relaying for it) update status on SETU? If not, the custodial-key fallback works but is less elegant. Check this in the first 30 min after the Swagger arrives.
- Legal claims (Rule 65(11)) come from a search summary. Read the gazette text before quoting it on stage.

**Still to do manually:** open [CyStar use-cases](https://cystar.iitm.ac.in/use-cases/) (unreachable from here) and make sure prescriptions/pharmacy aren't already SETU's showcase example.
