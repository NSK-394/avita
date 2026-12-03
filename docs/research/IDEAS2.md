# IDEAS v2: problems where the hidden data CANNOT be inferred from the answer

Source: common knowledge. **Unverified**: numbers, thresholds and laws need a source before they go on a slide.
Test applied to every row (the lesson from Rx-Once): (1) can the verifier infer the hidden data from what's shown? (2) does a law force the verifier to see it?

| # | Problem (today) | Issuer → Holder → Verifier | Derived answer shown | Hidden | Inference-safe? | Attack that must fail |
|---|---|---|---|---|---|---|
| 1 | **RTE 25% school admission:** parents fake address/income certs to get free seats | Revenue dept + municipality → Parent → School/RTE portal | `home within 1 km of school: yes`, `income < limit: yes` | Exact address, income | ✅ thousands of homes in 1 km | Fake address cert from non-registered issuer; last year's income cert |
| 2 | **Visa / study-abroad bank balance:** full 6-month statements handed to agents; edited PDFs common | Bank → Applicant → Embassy/agent | `avg balance ≥ ₹X over 6 months: yes` | Every transaction, employer, spends | ✅ | Edited statement; balance parked for 1 day only (avg catches it) |
| 3 | **Rental screening:** landlords demand salary slips, Aadhaar, company ID | Employer + Bank → Tenant → Landlord | `income ≥ 3× rent`, `no rent default` | Salary, employer, address history | ✅ | Fake salary slip; stale proof |
| 4 | **Loan eligibility (FOIR):** lenders pull full statements + all loans | Bank + Credit bureau → Borrower → Lender | `existing EMIs < 40% of income` | All loans, salary | ✅ | Hidden loan from a 2nd bank (bureau issuer catches it) |
| 5 | **Credit score for non-lenders:** landlords/employers want CIBIL reports | Credit bureau → Person → Landlord/employer | `score band ≥ 750` | Full report, loans | ✅ | Screenshot-edited score |
| 6 | **Health insurance portability:** new insurer needs proof of continuous cover + claims; full medical history leaks | Old insurer → Policyholder → New insurer | `continuous cover 4 yrs` (waiting periods served), `claim-free 3 yrs` | Diagnoses, claim details | ✅ | Fake prior-policy PDF; lapsed policy |
| 7 | **Motor no-claim bonus (NCB) transfer:** fake NCB declarations when switching insurer | Old insurer → Car owner → New insurer | `NCB earned: 35%` | Accident/claim details | ✅ | Self-declared NCB with no issuer; revoked after late claim |
| 8 | **Pre-employment medical:** some employers covertly test HIV/pregnancy | Lab/doctor → Candidate → Employer | `fit for role class B: yes` | All lab values | ✅ no drug or test shown | Cert from unregistered lab; edited result |
| 9 | **Food-handler fitness:** restaurant staff need periodic medical fitness | Doctor/lab → Worker → Restaurant/FSSAI inspector | `fit for food handling, valid till` | Test results | ✅ | Expired cert; reused cert of another worker (holder binding) |
| 10 | **Return-to-work / sick leave:** HR sees diagnosis on medical cert | Doctor → Employee → HR | `unfit 2-5 Dec`, `fit to resume, no restrictions` | Diagnosis | ✅ (unlike Rx, nothing reveals it) | Edited dates; fake doctor |
| 11 | **Blood donor eligibility:** deferral reason (HIV/hepatitis/tattoo) is sensitive | Blood bank → Donor → Another blood bank | `eligible to donate today` | Deferral reason, last test results | ✅ | Donor deferred at bank A tries bank B |
| 12 | **Ride-hailing / delivery driver safety:** platforms hold Aadhaar + PCC + challans | Transport dept + Police → Driver → Platform/rider | `DL valid for commercial`, `no DUI in 3 yrs`, `PCC clear` | Address, challan list | ✅ | Suspended DL; expired PCC |
| 13 | **Domicile for state quota (NEET/state jobs):** fake domicile certificates | Revenue dept → Candidate → Exam body | `resident of state ≥ 10 yrs` | Address history | ✅ | Cert from non-registered officer |
| 14 | **Quota Pass (EWS / OBC-NCL / disability)** | Tahsildar + Medical board → Candidate → Exam body | `NCL valid FY26-27`, `scribe eligible` | Income, parents' posts, diagnosis, % | ⚠ category may be sensitive | Unregistered hospital; expired NCL |
| 15 | **Employment verification (BGV):** ex-employer shares salary and exit reason | Ex-employer → Employee → New employer | `worked Jun 23-Nov 26`, `eligible for rehire` | Salary, exit reason, appraisals | ✅ | Fake experience letter (fake-company DID) |
| 16 | **Gig-worker income for loans:** no salary slips, so no credit | Platforms → Worker → Lender | `avg monthly payout ≥ ₹20k over 12 mo` (sum across platforms) | Per-platform earnings, hours | ✅ | Inflated payout screenshot |
| 17 | **Matrimonial verification:** fake profiles, hidden prior marriage, inflated income | Marriage registrar + employer → Person → Family/platform | `no registered marriage`, `income band ≥ X`, `degree verified` | Exact income, past details | ⚠ no national "unmarried" registry; issuer gap | Fake income claim |
| 18 | **Scholarship + hostel fee waiver:** income certs forged | Revenue dept → Student → College | `income < ₹2.5L` | Income, caste details | ✅ | Forged income cert (overlaps #14) |

## Quick shortlist (judgement, not scored yet)
| Pick | Why |
|---|---|
| **#2 Visa bank balance** | Best "derived answer": computed over 6 months of data, not a field lookup. Edited statements are an everyday attack. The bank is a clear issuer. |
| **#6 Health insurance portability** | Very sensitive data hidden; the waiting-period credit is a real money problem; revocation if the policy lapses. |
| **#1 RTE admission** | "Within 1 km" from an address is a clean geo-predicate; child + fraud story; two issuers. |
| **#8 Pre-employment medical** | Strong rights story (covert HIV/pregnancy tests); nothing leaks. |
| **#14 Quota Pass** | Still strong, but the category-sensitivity caveat applies. |

Next step if picked: Phase 1 research (sources) + red-team on the chosen 3, like before.
