# Portfolio

A static site driven by one file, `data.json`. No build step.

## Run it

    python3 serve.py          # then open http://localhost:8000

## Change things

Open **http://localhost:8000/admin.html**, edit, press *Save changes*. You can add, edit, reorder and delete projects, experience, writing, recognition, skills and links.

Writing: add a post in the admin and it appears in the Writing list with its own page at `post.html?slug=<slug>`. The Markdown is saved to `writing/<slug>.md`.

By hand: edit `data.json`. For a new post add an entry under `"writing"` (`slug`, `title`, `date`, `summary`, `tags`, `file`) and put the Markdown in the file it names.

## Edit and publish (the normal loop)

1. `python3 serve.py` and open `/admin.html`.
2. Change anything. It saves automatically to `data.json` and `writing/*.md`.
3. Press **Publish**. It commits and pushes, and GitHub Pages updates in about a minute.

The folder must live inside your `hardik-thapar.github.io` clone for Publish to work.

No computer with the project? Edit `data.json` directly on github.com (pencil icon, then Commit). The live site updates the same way.

## Publish (GitHub Pages)

Commit and push. `admin.html`, `serve.py` and `assets/admin.js` are harmless there (saving only works locally); delete them from the repo if you prefer.

The GitHub commit count on the home page is fetched live in the browser (cached 6 h). The `value` in `data.json` is the fallback.
