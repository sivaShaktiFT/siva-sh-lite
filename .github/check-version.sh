#!/usr/bin/env bash
set -eu

# Resolve annotated and lightweight tags to the exact commit being built.
# Check the tag again before deploying in case it was moved or deleted.
if [[ "$VERSION_REF" =~ ^refs/tags/v?[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$ ]] &&
   commit=$(git rev-parse --verify --quiet "$VERSION_REF^{commit}") &&
   [[ "$commit" == "$VERSION_SHA" ]] &&
   git merge-base --is-ancestor "$commit" refs/remotes/origin/main; then
  echo "commit=$commit" >> "$GITHUB_OUTPUT"
  echo "tag=${VERSION_REF#refs/tags/}" >> "$GITHUB_OUTPUT"
else
  echo "Skipping a missing or mismatched version tag, or a commit outside main."
fi
