# IDEAS: Phase 2 (generate) + Phase 3 (kill)

Lenses: (a) industry (b) holder (c) predicates (d) revocation/expiry (e) delegation (f) multi-issuer (g) attack-first.
Format: Issuer / Holder / Verifier / what the holder selectively shows.

## Phase 2: 39 ideas, unfiltered
| # | Idea | Issuer / Holder / Verifier | Selectively shows | Lens |
|---|---|---|---|---|
| 1 | **Rx-Once**: single-use e-prescription for H1/codeine drugs | Registered doctor (NMC-accredited) / Patient / Pharmacy | Drug, qty, valid-till, "prescriber active", age ≥ 18. Hides diagnosis, history | c d g |
| 2 | UDID disability pass | District medical board / PwD candidate / Exam body | "Benchmark disability ≥ 40%". Hides diagnosis, exact % | c g |
| 3 | OBC-NCL pass | Tahsildar / Candidate / UPSC, college | "OBC-NCL valid FY26-27", "income < ₹8L". Hides income, assets | c d |
| 4 | **Quota Pass** (2+3 merged, multi-issuer) | Medical board + Revenue dept / Candidate / Exam body | Both predicates; hides diagnosis, income, address | c d f g |
| 5 | Scholarship eligibility + anti-double-dip | Revenue + College + Bank / Student / NSP | income < ₹2.5L, enrolled 2026-27, category. One claim per scheme-year | c f g |
| 6 | Sick-leave / fitness cert w/o diagnosis | Registered doctor / Employee / HR | "Unfit 2-5 Dec, prescriber active". Hides diagnosis | c g |
| 7 | RTO medical fitness (Form 1A) | Registered doctor / DL applicant / RTO | "Fit for LMV". Hides conditions | c |
| 8 | Gig-worker safe-to-hire pass | Police (PCC) + Platform / Worker / Customer, new platform | "PCC clear ≤ 12 mo, address verified in city". Hides Aadhaar, address | b d f |
| 9 | Domestic-worker portable verification | Police + past employers / Worker / Household | "PCC clear, 2 references". Hides home address | b f |
| 10 | Gig reputation → credit | Platforms / Worker / Lender | Tenure ≥ 1 yr, avg payout ≥ ₹20k, rating ≥ 4.5. Hides exact earnings | b c f |
| 11 | Tenant pass | Employer + Bank + Ex-landlord / Tenant / Landlord | income ≥ 3× rent, no dues. Hides salary, employer | c f |
| 12 | Verified landlord (reverse) | Sub-registrar / Landlord / Tenant | "Owns unit X, no dispute flag". Hides price, loans | b g |
| 13 | Verify-the-Caller (police/bank/recruiter) | Dept / Officer / Citizen | "Active officer, jurisdiction X, call about case #h". Hides name, badge | b g |
| 14 | Doorstep bank agent ID | Bank / Agent / Customer | "Authorised agent today". Hides employee ID | b g |
| 15 | Recruiter authenticity | Company / Recruiter / Job-seeker | "Authorised for job ID Y". Hides staff data | g |
| 16 | DPDP parental consent | Birth registrar + UIDAI / Parent / Platform | "Adult AND guardian of child token T". Hides both identities | c f |
| 17 | **Crop Plot Pass** + double-insurance nullifier | Revenue dept (+ landowner co-sign) / Farmer / Insurer, bank | "Plot exists, cultivable, cultivator for Rabi-26, area ≥ x ha". Hides owner, other holdings | b f g |
| 18 | PM-KISAN "not a taxpayer" | IT dept / Farmer / Scheme | "No ITR liability AY X". Hides income | c |
| 19 | Invoice-financing double-dip | GSTN + Buyer / MSME / Lenders | "Buyer-accepted, not financed elsewhere". Hides buyer | d g |
| 20 | GST supplier legitimacy | GSTN / Supplier / Buyer | "Active, returns filed 6 mo". Hides turnover | c |
| 21 | Pharma batch passport | Mfr + CDSCO + cold-chain logger / Batch / Pharmacy | "Licensed, not recalled, temp OK". Hides route, pricing | b d f |
| 22 | Used-car passport | Service ctr + Insurer + RTO / Car (owner) / Buyer | "Odometer monotonic, claims = n". Hides prior owners | b f |
| 23 | Warranty claim | Retailer / Buyer / Service centre | "Bought within warranty". Hides price | c |
| 24 | Restaurant FSSAI + hygiene | FSSAI / Restaurant / Delivery app | Licence valid, last inspection pass | d |
| 25 | Nurse licence | Nursing council / Nurse / Hospital | "Registered, active" | d |
| 26 | Insurance claim treatment proof | Hospital / Patient / Insurer | Procedure, dates. Hides full record | c |
| 27 | Caregiver delegation for elderly | Elder (+ notary) / Caregiver / Bank, pharmacy | "May collect Rx for X; may NOT withdraw" | e |
| 28 | Rx pickup delegation (add-on to #1) | Patient / Family member / Pharmacy | "May collect Rx #h once" | e |
| 29 | Exam proxy prevention | NTA / Candidate / Centre | "Registered for slot X" + face | g |
| 30 | Blood donor eligibility | Blood bank / Donor / Blood bank | "Last donation > 90 d, not deferred". Hides deferral reason | c d |
| 31 | STI-status for dating | Lab / User / Match | "Negative within 30 d" | c |
| 32 | Migrant-worker skill cert | Skill council / Worker / Contractor | "Level-3 electrician" | b |
| 33 | Hotel check-in ID | UIDAI / Guest / Hotel | Name + photo only | — |
| 34 | Age gate (alcohol, gaming) | UIDAI / Adult / Shop | "Age ≥ 18" | c |
| 35 | Insurance-agent (POSP) licence | IRDAI / Agent / Customer | "Licensed" | g |
| 36 | Salary > X for loan | Employer / Employee / Bank | "Salary ≥ X" | c |
| 37 | AI-agent spending mandate | Bank / Agent / Merchant | Limit, scope | e |
| 38 | Clinical-trial "not enrolled elsewhere" | Ethics cttee / Participant / Site | Nullifier per trial window | g |
| 39 | e-pharmacy licence + Rx gate | Drug controller / e-pharmacy / Customer | "Licensed to sell H1" | g |

## Phase 3: kill filter
Kill rules: duplicates organizers · needs PII on chain · no real selective disclosure · not an MVP in < 36 h · "why not the existing system?" takes > 1 sentence.

| # | Killed because |
|---|---|
| 2, 3 | Merged into #4 (stronger together: multi-issuer). |
| 7 | Merged into #6 (same doctor-issuer chain). |
| 9 | Merged into #8. |
| 14, 15, 35 | Merged into #13 (same "verify the institution's person" pattern). |
| 28, 39 | Folded into #1 as stretch features. |
| 18 | Govt already catches this by DB matching ([₹416 cr recovered](https://www.businesstoday.in/amp/personal-finance/news/story/pm-kisan-scheme-govt-retrieves-rs-416-cr-from-ineligible-beneficiaries-check-who-can-claim-funds-468891-2025-03-22)); "why SETU" needs a paragraph. |
| 19 | TReDS exists; needs GSTN + buyer + several lenders. Why-not takes > 1 sentence and the MVP is > 36 h. |
| 20 | GST portal search is already public; no meaningful selective disclosure. |
| 21 | QR track-and-trace is already mandated; no personal data, so selective disclosure is weak. |
| 22 | Selective disclosure here helps the *seller* hide bad history, which is ethically inverted; VAHAN/CarInfo already exist. |
| 23 | Low stakes; no evidence of a real fraud problem. |
| 24, 25 | Licence data is public, so there's nothing to selectively disclose. Plain lookup. |
| 26 | Fraud is issuer-side (the hospital), so a credential can't stop it; NHCX exists. |
| 29 | Needs biometric binding: > 36 h. |
| 30, 38 | No verified evidence of the problem in India. |
| 31 | Ethically fraught; judges will flinch. |
| 32 | Academic-certificate clone. |
| 33, 34 | **New Aadhaar app already does this** ([PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2219790)); also the facilitator's own bar example. |
| 36 | Facilitator's own worked example (transcript L19). |
| 37 | Organizers' AI-agent demo. |

**Survivors (12):** 1, 4, 5, 6, 8, 10, 11, 12, 13, 16, 17, 27. Scored in SCORES.md.
