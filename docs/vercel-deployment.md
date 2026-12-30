# Deploy the portfolio from GitHub

## Update the existing site

1. Switch to `development` and run `git pull --ff-only`. Edit [portfolio data](../baseline/portfolio.json) or replace [the public PDF](../deployment-assets/guide/Ashar-Rashid-Resume.pdf).
2. Use Node 24. Run `npm ci`, `npm run build:deploy` and `npm run preview:ashar`. Check the [local portfolio](http://127.0.0.1:4322/) with sound enabled.
3. Review `git status`. For a résumé update, use the commands below. Include other changed source files explicitly when needed.

```sh
git add deployment-assets/guide/Ashar-Rashid-Resume.pdf
git commit -m "Update public resume"
git push origin development
```

4. Open [development commits](https://github.com/Ashar2002/bot-portfolio/commits/development/). Click the status beside your commit and follow **Vercel → Details** for build logs. Match its SHA to the [Production deployment](https://vercel.com/ashar2002s-projects/ashar-dev/deployments).
5. After success, compare [the live commit](https://ashar-dev-two.vercel.app/version.json) with `git rev-parse HEAD`, then open [the portfolio](https://ashar-dev-two.vercel.app/) and check [the PDF](https://ashar-dev-two.vercel.app/guide/Ashar-Rashid-Resume.pdf). Vercel Git builds supply the commit SHA. If a build fails, fix the logged error and push a new commit. The previous successful deployment stays live.

## Set up a new project

1. Push the complete project, including the lockfile, [Vercel config](../vercel.json) and deployment assets, to GitHub. Ensure your production branch contains these files.
2. In Vercel choose **Add New → Project**, grant the GitHub integration access to your repository and import it.
3. Select Astro, root `./`, Node 24 and npm. The repository config sets `npm run build:deploy` and output `.local-public`. No API keys or voice model are needed. Deploy.
4. Under **Settings → Environments → Production → Branch Tracking**, enter `development` and save. If Vercel needs an initial branch deployment, use **Deployments → Create Deployment** with that branch first.
5. Push a change to `development` and verify **Production** and the commit status on GitHub. Other branches normally get previews.

If the terminal intro shows the original author, check the selected commit and output directory. The intermediate `dist/` contains the reference site. The deploy command restores the snapshot, builds Astro, then applies the portfolio and Buddy recordings.
