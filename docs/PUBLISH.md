# Publish from a fresh checkout

The source download contains a separate Git bundle in its outer ZIP for an exact checkout. Extract the ZIP, then use a clean directory with Git, Bash and GitHub CLI.

```bash
git clone PocketMonitor.bundle monitor
cd monitor
git fsck --full
git log --oneline
gh auth login --web --git-protocol https
gh auth setup-git
bash scripts/publish.sh
```

The script verifies the account, creates a **new public** repository, adds topics, pushes main and requests Pages via Actions. It stops on errors. If the repository already exists, review its ownership and contents before doing anything. Never force push. If Pages is already enabled or the API denies access, select GitHub Actions under Settings → Pages and rerun Pages. Use the successful deployment URL in the About section. Upload a social image through Settings → General from your own artwork.

Review the build run, configure required reviewers for the prerelease environment and test Windows before pushing the local tag with `git push origin v0.1.0-alpha.2`. The workflow publishes a prerelease only for a matching prerelease tag. Check the release, digests and site. No stable workflow is enabled. Rebuild downloadable source ZIPs in website after code changes. Never put a personal token in a file, URL or variable inside the repo.
