# Editing the portfolio

Edit the files here, then rebuild the site from the repository root.

```sh
python3 tools/build.py
./check.sh
python3 -m http.server 8899
```

Open <http://localhost:8899>. Commit the Markdown changes together with the
rebuilt pages so GitHub Pages serves the updated content.

| File | What you edit |
| --- | --- |
| `profile.md` | Name, homepage introduction, education, resume path and About |
| `projects/*.md` | One project per file, including its description and links |
| `experience/*.md` | One role per file, with its dates and accomplishments |
| `projects.md`, `experience.md` | Those pages' titles, descriptions and introductory copy |
| `writings.md` | Substack title, link and introduction |
| `contact.md` | Email, LinkedIn and GitHub |
| `posts/*.md` | Technical articles and their publication dates |
| `places.json` | Map coordinates and descriptions |

HTML layouts live in `templates/`. The generated HTML files carry a notice at
the top. Make layout changes in templates and content changes here.

In `profile.md`, `identity` is the education line. `incoming_role`,
`incoming_organization` and `incoming_term` describe the upcoming internship.
`current_role` and `current_organization` describe the current position.
`headline` is the one-line purpose, and `interests` is the personal line beneath it.

## Projects

Copy an existing project file and give the copy a unique filename and `id`.
Keep the ID stable when renaming a project. It preserves the selected entry.

```markdown
---
id: my-project
title: My project
label: Short selector name
category: personal
order: 1
repository: https://github.com/username/repository
---

Describe the problem and what you built.

## My contribution

Explain your part, with evidence you can support.
```

Categories are `research software`, `research work` and `personal`. `order`
controls position within a category. `label` and `repository` are optional.
`context` supplies an optional subtitle. Omit `repository` for work without a
public repository. `private: true` suppresses that link. All Markdown files
remain public source files when committed to this repository.

Add `draft: true` to keep an entry off the site. Remove its Markdown file to
remove the entry from the generated page.

## Experience and the recruiter overview

Each experience file has a title, selector label, subtitle and order. Its body
contains the role description. Put the role, location and dates in `subtitle`.

Set `featured: true` to include a role in the recruiter overview. Featured roles
also use `role` and `summary`. `overview_title` supplies an optional shorter
organization name. Editing the role's Markdown updates both appearances.

## Writings and technical posts

Substack copy and its URL live in `writings.md`. The newest published technical
post appears there automatically, using the article's title, date and summary.

```sh
cp content/posts/TEMPLATE.md content/posts/YYYY-MM-DD-title.md
# Edit the source and set draft: false.
python3 tools/build.py
```

Use a date like `2026-11-26` in front matter. A date-prefixed filename produces
a clean URL such as `/blog/title/`. Setting a previously published post to
`draft: true` removes its generated page and archive entry on the next build.

## Markdown and metadata

Bodies support paragraphs, headings, bold, italics, links, images, lists,
quotes, inline code and fenced code blocks. Use `##` for a section heading.
Use a site-root image path such as `/assets/images/dashboard.webp` and add the
image file to the repository.

Front matter supports one field per line, plain or quoted text, and the boolean
values `true` and `false`. Colons inside a value, including URLs, are preserved.
Metadata fields are plain text. Markdown formatting belongs in the body.

The builder reports unknown fields, duplicate IDs, invalid dates and unsafe
links before writing output. Raw HTML in Markdown is displayed as text.

```sh
python3 tools/build.py --check
```

This checks whether generated files match their sources without changing them.
The same check runs in `check.sh`.
