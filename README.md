<p><img src="./assets/portfolio-banner.svg" width="100%" alt="Sewon Kim · Research Portfolio" /></p>

# Sewon Kim · Research Portfolio

Research portfolio in English and Korean. Project pages cover retrieval, knowledge graphs, computer vision, and field systems, with code and publication links.

**[Open the portfolio →](https://andimsewon.github.io)** · [한국어](https://andimsewon.github.io/ko/) · [Publications](https://andimsewon.github.io/publications.html) · [GitHub profile](https://github.com/andimsewon)

## Explore the work

| Area | Case studies |
| :--- | :--- |
| Retrieval & knowledge | [KG-RAG](https://andimsewon.github.io/kg-rag-project.html) · [ATIO Knowledge Base](https://andimsewon.github.io/atio-knowledge-base-project.html) |
| LLM evaluation | [Metadata QA Lab](https://andimsewon.github.io/metadata-qa-lab-project.html) · [code](https://github.com/andimsewon/metadata-qa-lab) |
| Computer vision | [Heritage inspection](https://andimsewon.github.io/heritage-monitoring-project.html) · [Guardians of Farm](https://andimsewon.github.io/guardians-of-farm-project.html) |
| Field systems | [WaggleNet](https://andimsewon.github.io/waggle-net-project.html) |
| Research outputs | [Publications & preprints](https://andimsewon.github.io/publications.html) |

## Site implementation

- **Jekyll / GitHub Pages:** Liquid layouts and front matter
- **HTML, CSS, JavaScript:** responsive pages, gallery and PDF previews
- **English and Korean:** separate page trees with alternate-language metadata

This is a portfolio website, not the implementation repository for every project described on it. Case studies link the relevant code or research record where available.

## Repository map

| Path | Purpose |
| :--- | :--- |
| `_config.yml` | Site configuration |
| `_layouts/`, `_includes/` | Shared layouts and page components |
| `pages/projects/` | English project case studies |
| `ko/` | Korean pages |
| `assets/` | Project images, documents, and presentation media |
| `js/` | Site interactions |
| `docs/` | Site maintenance notes |
| `.github/workflows/` | Repository checks |

## Local preview

With Ruby and Bundler installed:

```bash
git clone https://github.com/andimsewon/andimsewon.github.io.git
cd andimsewon.github.io
bundle install
bundle exec jekyll serve
```

Use the local URL printed by Jekyll. Pages rely on Jekyll/Liquid processing; opening a source HTML file directly does not provide an equivalent preview.

## Content conventions

Case studies distinguish personal contributions from team outcomes and state evaluation conditions when reporting results. Implementation repositories remain the reference for runnable code. Site-wide settings and shared components should be updated through the existing layouts/configuration.

## Contact & reuse

[Sewon Kim](https://andimsewon.github.io) · [LinkedIn](https://www.linkedin.com/in/sewon-kim-742a492a6/) · [Email](mailto:sewonkim1018@gmail.com)

Project documents, photographs, certificates, and third-party material may have separate rights. Contact the author before reuse; source availability is not a blanket licence.

## Rebuild the public CV

```bash
python -m pip install -r requirements-cv.txt
python tools/build_cv.py
```

The builder embeds fonts and updates both existing PDF paths. After content changes, increment `cv_version` in `_config.yml` to refresh cached links.
