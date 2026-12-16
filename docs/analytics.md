# Analytics

## GitHub traffic

`python scripts/hub.py traffic` saves views, visitors, clones, cloners, stars, forks, referrers and popular pages to the private folder. GitHub keeps daily traffic for 14 days, so run it at least every 10 days. Saved days are never lowered or removed. If the API refuses, copy the numbers from Insights > Traffic into a CSV file and use `python scripts/traffic.py --import file.csv`.

| Measure | Meaning | Not the same as |
|---|---|---|
| Views | Page loads on github.com | People, or visits to the website |
| Visitors | Different people on one day, as counted by GitHub | A total that can be added up over days |
| Clones | Copies made with Git, including by programs | Users |
| Stars and forks | Bookmarks and copies on GitHub | Views |

## Website clicks

Counting is built in but **off**. It needs a counting service, named in `dashboard/site.config.json`. Without one, the site sends nothing and stores only the theme and list view in the browser.

| Option | Cookies | Cost | Verdict |
|---|---|---|---|
| None | None | Free | Current choice |
| [GoatCounter](https://www.goatcounter.com/) | None | Hosted service is free for reasonable public use | Best fit: open source, simple address to call |
| Google Analytics | Yes | Free | Not used: needs consent and shares visitor data |

To turn it on, open a GoatCounter account, set `analytics_endpoint` to `https://<name>.goatcounter.com/count`, add that host to `connect-src` (the build does this), update the privacy sentence on the About page, and publish.

The site then sends the page address, its title, the referring site without its query, and these event names. It sends nothing if the browser asks not to be tracked.

| Event | Measures |
|---|---|
| `project/<name>` | Project click-through: project clicks divided by page views |
| `skill/<name>` | Skill details opened |
| `copy/<name>` | Install commands copied |
| `demo/<name>` | Demo opened or played |
| `github/<name>` | Clicks to GitHub |

Export the counts as a CSV file with `date,path,event,count,referrer`, then run `python scripts/traffic.py --events file.csv`. The report states the period and definition next to each number.

No visitor-level data is stored in this repository, and the reports stay private.
