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
- Bypass list: Repository admin, **for pull requests only**. The owner can merge their own pull
  requests (GitHub does not allow self-approval) but never push directly.
- Rules:
  - Restrict deletions; Block force pushes.
  - Require a pull request before merging: **1 approval** (collaborators need the owner's
    review); dismiss stale approvals on new commits; require conversation resolution.
  - Require status checks to pass: `Lint, test and build` and `Analyze (javascript-typescript)`
    (add them once each has run at least once); require branches to be up to date.
  - **No** "Require linear history": releases merge `develop` into `main` with a merge commit,
    which keeps both branches in sync. Squashing or rebasing a release would make them diverge.

### `protect-develop`

- Same as `main`, except "require branches to be up to date" (feature branches merge often and
  CI already runs on every pull request).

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

- Default branch: `main` (what visitors see; always the released code).
- Features: Wiki **off** (docs live in `docs/`); Issues **on**, creation by **collaborators
  only**; Pull requests **on**, creation by **collaborators only** (a business product, not a
  community project; anyone can still read them); Sponsorships and Discussions off.
- Pull requests: **merge commits** allowed (releases `develop` → `main`), **squash** allowed
  (feature branches), rebase **off**; always suggest updating branches; **automatically delete
  head branches** (protected branches such as `develop` are never deleted).
- Danger Zone: never disable branch protection rules. Last step, once every contributor and the
  business owner agree: **Change visibility → Public**.

## After the repository is public

1. Code security: enable private vulnerability reporting, secret scanning and push protection;
   CodeQL starts running by itself (the workflow skips private repositories).
2. Actions: the fork pull request setting becomes "Approval for running fork pull request
   workflows from contributors": choose **Require approval for all external contributors**.
3. Rulesets: add the required status checks `Lint, test and build` and
   `Analyze (javascript-typescript)` to `protect-main` and `protect-develop`.
4. Remove collaborators who no longer need write access.
