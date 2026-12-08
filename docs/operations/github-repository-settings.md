# GitHub Repository Settings

How the repository is protected once it is public. Everything here is configured by a repository
admin in **Settings**; nothing in this file changes GitHub by itself.

## How access works on a public repository

- Anyone can **read**, clone and fork the code. Nobody can **write** to it unless they are a
  collaborator with write access.
- Outsiders propose changes from their fork through a pull request. Nothing changes until a
  maintainer merges it, and their workflows do not receive this repository's secrets.
- Collaborator roles: Read · Triage · Write · Maintain · Admin. Write can push to unprotected
  branches; the rulesets below keep `main` and `develop` behind pull requests for everyone.

## 1. Collaborators (Settings → Collaborators and teams)

- Admin: the project lead. Write: active developers. Read (or removed): former members.

## 2. Rulesets (Settings → Rules → Rulesets → New branch ruleset)

### `protect-main`

- Enforcement: **Active**. Target branches: `main`.
- Bypass list: Repository admin, **for pull requests only** (emergencies; never direct pushes).
- Rules:
  - Restrict deletions; Block force pushes.
  - Require a pull request before merging: 1 approval when two or more people are active,
    otherwise 0; dismiss stale approvals on new commits; require conversation resolution.
  - Require status checks to pass: `Lint, test and build` and `Analyze (javascript-typescript)`;
    require branches to be up to date before merging.
  - Require linear history (squash or rebase merges only).

### `protect-develop`

- Same as `main`, without "up to date" and without linear history if merge commits are preferred.

## 3. Code security (Settings → Code security)

- Private vulnerability reporting: **on** (see `SECURITY.md`).
- Dependency graph and Dependabot alerts: **on**. Dependabot security updates: **on**.
  Version updates come from `.github/dependabot.yml`.
- Secret scanning: **on**, with **push protection** (blocks a push that contains a token).
- Code scanning: use the repository's `CodeQL` workflow. Do **not** also enable "default setup";
  the two would conflict.

## 4. Actions (Settings → Actions → General)

- Fork pull request workflows from outside collaborators: **Require approval for all external
  contributors**.
- Workflow permissions: **Read repository contents** (the default token cannot write).
- Environments (Settings → Environments → `production`): deployment branches **`main` only**;
  keep `RENDER_DEPLOY_HOOK_URL` and `DIRECT_URL` as environment secrets there.

## 5. General (Settings → General)

- Pull requests: allow **squash merging** (and rebase if wanted); disable merge commits if
  linear history is required; **automatically delete head branches**.
- Features: Wiki off (docs live in `docs/`), Issues on, Discussions off.
- Last step, once every contributor and the business owner agree:
  **Danger Zone → Change visibility → Public**.
