---
title: "Building In Progress: From a Vite Page to a Content Model"
description: "Why I moved my personal site from a single TypeScript page to Astro, and how one article can show up in more than one place."
type: article
projects: [building-in-progress]
date: 2026-12-03
draft: false
tags: [Astro, TypeScript, Frontend]
image: /images/journal/in-progress-home.jpg
imageAlt: "The In Progress homepage with its opening headline and project cards."
---

I wanted a place where people could see what I work on and how I work. Some of it is software. Some of it is a business, a story, or an experiment I haven’t quite figured out yet. A portfolio made up of finished projects would leave out most of what I wanted to share: the decisions, the false starts, and the things I learn while I’m still building.

The first version of In Progress was a single page built with TypeScript and Vite. It introduced me and gave the projects somewhere to sit. Once I started thinking about what I’d actually publish, though, I needed a place for the work around those projects too. Where does a technical write-up go? What if it’s about a company? What if, like this one, it doesn’t belong to a project page yet?

<figure style="margin:2rem 0"><img src="/images/journal/in-progress-home.jpg" alt="The In Progress homepage with its opening headline and project cards." width="1348" height="926" style="display:block;width:100%;height:auto;border-radius:4px" /><figcaption style="margin-top:.65rem;font-size:.88rem">The homepage gives an overview of the work. The Journal is where I can get into how it’s made.</figcaption></figure>

## Why I moved to Astro

Vite was doing its job. A single page was a good starting point, and I didn’t need to rewrite it just because I wanted to add more pages. What I needed was a way to turn Markdown into pages, give each article a stable URL, and build lists of related content without maintaining those lists by hand.

I chose Astro because its content collections gave me those pieces together. I kept TypeScript, and Astro still uses Vite under the hood. React or Next.js could have handled this too, but most of the site is content that can be rendered at build time. I didn’t need to make the site a React app to get the routing and content model I wanted. Where the frontend needs an interaction, I can add JavaScript to that part.

## One article, more than one place to find it

The Journal is a view of the content, not a separate place where I store copies. An article lives in one Markdown file. The Journal lists it by date, and the article gets its own URL. Project and company pages can surface that same article when there’s a relevant connection.

<figure style="margin:2rem 0"><img src="/images/journal/content-model.svg" alt="One Markdown file builds to one article URL. The Journal and, optionally, a related hub both link to it." width="640" height="404" loading="lazy" style="display:block;width:100%;height:auto" /><figcaption style="margin-top:.65rem;font-size:.88rem">The Journal and a related hub point to the same article. Neither stores a second copy.</figcaption></figure>

Here’s a simplified example of the frontmatter for this article:

```yaml
title: "Building In Progress"
description: >-
  Why I built the site
  and how articles fit in.
type: article
date: 2026-12-03
draft: true
```

There’s no `projects` or `companies` field here. Both default to empty lists. If I later create a project hub for the site, I can add `projects: [building-in-progress]` to the same file. Once both are published, the article can appear on that hub and in the Journal. It still has the same URL, so any links people have already shared keep working.

Take Tricera Operations, my consultancy. Its company page tells a prospective client what I can help with. The Journal gives me room to show how I work. If I write about making a component library easier to maintain, that article can also give someone visiting the Tricera page a concrete example. I can link to the same piece without copying it or turning the company page into a blog.

## What the build checks for me

Optional relationships are useful only if I can trust the ones I do add. If I mistype a project ID, the build fails instead of silently dropping the link. If an article explicitly references a hub that’s still a draft, the article stays out of the public build. And an article that never needed a hub can go live on its own.

That’s the trade-off I wanted for this version. Editing content means rebuilding the site, but that same build is where I catch broken references before a reader sees them. I don’t need a database or a runtime API for that. And I don’t need to invent a project for every note I write, including the first one.
