# VALIDATION: Death insurance (narrow cases)

Validator stance: skeptical, trying to kill the idea. Method: read-only. GET-only web research, plus a local copy of the Sethu `openapi.yaml`. No API key used, no Sethu writes, no installs.

Labels:
- **VERIFIED** (URL) = seen in a search result or page; "secondary" = press or law-firm summary, not the primary text.
- **UNVERIFIED** = reported but not confirmed by me.
- **CONTRADICTED** = a source says otherwise.
- **ASSUMPTION** = my inference.
- **PROVEN BY SPEC** = stated in `openapi.yaml`.

---

## 1. Verdict

**NO-GO.** No narrow death-insurance case survives against SafeStaff.

| | Best narrow death case: **C. Live cancellation status + append-only issuance trail** | SafeStaff |
|---|---|---|
| Score /80 | **39** | **54** as proposed / **57** with C1-C4 |
| Kill criteria triggered | 1.5 of 4: existing system (CRS QR) partly solves it; no credible "why not existing?" | 0 with fixes |
| Judge Q&A | 0 STRONG / 8 WEAK / 2 UNANSWERABLE | 3 STRONG / 7 WEAK |

**Recommendation: SafeStaff, with conditions C1-C4 from VALIDATION-SAFESTAFF.md. If those conditions are refused, sports age band.**

Top 3 reasons:
1. **The real death-claim fraud is issuer-side, and Sethu only proves who signed.**
   - Sambhal used gram-panchayat allies and genuine certificates with tampered dates.
   - Gwalior involved former Municipal Corporation birth-death branch staff.
   - Caravan found CRS registrar logins on sale.
   - A credential from a corrupt or compromised registrar verifies green. Attacks 1-5 are shown failing (attack 4 needs a live check before payout), but the attack that matters, an insider writing a false death, passes every check.
2. **Existing rails already cover the reusable parts.**
   - Any insurer can check a CRS certificate's QR on crsorgi.gov.in. This is the "verify once, reuse" goal, done without a credential.
   - PMJJBY already has a cross-insurer de-dup check before paying. This is the only line where a "second claim" is unlawful.
   - The IIB fraud framework is mandatory from 1 Apr 2026.
   - Bima Sugam is designed to give nominees one place to claim across insurers.
3. **Selective disclosure is near zero.**
   - To pay, the insurer needs name, age, date and place of death, and registration number to match the life assured.
   - For early claims it also needs the cause of death, which comes from MCCD or hospital records, not the death certificate.
   - Little remains to hide. The team now calls SD optional (UNVERIFIED as a facilitator position). This **conflicts with CLAUDE.md**, which records SD as the facilitators' highlight (transcript L39, L361). A judge scoring on that cue marks this idea down.

No build steps are suggested here, because the verdict is NO-GO.

---

## 2. Candidate cases

### Summary

| Case | Issuer | Holder | Verifier | Disclosed | Hidden | Sethu feature doing the work | Insurer still must see | Fate |
|---|---|---|---|---|---|---|---|---|
| **A.** Verify-once death proof reused across insurers with consent | Registrar (CRS / municipal / panchayat) | Nominee DID (subject = nominee; claims describe the deceased) | Each life insurer | name of deceased, date of death, place, registration no., registration date | parents' names, address, informant | Per-audience presentations (`POST /v1/presentations` with nonce + audience); public `/v1/verify` | Identity match to the life assured (name, age, parents or spouse), cause of death for early claims, nominee KYC + bank | **Killed**: CRS QR already lets every insurer verify the same certificate; the nominee's pain is discovering policies, not proving death |
| **B.** Catch "insuring the dying" / death before policy issue | Registrar can't: it doesn't know the policy date. Insurer could, but it is the verifier | n/a | Insurer / reinsurer | `death_before_policy_issue` | n/a | Nothing native: no predicates over two issuers' data | Both dates, which it already has at claim time | **Killed**: the insurer already compares the two dates; a hidden terminal illness is not in any registrar record; tampered dates on genuine certificates are already caught by the CRS QR (ASSUMPTION: QR shows the registry date) |
| **C.** Fake death certificate of a living person: live revoked/disputed status | Registrar (SIMULATED) | Nominee / applicant DID | Insurer, re-checking at intimation and again before payout | same as A + `status` | same as A | Revoke (cancelled), suspend (disputed); re-verify of a stored presentation reads status at current time | Same as A | **Best surviving, still NO-GO** (§7). Rescues only cancellations made *before* payout; post-payout deletion becomes visible but money is gone |
| **D.** Shared claim-state trail ("already filed / settled") | Insurer A | n/a (insurer-to-insurer) | Insurer B | `claim_registered` / `claim_settled` for a keyed hash of the deceased | everything else | Asset API: create + transfer with `expected_owner_did` | everything | **Killed**: ordinary life policies may lawfully all pay on one death, so there is no duplicate to stop. PMJJBY (one cover per person) already has a de-dup check (LIC claims doc). Competitor claim sharing goes through the regulator-mandated IIB, not a hackathon app |
| **E1.** Nominee-impostor check: insurer-issued `NomineeAuthorization` | Insurer | Nominee DID | Bank / CPRC / second insurer | `is_registered_nominee_of(policy_ref_hmac)` | policy details | Credential + holder binding | n/a | **Killed**: in Gwalior the fraudsters *were* the registered nominees on accounts they opened. A signed nominee credential certifies the fraud |
| **E2.** Cause-of-death booleans from MCCD (natural / accident / suicide) hiding the full medical cause | Certifying hospital | Nominee | Insurer | `manner_of_death`, `within_suicide_window` (pre-signed) | ICD cause, medical history | SD-JWT top-level claims | Full cause for early claims (non-disclosure investigation within the 3-year Section 45 window) | **Killed**: MCCD covers only about 22-23% of registered deaths (issuer absent for most); insurers need the full cause exactly when the stakes are high |

### Teammate's "Claim Event Passport" (death half)

Five credentials: VerifiedDeathEvent, NomineeAuthorization, LifePolicyMatched, ClaimRegistered, ClaimSettled.
- **Schemas:** five schemas need five operator approvals and five lifetime schema slots (PROVEN BY SPEC: schema approval + quota).
- **Issuers:** each credential needs its own approved issuer.
- **Coverage of the cases above:**
  - ClaimRegistered and ClaimSettled are case D (killed).
  - NomineeAuthorization is E1 (killed).
  - LifePolicyMatched is an insurer signing its own conclusion (case B problem).
- **What survives:** only VerifiedDeathEvent (A/C).

---

## 3. Evidence

### 3.1 Fake or tampered death certificates in life insurance

| Case | Facts | Insider or forged paper? | Label |
|---|---|---|---|
| Sambhal, UP | Racket busted ~Feb 2025 (six held); 67 arrests by 6 Aug 2025; ED sought documents Jun 2025, fraud put at >₹100 cr; ₹11.89 cr assets attached Jan 2026 | Mostly **policy-time** fraud (insuring the dying, Aadhaar age edits). Death certificates: some fully fake, some genuine with tampered dates. Allies reportedly in banks, insurers, Aadhaar centres, gram panchayats | Arrests/ED/attachment: VERIFIED (secondary: [The Week, Aug 2025](https://www.theweek.in/wire-updates/national/2025/08/06/des28-up-insurance-fraud-arrest.html), [The Week, Jun 2025](https://www.theweek.in/wire-updates/national/2025/06/05/des37-up-insurance-scam-probe.html), [FPJ, assets](https://www.freepressjournal.in/uttar-pradesh/uttar-pradesh-news-sambhal-police-attach-1189-crore-assets-of-inter-state-gang-linked-to-multi-crore-insurance-fraud), [ThePrint](https://theprint.in/india/how-gang-busted-by-sambhal-cops-duped-terminally-ill-kin-of-recently-deceased-to-tune-of-rs-30-cr/2480346)). "29 fake / some genuine with tampered dates" and the ally list: **UNVERIFIED** (search summary; article not opened). Arrest counts conflict across reports (67 vs 74) |
| Gwalior / Morena, MP (EOW) | Living people given forged Gwalior Municipal Corporation death certificates; ₹2 lakh PMJJBY claims paid; gang opened accounts and named its own members as nominees; former GMC birth-death branch staff and Union Bank Sheopur officials allegedly involved. CID registered two cases (~₹2.5 cr) | **Both**: forged paper on real letterhead + insiders in the registry and the bank | VERIFIED (secondary: [FPJ](https://www.freepressjournal.in/bhopal/eow-busts-massive-insurance-scam-using-fake-death-certificates-in-bhopal), [FPJ CID](https://www.freepressjournal.in/bhopal/crime-investigation-department-registers-25-crore-fraud-cases-in-pradhan-mantri-jeevan-jyoti-bima-yojana-across-state), [the420](https://the420.in/pmjjby-insurance-fraud-madhya-pradesh-fake-death-certificates)). Dates of the EOW bust: **UNVERIFIED** |
| MP panchayats (RTI, Mar 2024) | RTI applicant alleged panchayat secretaries sell death certificates, then **delete the issuance record after the claim is withdrawn**. State Information Commission ordered panchayats to publish death-certificate data | Insider | Order: VERIFIED (secondary: [FPJ](https://www.freepressjournal.in/bhopal/rampant-forgery-panchayats-told-to-make-death-certificate-info-public)). Deletion: **allegation only**, not a finding |
| CRS compromise (Caravan) | Registrar login IDs for sale for ~₹1,800; database compromised ≥2 years; fake records created as *genuine* CRS entries, deleted after Caravan alerted RGI | **Insider-credential compromise**: QR resolves to a "real" record | VERIFIED ([Caravan](https://caravanmagazine.in/technology/india-birth-and-death-registrations-compromised-fake-entries-corrupt-official-database-for-200)); publication date **UNVERIFIED** |
| Haryana | Registrar/sub-registrar IDs hacked; 578 fake entries at one health centre | Insider-credential | VERIFIED (secondary: [Tribune](https://www.tribuneindia.com/news/haryana/act-in-fake-certificate-scam-additional-chief-secretary-tells-dgp-haryana-289854)); date and birth/death split UNVERIFIED |
| Chhatarpur, MP (2026) | Panchayat secretary suspended for declaring 3 living people dead | Insider; **welfare, not insurance** | VERIFIED ([ThePrint](https://theprint.in/india/panchayat-secretary-declares-three-living-persons-dead-in-mps-chhatarpur-suspended/2914722/)) |

**Pattern:** every documented case runs through an *authorised* issuer: a corrupt official, a compromised login, or real letterhead. A Sethu credential from that issuer would verify green. **ASSUMPTION** (strong).

### 3.2 Same death claimed twice / claim paid, certificate later cancelled

**Not found.** No documented Indian case matches either pattern. Closest:
- **Ombudsman award:** the issuing government office had cancelled the death certificate; the insurer repudiated; the claimant then produced a second certificate for the same death with a different place of death. Cancellation was caught *before* payment, by investigation. VERIFIED ([CIO award](https://www.cioins.co.in/LIC/deathclaim/Death28.pdf)).
- **NCDRC vs Canara HSBC:** the insurer paid the basic sum, then alleged the insured might have been alive. NCDRC rejected this, noting the insurer never sought cancellation of the statutory certificate. VERIFIED ([Moneylife](https://www.moneylife.in/article/canara-hsbc-life-cant-deny-accidental-death-claim-for-want-of-fir-postmortem-report-ncdrc-orders-it-to-pay-30-lakh-to-widow/81726.html)).
- **Implication:** insurers today do not routinely push cancellation back through the registry. A live status helps only if registrars actually revoke. **ASSUMPTION**.

### 3.3 Nominee burden, delays and resubmission

| Item | Finding | Label |
|---|---|---|
| Claim timelines | 15 days for claims with no investigation; 45 days from intimation with investigation (Master Circular, 5 Sep 2024) | VERIFIED (secondary: [Business Today](https://www.businesstoday.in/personal-finance/insurance/story/insurance-policy-irdai-issues-guidelines-on-holders-protection-rights-for-life-health-plans-check-details-444666-2024-09-05), [GIC](https://www.gicouncil.in/news-media/gic-in-the-news/how-irdai-s-new-master-circular-help-life-health-insurance-policyholders/)). A 30-day figure also circulates (CONTRADICTED by these; likely an older rule) |
| Settlement ratio | Individual death claims 97.82% in FY25 | VERIFIED (secondary: [Outlook Money](https://www.outlookmoney.com/insurance/irdai-2024-25-annual-report-health-premiums-cross-rs-127-lakh-crore-mark)) |
| Unclaimed money | Life insurers held ₹20,062 cr unclaimed at end of FY24; causes cited are outdated contact details and nominees unaware of policies | VERIFIED ([Business Standard](https://www.business-standard.com/amp/finance/personal-finance/over-rs-20k-cr-of-unclaimed-amounts-lie-with-life-insurers-at-end-of-fy24-124122300989_1.html)) |
| How many policies a nominee chases; resubmission statistics | **No statistic found** | n/a |
| Insurers skip checks | Gen Re 2025: some insurers opt out of death verification on non-early claims, or by claim amount | VERIFIED ([Gen Re](https://www.genre.com/content/dam/generalreinsuranceprogram/documents/india-life-fraud-survey-summary-2025-en.pdf)) |

**Reading:** 97.8% of death claims settle within short statutory windows. The nominee's real problem is **not knowing the policy exists** (unclaimed money), which a death credential does not solve. Gen Re's note on skipped checks is the only point in A's favour: cheap verification has value. But the CRS QR is already cheap. **ASSUMPTION**.

---

## 4. Existing systems

| System | What it does | Solves which case? | Label |
|---|---|---|---|
| CRS QR verification | CRS certificates carry a QR code and a 16-digit number, checkable on crsorgi.gov.in; some municipal portals (Surat) do the same | **A and C.** Live check against the registry; ASSUMPTION that a cancelled record stops verifying | VERIFIED ([gconnect/CBSE](https://www.gconnect.in/orders-in-brief/cbse-orders-in-brief/cbse.html), [Deccan Chronicle](https://www.deccanchronicle.com/southern-states/telangana/centres-portal-to-issue-birth-death-certificates-in-hyd-1995862), [Surat](https://www.suratmunicipal.gov.in/OnlineServices/DeathCertificate/CertificateAuthenticity)) |
| RBD (Amendment) Act 2023 | In force 1 Oct 2023. National birth/death database at RGI; use by other authorities needs central approval. Insurers **not named** | Future registry-to-insurer feed | VERIFIED ([PRS](https://prsindia.org/billtrack/the-registration-of-births-and-deaths-amendment-bill-2023)); insurer access: **not found** |
| DigiLocker death certificates | Available for some CRS states and cities; coverage uneven | A, partly | **UNVERIFIED** (low-authority source); I found no insurer accepting DigiLocker death certificates as verified |
| PMJJBY de-dup | Insurer must check whether another insurer already paid the same PMJJBY claim; Life Insurance Council database (₹5 per query reported) | **D** for the one line where duplicates are unlawful | VERIFIED ([LIC claims doc](https://licindia.in/documents/d/guest/6-claim-settlement-process-1)); fee secondary ([Policybazaar](https://policybazaar.com/life-insurance/general-info/news/new-database-to-track-claim-duplication-of-pradhan-mantri-jeevan-jyoti-bima-yojana)) |
| PMJJBY "one account only" | One cover per person; duplicate premiums forfeited; one claim only | Defines the only real "duplicate" | VERIFIED ([DFS](https://financialservices.gov.in/pmjjby), [IPPB FAQ](https://ippbonline.bank.in/web/ippb/pmjjby-faqs)) |
| Jan Suraksha portal + CPRC Chennai | Claim intimation uploads, SMS to nominee; all JSS claims handled centrally at CPRC from 1 Sep 2025 | Centralises PMJJBY claims (the Gwalior attack surface) | VERIFIED (secondary: [PIB](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2259251)); CPRC date from search summary, **UNVERIFIED** |
| IIB + Fraud Monitoring Framework 2025 | Issued 9 Oct 2025, effective 1 Apr 2026; mandatory IIB fraud-tech participation; Caution Repository | D, and issuer anomaly detection | VERIFIED (secondary: [JSA](https://www.jsalaw.com/wp-content/uploads/2025/10/JSA-Prism-Insurance-October-2025-Fraud-Monitoring-Framework.Final_.pdf)); IRDAI text not opened |
| Life Insurance Council / Experian repository | Life insurers share proposal and claim data for fraud monitoring | D | VERIFIED (secondary: [Cafemutual](https://cafemutual.com/news/press-news/4988-life-insurers-form-repository-to-fight-fraud)); date UNVERIFIED |
| Bima Sugam + e-insurance accounts | Regulations 2024; nominee access to all policies and claims from one platform (design intent) | **A's nominee-reuse goal** | Intent VERIFIED (secondary: [Business Standard](https://business-standard.com/amp/finance/personal-finance/bima-sugam-your-one-stop-portal-for-all-insurance-policies-details-here-124032800514_1.html)); go-live status **CONTRADICTED** across sources (Sep 2025 launch vs phased) |
| Bima Bharosa / insurer unclaimed search | Nominees search for unclaimed amounts ≥ ₹1,000 | Policy discovery (the real nominee pain) | VERIFIED (secondary: [Grant Thornton](https://www.grantthornton.in/en/insights/blogs/comprehensive-overview-of-unclaimed-policy-amounts-and-regulatory-measures-in-india)) |
| Blockchain pilots | Indian 13-insurer consortium (2017-18, Corda/Cognizant): KYC and medical data, **no death-claim component found**. MetLife "Lifechain" (Singapore): hashed national ID of the deceased triggers claims across insurers. RiskStream "Mortality Monitor" (US) | **Prior art for A abroad** | VERIFIED ([Cognizant](https://news.cognizant.com/2018-04-16-Leading-Indian-Life-Insurers-Partner-with-Cognizant-to-Develop-Industry-Wide-Blockchain-Solution-for-Secure-Data-Sharing-and-Improved-Customer-Experience-1?asPDF=1), [Ledger Insights](https://www.ledgerinsights.com/indian-blockchain-insurance-consortium/), [Yahoo/MetLife](https://uk.finance.yahoo.com/news/metlife-lumenlab-using-blockchain-automate-174100163.html)) |

---

## 5. Legal and privacy

| Issue | Finding | Label |
|---|---|---|
| Deceased's data under DPDP | Section 14 lets a data principal nominate someone to exercise their rights on death. Whether a deceased person's data is "personal data" at all is not settled in what I read | S.14: VERIFIED ([dpdpa.com](https://dpdpa.com/dpdpa2023/chapter-3/section14.html)). Deceased coverage: **UNVERIFIED** |
| Commencement | Sections 11-17 reportedly in force 13 May 2027 | VERIFIED (secondary only); confirm against the Rules |
| Nominee's data | Nominee is a living data principal; their KYC and bank details are personal data needing a lawful basis (claim = contract performance; ASSUMPTION) | ASSUMPTION |
| Sharing the death record across insurers | The certificate is a public-register extract, but RBD national-database access needs central approval and does not name insurers | VERIFIED (PRS); insurer route **not found** |
| Insurers sharing claim status | IRDAI mandates IIB participation, so sharing via IIB is sanctioned. Ad hoc insurer-to-insurer sharing via a third-party chain: no rule found; Competition Act information-exchange risk is my inference | **ASSUMPTION** |
| Section 45, Insurance Act | Policy can't be called in question for fraud or misstatement after 3 years in force | VERIFIED (secondary: [Business Standard 2014](https://business-standard.com/article/finance/criminals-make-going-tough-for-insurers-114122700410_1.html)); current text not opened |
| On-chain data | Asset IDs and metadata hashes are public on chain. A deceased person's Aadhaar/registration number must never appear, even hashed unkeyed: 12 digits are brute-forceable. A keyed HMAC shared by ~25 insurers is only as safe as the weakest holder of the key | ASSUMPTION (same lesson as earlier validations) |

---

## 6. Sethu feasibility map (read-only: local copy of `openapi.yaml`)

| Step | Endpoint | Status |
|---|---|---|
| Registrar issuer DID + approval | `POST /v1/dids`, issuer request, operator approves | PROVEN BY SPEC (approval + `issuer_dids` quota) |
| Death-copy schema | schema registration, operator approves | PROVEN BY SPEC (`SCHEMA_NOT_APPROVED` 409 until approved) |
| Issue to nominee | issue credential, subject = nominee DID in nominee team | PROVEN BY SPEC (cross-team issuance stores it for the holder's team) |
| Present to insurer A, then B | `POST /v1/presentations` with per-verifier nonce + audience | PROVEN BY SPEC |
| Verify | public `POST /v1/verify` | PROVEN BY SPEC |
| Cancel / dispute | revoke (permanent) / suspend + reinstate | PROVEN BY SPEC; issuing team only; no reason field |
| Claim lock | `POST /v1/assets`, `POST /v1/assets/{id}/transfer` | Partly PROVEN (see e) |

### Settled questions

**a. Subject is the nominee, but the claims describe the deceased.**
- The holder must be the subject DID in the presenting team (PROVEN BY SPEC).
- Workaround: model it as a *certified extract issued to the applicant* (subject = nominee), with `deceased_ref` = keyed HMAC of the registration number. This matches the real world: extracts are issued to an applicant. **ASSUMPTION**.
- A second credential (insurer-issued `NomineeAuthorization`, subject = nominee, carrying the same `deceased_ref`) can be linked by the verifier app comparing the two values. There is **no native linking**: it is app logic (ASSUMPTION).
- Giving the deceased a DID doesn't help: only the team holding that DID could present, so the registrar would present, not the nominee.

**b. `death_before_policy_start`.**
- The registrar can't sign it: it doesn't know the policy date.
- The insurer *can* issue it as a credential, but the insurer is also the verifier, so it would be signing its own comparison. That is useful only to show a reinsurer or regulator.
- **Defeats the point.** Sethu has no predicates over two issuers' data (PROVEN BY SPEC by absence).

**c. One credential, many insurers.**
- Each presentation carries its own nonce and audience (PROVEN BY SPEC).
- I found no single-use limit on a credential (ASSUMPTION, absence in spec).
- Verify does not record consumed nonces, so each insurer's app must store them (settled earlier from the spec).
- One credential per death is not a problem.

**d. Registrar team → nominee team → insurer.**
- Issuance stores the credential for the holder's team (PROVEN BY SPEC).
- The insurer never needs the credential in its team: it receives the presentation and calls public verify (PROVEN BY SPEC).
- Import is not needed.

**e. Asset API as a claim lock.**

What the spec proves:
- `transferAsset`: the current owner must be one of the caller's DIDs, else **404**, so another team **cannot** transfer.
- With `expected_owner_did`, a mismatch gives **409 `CONFLICT` and no chain write**.
- `history` lists creation and transfer events.
- Assets are **not** in the lifetime-quota enum (`dids, active_dids, issuer_dids, schemas, credentials`).

What is unknown:
- **Creating a duplicate `asset_id`:** `createAsset` lists no 409; the outcome may be 422 `ChainRejected` or something else.
- **Scope of `asset_id`:** whether it is global or per team.
- **Who can read:** whether `getAsset` answers for another team's asset.

Consequence: whether a second insurer's "first claim" attempt is refused depends on create-collision behaviour, which is **UNKNOWN**.

**f. Status writes.**
- Issuing team only (PROVEN BY SPEC). The registrar team can revoke a wrongly issued death credential, or suspend it as "disputed".
- Suspend and revoke take no body, so there is no reason field.
- Revocation can't be cleared (409 on reinstate).

**g. Quotas for a demo.** Exact values need `GET /v1/account` with the team key, which I did not call.

| Quota | Need |
|---|---|
| `issuer_dids` | 1 (registrar), +1 if insurer issues NomineeAuthorization |
| `dids` | ~3-4 (registrar, insurer, 1-2 nominees) |
| `schemas` | 1-2 |
| `credentials` | ~4-6 (valid, revoked, suspended, retry headroom) |
| assets | no lifetime quota; rate limits apply |

Probably fits (ASSUMPTION). It competes with SafeStaff for the same lifetime slots.

### Attacks

| # | Attack | Which check fails it | Proven? |
|---|---|---|---|
| 1 | Forged death certificate naming a real registrar | Signature / issuer DID mismatch; the forger has no platform-held key | PROVEN BY SPEC. **But** the real attack is the real registrar signing a lie (Gwalior, Caravan), which **passes** |
| 2 | Edited date of death | SD-JWT disclosure digest mismatch → verify fails | PROVEN BY SPEC (SD-JWT) |
| 3 | Unapproved issuer | 403 `ISSUER_NOT_APPROVED` at issuance; app allowlist at verify | PROVEN (issuance); verify-time allowlist is app logic, ASSUMPTION |
| 4 | Revoked certificate presented after cancellation | Status check fails at verify / re-verify | PROVEN BY SPEC. Works only if cancellation precedes payout |
| 5 | Replay at second insurer | Audience / nonce mismatch | PROVEN BY SPEC. **Not an attack in life insurance**: a fresh presentation to B is legitimate |
| 6 | Nominee impostor | Presentation must come from the team holding the subject DID | PROVEN for key possession. Real-world identity of the nominee = insurer KYC; ASSUMPTION |
| 7 | Second claim for the same death | Asset create-collision or transfer 409 | 409 on transfer PROVEN; create collision **UNKNOWN**. Lawful for ordinary life policies, so only PMJJBY matters, and that is already de-duped |

Attacks shown failing in the demo: 1-5. 6 and 7 are not proven. The decisive one (insider issues a false death) cannot be shown failing at all.

---

## 7. Judge Q&A (best case C, with A's reuse)

| # | Question | Honest answer | Rating |
|---|---|---|---|
| 1 | Why not the CRS QR check? | QR already verifies against the live registry, and a cancelled record presumably stops verifying. We add an append-only trail across state portals so a deleted entry stays visible. That is forensic, not preventive | **UNANSWERABLE** |
| 2 | What if the registrar or panchayat official lies? | The credential signs the lie. We can only revoke later and show per-issuer counts (e.g. 30 deaths from one panchayat in a month) | **UNANSWERABLE** |
| 3 | Multiple life policies lawfully pay on one death, so what is a duplicate? | Only the same policy claimed twice (the insurer's own DB catches it) and PMJJBY one-cover-per-person (already de-duped by the Life Insurance Council database) | WEAK |
| 4 | Why not IIB or Bima Sugam? | Both are insurer-side or regulator-run; ours is a nominee-held proof. But Bima Sugam is designed for exactly the nominee's multi-insurer claim | WEAK |
| 5 | What does the insurer still need to see? | Name, age, date and place of death, registration number, nominee KYC and bank; for early claims, cause of death and medical records. Hidden: parents' names, address, informant (and the insurer often wants those to match identity) | WEAK |
| 6 | Does it stop insuring the dying? | No. That is underwriting fraud; no registrar record shows an undisclosed terminal illness | WEAK |
| 7 | Who holds the nominee's keys? | The Sethu platform holds every key, so the nominee team's API key effectively is the nominee. Real deployment needs a wallet | WEAK |
| 8 | Why Sethu and not a database? | Issuers can't silently delete; revocation is permanent and publicly checkable. A CRS audit log would do the same | WEAK |
| 9 | Claims settle in 15 days; fraud surfaces later. What does revocation buy? | Only cancellations made before payout, plus evidence for EOW afterwards. The 3-year Section 45 window still lets the insurer recover on proven fraud | WEAK |
| 10 | Is the deceased's data on chain? DPDP? | No: only status bits and keyed hashes. Coverage of the deceased under DPDP is unsettled; nominee rights start 13 May 2027 (secondary) | WEAK |

Tally: 0 STRONG, 8 WEAK, 2 UNANSWERABLE. SafeStaff had 3 STRONG and 7 WEAK.

---

## 8. Scores (same 8 criteria, out of 10 each)

| Criterion | C. Live cancellation status (best death case) | SafeStaff (from VALIDATION-SAFESTAFF.md) |
|---|---|---|
| Real problem | **6**: living people declared dead for PMJJBY is documented (Gwalior); but no case of a cancelled certificate being paid on | 7 |
| India evidence | **6**: several cases, all secondary press; deletion-after-payout is an allegation | 7 |
| Uniqueness | **3**: CRS QR, PMJJBY de-dup, IIB FMF, Bima Sugam; Lifechain abroad; same "government certificate + revocation" shape as the organisers' income-certificate demo | 7 |
| Sethu fit | **5**: revoke/suspend + re-verify native; subject/nominee mismatch needs framing; asset create-collision unknown | 7 |
| Selective disclosure | **2**: insurer needs nearly every field; cause of death isn't on the certificate anyway (ASSUMPTION: Form 6 carries no cause) | 6 |
| Demo strength | **5**: "certificate cancelled → red at insurer" is clear, but the obvious follow-up ("money's already paid") lands | 8 |
| Buildable by Sat 1 PM | **7**: 1-2 schemas, 1-2 issuers; approval latency same as SafeStaff | 8 |
| Honest limits | **5**: easy to state honestly, but the honest statement is "doesn't stop the main frauds" | 4 as proposed / 7 with C1-C4 |
| **Total /80** | **39** | **54** / **57** |

Other cases: A ≈ 38 (uniqueness 2, SD 3); B, D, E1, E2 fail before scoring.

---

## 9. Kill-criteria check (case C)

| Kill criterion | Triggered? |
|---|---|
| An existing system clearly solves it | **Partly**: CRS QR gives a live check for CRS-issued certificates; state portals vary |
| ≥3 attacks cannot be shown failing | No: 1-5 shown, 6-7 not. **But** the decisive insider attack passes every check |
| A core step needs a missing Sethu feature | No: revoke/verify native. (`death_before_policy_issue` is missing, but it isn't core to C) |
| No credible "why not existing?" | **Yes**: the only answer is an append-only trail, which is forensic and also achievable with a registry audit log |

1.5 of 4 triggered, plus a 15-18 point gap to SafeStaff → **NO-GO**.

---

## 10. Tests (only to confirm the kill if the team still wants death insurance)

Q = uses lifetime quota. Each needs the team key, which the team runs, not me.

| # | Test (5 min each) | Proves | Quota |
|---|---|---|---|
| T0 | `GET /v1/account` | Remaining quotas before any spend | none |
| T1 | Issue death extract → present to `aud=insurer-A` → verify ✓ → revoke → re-verify the stored presentation ✗ | Case C's core | **Q**: 1 schema, 1 issuer DID, 1-2 DIDs, 1 credential |
| T2 | New presentation of a valid credential to `aud=insurer-B` ✓; replay A's presentation at B ✗ | Reuse across insurers (case A) | none beyond T1 (needs an unrevoked credential: **Q** +1) |
| T3 | Alter `date_of_death` disclosure → verify ✗ | Attack 2 | none |
| T4 | `createAsset` with `asset_id = HMAC(reg_no)` from team X, then the same id from team Y | Settles the create-collision UNKNOWN (D's lock) | assets: no lifetime quota; chain writes |
| T5 | Transfer with wrong `expected_owner_did` → 409, history unchanged | Lock semantics | none |
| T6 | Suspend ("disputed") → verify ✗ (note which check) → reinstate → ✓ | Disputed state | none beyond T2 |

### Submission text

The death-insurance verdict is NO-GO, so there is no submission text for it. Because the idea must be submitted within the hour, here is the text for the recommended pick instead. It is valid **only with SafeStaff conditions C1-C4**.

**Title:** SafeStaff: a revocable child-safety clearance for school and bus staff

**Description (≈120 words):**
> Today a police clearance certificate is one-time paper. Delhi Police state it has no fixed validity and covers only the past. Schools, school-bus operators and coaching centres never learn when a cleared worker is later chargesheeted for a child-safety offence, and a non-clean certificate prints case details. SafeStaff turns the clearance into a Sethu credential issued by a simulated police verification unit to the worker. The worker discloses only "cleared for child-facing work", with name and photo; date of birth, address and record details are never in the credential. On a chargesheet, after review and notice to the worker, the issuer suspends it, and every employer's stored presentation turns "not currently cleared" on its nightly re-check. Discharge reinstates; conviction revokes. All data synthetic.

---

## 11. Sources

**Cases**
- https://theprint.in/india/how-gang-busted-by-sambhal-cops-duped-terminally-ill-kin-of-recently-deceased-to-tune-of-rs-30-cr/2480346
- https://www.theweek.in/wire-updates/national/2025/08/06/des28-up-insurance-fraud-arrest.html
- https://www.theweek.in/wire-updates/national/2025/06/05/des37-up-insurance-scam-probe.html
- https://www.freepressjournal.in/uttar-pradesh/uttar-pradesh-news-sambhal-police-attach-1189-crore-assets-of-inter-state-gang-linked-to-multi-crore-insurance-fraud
- https://www.freepressjournal.in/bhopal/eow-busts-massive-insurance-scam-using-fake-death-certificates-in-bhopal
- https://www.freepressjournal.in/bhopal/crime-investigation-department-registers-25-crore-fraud-cases-in-pradhan-mantri-jeevan-jyoti-bima-yojana-across-state
- https://the420.in/pmjjby-insurance-fraud-madhya-pradesh-fake-death-certificates
- https://www.freepressjournal.in/bhopal/rampant-forgery-panchayats-told-to-make-death-certificate-info-public
- https://caravanmagazine.in/technology/india-birth-and-death-registrations-compromised-fake-entries-corrupt-official-database-for-200
- https://www.tribuneindia.com/news/haryana/act-in-fake-certificate-scam-additional-chief-secretary-tells-dgp-haryana-289854
- https://theprint.in/india/panchayat-secretary-declares-three-living-persons-dead-in-mps-chhatarpur-suspended/2914722/
- https://www.cioins.co.in/LIC/deathclaim/Death28.pdf
- https://www.moneylife.in/article/canara-hsbc-life-cant-deny-accidental-death-claim-for-want-of-fir-postmortem-report-ncdrc-orders-it-to-pay-30-lakh-to-widow/81726.html

**Systems and statistics**
- https://www.gconnect.in/orders-in-brief/cbse-orders-in-brief/cbse.html
- https://www.deccanchronicle.com/southern-states/telangana/centres-portal-to-issue-birth-death-certificates-in-hyd-1995862
- https://www.suratmunicipal.gov.in/OnlineServices/DeathCertificate/CertificateAuthenticity
- https://prsindia.org/billtrack/the-registration-of-births-and-deaths-amendment-bill-2023
- https://licindia.in/documents/d/guest/6-claim-settlement-process-1
- https://policybazaar.com/life-insurance/general-info/news/new-database-to-track-claim-duplication-of-pradhan-mantri-jeevan-jyoti-bima-yojana
- https://financialservices.gov.in/pmjjby
- https://ippbonline.bank.in/web/ippb/pmjjby-faqs
- https://www.pib.gov.in/PressReleasePage.aspx?PRID=2259251
- https://www.jsalaw.com/wp-content/uploads/2025/10/JSA-Prism-Insurance-October-2025-Fraud-Monitoring-Framework.Final_.pdf
- https://cafemutual.com/news/press-news/4988-life-insurers-form-repository-to-fight-fraud
- https://www.genre.com/content/dam/generalreinsuranceprogram/documents/india-life-fraud-survey-summary-2025-en.pdf
- https://business-standard.com/amp/finance/personal-finance/bima-sugam-your-one-stop-portal-for-all-insurance-policies-details-here-124032800514_1.html
- https://www.grantthornton.in/en/insights/blogs/comprehensive-overview-of-unclaimed-policy-amounts-and-regulatory-measures-in-india
- https://www.business-standard.com/amp/finance/personal-finance/over-rs-20k-cr-of-unclaimed-amounts-lie-with-life-insurers-at-end-of-fy24-124122300989_1.html
- https://www.businesstoday.in/personal-finance/insurance/story/insurance-policy-irdai-issues-guidelines-on-holders-protection-rights-for-life-health-plans-check-details-444666-2024-09-05
- https://www.gicouncil.in/news-media/gic-in-the-news/how-irdai-s-new-master-circular-help-life-health-insurance-policyholders/
- https://www.outlookmoney.com/insurance/irdai-2024-25-annual-report-health-premiums-cross-rs-127-lakh-crore-mark
- https://factly.in/data-number-of-registered-deaths-in-2021-increased-by-27-compared-to-2020-the-highest-such-rate-in-30-years
- https://news.cognizant.com/2018-04-16-Leading-Indian-Life-Insurers-Partner-with-Cognizant-to-Develop-Industry-Wide-Blockchain-Solution-for-Secure-Data-Sharing-and-Improved-Customer-Experience-1?asPDF=1
- https://www.ledgerinsights.com/indian-blockchain-insurance-consortium/
- https://uk.finance.yahoo.com/news/metlife-lumenlab-using-blockchain-automate-174100163.html

**Law**
- https://dpdpa.com/dpdpa2023/chapter-3/section14.html
- https://business-standard.com/article/finance/criminals-make-going-tough-for-insurers-114122700410_1.html

**Sethu**
- Local read-only copy of https://api.13-126-76-180.sslip.io/openapi.yaml: `createAsset` / `transferAsset` (lines 1282-1362), `CreateAssetRequest` / `TransferAssetRequest` (3544-3567), quota enum (2977, 3669)

**Not found or not opened**
- IRDAI master circular and FMF original texts
- RBD Act Form 6 text (cause-of-death field)
- Current Section 45 text
- Any case of the same death paid twice, or a payout on a later-cancelled certificate
- Any statistic on how many policies a nominee chases
- Caravan publication date
- Sethu behaviour on a duplicate `asset_id`
