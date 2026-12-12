# Devendra M. Sanke: research profile

A static site with four views (Faculty, Postdoc, Editorial, Industry) and four matching CVs.

- `build/profile.json`: all the content, in one place. Edit this to change the site.
- `build/build.py`: writes `site/data.js` and the CVs in `site/cv/`.
- `build/refresh.py`: pulls new papers, book chapters and citation metrics from OpenAlex (author A5086906897).
- `site/`: the published website.

## Staying up to date by itself

1. **Every visit:** the page asks OpenAlex for the latest works and metrics, so new papers and citation counts show up without a rebuild. If OpenAlex can't be reached, the page shows the saved data.
2. **Every Monday:** the workflow in `.github/workflows/update.yml` refreshes `profile.json`, rebuilds the CVs and republishes the site.

A new paper or chapter appears once OpenAlex lists it under the author profile, usually within a few days to a few weeks of publication. Peer-review counts and awards are not in OpenAlex, so those are edited in `profile.json`.

One-time setup on GitHub: Settings > Pages > Build and deployment > Source: **GitHub Actions**.
