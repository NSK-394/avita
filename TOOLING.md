# TOOLING

## B. Hooks (`.claude/settings.json`, project-scoped: they do NOT touch your global config)
| Hook | Script | What it does (one line) | Tested |
|---|---|---|---|
| PreToolUse · Write/Edit/MultiEdit | `hooks/pii_chain_lint.py` | Blocks writing PII field names (name, dob, aadhaar, phone, email, address, roll_number + synonyms) or raw Aadhaar/phone/email values into chain-bound code: `chain/`, `setu/`, `*anchor*`, or any file using `setu_client` / `SETU_BASE_URL`. Override per line with `pii-ok: <reason>`. | 8/8 cases ✔ |
| PostToolUse · Write/Edit/MultiEdit | `hooks/post_edit_checks.py` | Regex secrets scan of the edited file (tokens, JWTs, keys, `.env` not gitignored), then runs pytest / `npm test` if tests exist; failures go back to Claude (exit 2). | secrets ✔, failing-test path ✔ |
| Stop | `hooks/log_decisions.py` | Appends every `DECISION: …` line Claude wrote to DECISIONS.md, deduped, timestamped. Deterministic, never blocks. | ✔ (no dupes on rerun) |

⚠ **pytest is not installed** in your miniconda Python. Run `pip install pytest`, or the PostToolUse hook will keep telling you.
⚠ Hooks load only when Claude Code is started **inside `setu-hackathon/`**.

## C. Subagents (`.claude/agents/`)
| Agent | Use |
|---|---|
| `judge-red-team` | Skeptical SETU judge + domain expert; attacks ideas/demo scripts; read-only + web. |
| `test-writer` | Writes pytest attack tests that must FAIL (forged sig, untrusted issuer, revoked, expired, consumed, replay, tampered disclosure, wrong holder key) + no-PII-on-chain payload test. Mocks SETU; never weakens tests. |

## A. Skills & plugins (nothing installed: awaiting your OK)
**Already installed, so use these instead of installing anything:**
| Need | Existing skill |
|---|---|
| Security review | `security-audit` (local), `/security-review` (built-in), `/cso`, `/review` (gstack) |
| Tests | `write-tests`, `tdd`, `test-driven-development` |
| API scaffolding | `backend-api` |
| E2E demo testing | `webapp-testing`, `playwright-skill`, `/qa` |
| Pitch / slides | `pptx`, `frontend-slides`, `revealjs` |
| Spec writing | `writing-plans`, `planning-and-task-breakdown` |

**Candidates to install (max 3, ask first):**
| # | Candidate | What it does | Source | What I checked | Risk / verdict |
|---|---|---|---|---|---|
| 1 | `security-guidance@claude-plugins-official` (v2.0.21) | Regex warnings on edits + LLM diff review on every Stop + agentic review on `git commit` | [official marketplace](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/security-guidance), local copy at `~/.claude/plugins/marketplaces/claude-plugins-official/plugins/security-guidance` | Read `plugin.json`, `hooks.json`, README; grepped all hook scripts for installs/network/eval/base64. Author: Anthropic. Not obfuscated. **Did not read all 15k lines.** | SessionStart **pip-installs the Agent SDK into a venv (network)**; every Stop **sends your diff to Claude using your sign-in (token cost)**. No new credentials. Install `--scope project` only if you accept the per-turn cost. **Optional.** |
| 2 | `openapi-python-client` (pip, not a skill) | Generates a typed Python client from SETU's Swagger JSON in one command | [PyPI](https://pypi.org/project/openapi-python-client/) | **Not yet reviewed.** Will read before install. | Saves ~2 h of hand-written API code. Run only on the Swagger file, output reviewed. |
| 3 | `pytest` (+ `responses` for HTTP mocks) | Test runner the hooks call | PyPI | Standard packages | Needed. |

No third-party skill marketplaces recommended: claudepluginhub-style listings say they are [not a security audit](https://www.claudepluginhub.com/plugins/bryan-anthropic-security-guidance-plugins-security-guidance).
