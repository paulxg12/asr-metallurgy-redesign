# ASR Metallurgy redesign concept

An unofficial redesign of [asrmetallurgy.in](https://www.asrmetallurgy.in/). Not affiliated with or approved by the company. The name, logo, photos and company facts belong to ASR Metallurgy.

Plain HTML, CSS and JavaScript with WebGL scroll scenes. No dependencies.

```
python3 build.py                              # writes site/
python3 -m http.server 4173 --directory site  # preview at localhost:4173
```

- `build.py`: content and page templates
- `src/`: styles and scripts
- `site/`: built pages, published from the `gh-pages` branch

To publish a change, rebuild, commit, then run `git subtree push --prefix site origin gh-pages`.

Before real use: get the company's approval, host the images locally (they load from its current site), connect the quote form to a form service, and have its engineers check the simulations. Then remove the `noindex` tag and the footer note.
