# Branches, commits and releases

| Branch | Holds | Changes through |
|---|---|---|
| `main` | the current development state; always builds and passes its tests | a PR from a topic branch |
| `release` | the newest full version that is ready for the stores | a PR from `main` |
| `<type>/<topic>` | one self-contained piece of work | commits; opened as a draft PR after the first commit |
| `collect/<topic>` | several finished pieces of the same kind, such as new scripts, until they go to `main` together | PRs from topic branches, each reviewed by itself |

Types follow [Conventional Commits](https://www.conventionalcommits.org): `feat`, `fix`, `chore`, `docs`, `refactor`, `test`.

## Why no separate deploy branch

A third stage would only repeat a check that exists already. The stores review every upload before users get it, and both offer a stage in between: Chrome can publish to trusted testers, Firefox can sign a version as unlisted.

## Many pieces of the same kind

Scripts and languages come in series. Each has a branch and a PR of its own, whose base is a `collect/` branch. A PR that is reviewed goes there, and the others are brought up to date with it; how to solve the conflicts is told in [Adding a script or language](adding-scripts.md#merging-branches-that-add-different-ones). Once a series is complete, the PR of the collecting branch is reviewed as a whole, verified by hand and merged into `main`. Changes that all of them build on go to `main` first.

Before that review, `npm run build:rarity -- <each script>` and `npm run rate:coverage` work out everything anew. If Git shows a change afterwards, a conflict was solved wrongly: the tests only notice values that are out of date, not those changed by hand.

## Releasing

1. Raise the version in `package.json` on `main`: the last number for corrections and small additions to what is there, the middle one for something new, such as more languages or scripts, and the first one if stored settings no longer fit ([Semantic Versioning](https://semver.org), as far as it applies to an extension). Stores refuse a version number they have already seen. In [the texts for the stores](store-listing.md), those of the next version become the current ones, and the [changelog](../../CHANGELOG.md) gets the date of the version.
2. Open a PR from `main` to `release` and go through its manual verification in Chrome and Firefox.
3. Merge it with a merge commit, so that `release` stays an ancestor-compatible copy of `main`.
4. Tag the merge commit `vX.Y.Z`.
5. Upload the packages to each store as soon as it takes a new version, see [publishing](publishing.md). A store that still reviews an older version gets the newest one afterwards; versions in between may be skipped. Its release notes then also name what the skipped ones brought.

So `release` can be ahead of the stores, but does not depend on how far each of them is.

An urgent fix branches off `release`, returns there by PR, and is merged back into `main` right after.
